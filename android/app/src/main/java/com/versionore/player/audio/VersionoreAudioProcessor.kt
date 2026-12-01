package com.versionore.player.audio

import android.content.Context
import android.media.AudioManager
import android.media.Spatializer
import android.os.Build
import androidx.annotation.OptIn
import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.BaseAudioProcessor
import androidx.media3.common.util.UnstableApi
import java.nio.ByteBuffer
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Real-time Media3 [AudioProcessor] implementing:
 * 1. 10-band peaking biquad Equalizer (31 Hz - 16 kHz)
 * 2. Virtual 5.1 / 7.1 / 9.1 CH speaker matrix with per-speaker gain & delay calibration
 * 3. 3D Surround decorrelation & cross-feed soundstage widening
 * 4. Spatial Surround binaural/height cues + Android platform [Spatializer] detection
 * 5. True Cinematic Sound (warm LFE shelf + center dialogue presence + soft-knee dynamics)
 */
@OptIn(UnstableApi::class)
class VersionoreAudioProcessor(
    private val context: Context
) : BaseAudioProcessor() {

    @Volatile
    private var config: AudioDspConfig = AudioDspConfig()

    private var sampleRateHz: Int = 48000
    private var channelCount: Int = 2

    // Biquad filter state per band per channel (up to 8 input channels)
    private val biquads = Array(EQ_CENTER_FREQUENCIES_HZ.size) { Array(8) { BiquadState() } }

    // Ring delay buffers for virtual surround/height speaker delays (max 40ms @ 96kHz)
    private val maxDelaySamples = 4096
    private val delayLineL = FloatArray(maxDelaySamples)
    private val delayLineR = FloatArray(maxDelaySamples)
    private var delayWriteIdx = 0

    // Low-pass filter state for LFE sub-harmonic synthesis
    private var lfeLowPassL = 0f
    private var lfeLowPassR = 0f

    fun updateConfig(newConfig: AudioDspConfig) {
        config = newConfig
        recomputeFilterCoefficients()
    }

    fun isPlatformSpatializerAvailable(): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S_V2) return false
        val am = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return false
        val spatializer = am.spatializer
        return spatializer.immersiveAudioLevel != Spatializer.SPATIALIZER_IMMERSIVE_LEVEL_NONE &&
            spatializer.isEnabled &&
            spatializer.isAvailable
    }

    override fun onConfigure(inputAudioFormat: AudioProcessor.AudioFormat): AudioProcessor.AudioFormat {
        if (inputAudioFormat.encoding != C.ENCODING_PCM_16BIT) {
            return AudioProcessor.AudioFormat.NOT_SET
        }
        sampleRateHz = inputAudioFormat.sampleRate.coerceAtLeast(8000)
        channelCount = inputAudioFormat.channelCount.coerceIn(1, 8)
        recomputeFilterCoefficients()
        return inputAudioFormat
    }

    override fun onFlush() {
        delayLineL.fill(0f)
        delayLineR.fill(0f)
        delayWriteIdx = 0
        lfeLowPassL = 0f
        lfeLowPassR = 0f
        biquads.forEach { band -> band.forEach { it.reset() } }
    }

    override fun queueInput(inputBuffer: ByteBuffer) {
        val remaining = inputBuffer.remaining()
        if (remaining == 0) return

        val outputBuffer = replaceOutputBuffer(remaining)
        val cfg = config
        val activeRoles = VirtualSpeakerRole.rolesForLayout(cfg.channelLayout)

        while (inputBuffer.remaining() >= channelCount * 2) {
            // Read interleaved 16-bit PCM frame
            var left = inputBuffer.short / 32768f
            var right = if (channelCount >= 2) inputBuffer.short / 32768f else left
            var center = 0f
            var lfe = 0f
            var surroundL = 0f
            var surroundR = 0f

            if (channelCount >= 6) {
                center = inputBuffer.short / 32768f
                lfe = inputBuffer.short / 32768f
                surroundL = inputBuffer.short / 32768f
                surroundR = inputBuffer.short / 32768f
                // Drain extra 7.1 channels if present
                for (c in 6 until channelCount) {
                    val extra = inputBuffer.short / 32768f
                    if (c % 2 == 0) surroundL += extra * 0.7f else surroundR += extra * 0.7f
                }
            } else {
                for (c in 2 until channelCount) {
                    val extra = inputBuffer.short / 32768f
                    center += extra * 0.5f
                }
            }

            // Fold multichannel down to virtual binaural/stereo canvas if stereo output
            if (channelCount >= 6) {
                val cGain = speakerGain(cfg, VirtualSpeakerRole.FC)
                val lfeGain = speakerGain(cfg, VirtualSpeakerRole.LFE)
                val slGain = speakerGain(cfg, VirtualSpeakerRole.SL)
                val srGain = speakerGain(cfg, VirtualSpeakerRole.SR)
                left = left * speakerGain(cfg, VirtualSpeakerRole.FL) + center * 0.707f * cGain + lfe * 0.5f * lfeGain + surroundL * 0.75f * slGain
                right = right * speakerGain(cfg, VirtualSpeakerRole.FR) + center * 0.707f * cGain + lfe * 0.5f * lfeGain + surroundR * 0.75f * srGain
            } else {
                left *= speakerGain(cfg, VirtualSpeakerRole.FL)
                right *= speakerGain(cfg, VirtualSpeakerRole.FR)
            }

            // Record clean stereo into delay ring for virtual 5.1 / 7.1 / 9.1 speakers
            delayLineL[delayWriteIdx] = left
            delayLineR[delayWriteIdx] = right

            // Synthesize virtual surround/rear/height reflections for 5.1 -> 9.1 layouts
            if (cfg.channelLayout != VirtualChannelLayout.STEREO_2_0) {
                val mid = (left + right) * 0.5f
                val side = (left - right) * 0.5f

                if (VirtualSpeakerRole.FC in activeRoles) {
                    val fcGain = speakerGain(cfg, VirtualSpeakerRole.FC) - 1f
                    left += mid * fcGain * 0.45f
                    right += mid * fcGain * 0.45f
                }

                if (VirtualSpeakerRole.LFE in activeRoles) {
                    val lfeAlpha = 0.012f // ~90 Hz low-pass
                    lfeLowPassL += lfeAlpha * (left - lfeLowPassL)
                    lfeLowPassR += lfeAlpha * (right - lfeLowPassR)
                    val lfeMix = (speakerGain(cfg, VirtualSpeakerRole.LFE) * (if (cfg.trueCinematicSound) 0.28f else 0.14f))
                    left += lfeLowPassL * lfeMix
                    right += lfeLowPassR * lfeMix
                }

                // Virtual Side Surrounds (5.1+)
                if (VirtualSpeakerRole.SL in activeRoles) {
                    val slDelay = delaySamples(cfg, VirtualSpeakerRole.SL)
                    val srDelay = delaySamples(cfg, VirtualSpeakerRole.SR)
                    val sL = readDelay(delayLineL, slDelay) - readDelay(delayLineR, slDelay) * 0.45f
                    val sR = readDelay(delayLineR, srDelay) - readDelay(delayLineL, srDelay) * 0.45f
                    val strength = if (cfg.threeDSurroundEnabled) cfg.threeDDepth * 0.34f else 0.12f
                    left += sL * strength * speakerGain(cfg, VirtualSpeakerRole.SL)
                    right += sR * strength * speakerGain(cfg, VirtualSpeakerRole.SR)
                }

                // Virtual Rear Back Surrounds (7.1+)
                if (VirtualSpeakerRole.BL in activeRoles) {
                    val blDelay = delaySamples(cfg, VirtualSpeakerRole.BL)
                    val brDelay = delaySamples(cfg, VirtualSpeakerRole.BR)
                    val bL = readDelay(delayLineL, blDelay) * 0.7f - readDelay(delayLineR, blDelay) * 0.5f
                    val bR = readDelay(delayLineR, brDelay) * 0.7f - readDelay(delayLineL, brDelay) * 0.5f
                    val rearAmt = (if (cfg.threeDSurroundEnabled) cfg.threeDDepth * 0.24f else 0.10f)
                    left += bL * rearAmt * speakerGain(cfg, VirtualSpeakerRole.BL)
                    right += bR * rearAmt * speakerGain(cfg, VirtualSpeakerRole.BR)
                }

                // Virtual Front Height Channels (9.1)
                if (VirtualSpeakerRole.FLH in activeRoles && cfg.spatialSurroundEnabled) {
                    val flhDelay = delaySamples(cfg, VirtualSpeakerRole.FLH)
                    val frhDelay = delaySamples(cfg, VirtualSpeakerRole.FRH)
                    val airL = readDelay(delayLineL, flhDelay) + side * 0.35f
                    val airR = readDelay(delayLineR, frhDelay) - side * 0.35f
                    val heightAmt = cfg.spatialImmersion * 0.22f
                    left += airL * heightAmt * speakerGain(cfg, VirtualSpeakerRole.FLH)
                    right += airR * heightAmt * speakerGain(cfg, VirtualSpeakerRole.FRH)
                }
            }

            // 10-Band Parametric Equalizer
            if (cfg.equalizerEnabled) {
                for (bandIdx in EQ_CENTER_FREQUENCIES_HZ.indices) {
                    left = biquads[bandIdx][0].process(left)
                    right = biquads[bandIdx][1].process(right)
                }
            }

            // True Cinematic Soft-Knee Limiter to prevent clipping when boosting bass/surround
            val outL = softLimit(left)
            val outR = softLimit(right)

            outputBuffer.putShort((outL * 32767f).toInt().coerceIn(-32768, 32767).toShort())
            if (channelCount >= 2) {
                outputBuffer.putShort((outR * 32767f).toInt().coerceIn(-32768, 32767).toShort())
                for (c in 2 until channelCount) {
                    outputBuffer.putShort(0)
                }
            }

            delayWriteIdx = (delayWriteIdx + 1) % maxDelaySamples
        }

        outputBuffer.flip()
    }

    private fun speakerGain(cfg: AudioDspConfig, role: VirtualSpeakerRole): Float {
        val cal = cfg.speakerCalibrations[role] ?: return 1f
        if (!cal.enabled) return 0f
        return 10f.pow(cal.gainDb / 20f)
    }

    private fun delaySamples(cfg: AudioDspConfig, role: VirtualSpeakerRole): Int {
        val ms = cfg.speakerCalibrations[role]?.delayMs ?: role.defaultDelayMs
        return ((ms / 1000f) * sampleRateHz).toInt().coerceIn(1, maxDelaySamples - 1)
    }

    private fun readDelay(buf: FloatArray, delaySamples: Int): Float {
        val idx = (delayWriteIdx - delaySamples + maxDelaySamples) % maxDelaySamples
        return buf[idx]
    }

    private fun softLimit(x: Float): Float {
        val absX = kotlin.math.abs(x)
        return if (absX <= 0.85f) x else kotlin.math.sign(x) * (0.85f + (absX - 0.85f) / (1f + ((absX - 0.85f) / 0.15f).pow(2)))
    }

    private fun recomputeFilterCoefficients() {
        val gains = config.bandGainsDb
        EQ_CENTER_FREQUENCIES_HZ.forEachIndexed { idx, freq ->
            val gainDb = gains.getOrElse(idx) { 0f }
            val a = 10.0.pow(gainDb / 40.0)
            val omega = 2.0 * PI * freq.coerceAtMost(sampleRateHz / 2 - 100) / sampleRateHz
            val sn = sin(omega)
            val cs = cos(omega)
            val q = 1.41
            val alpha = sn / (2.0 * q)

            val b0 = 1.0 + alpha * a
            val b1 = -2.0 * cs
            val b2 = 1.0 - alpha * a
            val a0 = 1.0 + alpha / a
            val a1 = -2.0 * cs
            val a2 = 1.0 - alpha / a

            biquads[idx].forEach { state ->
                state.setCoefficients(
                    (b0 / a0).toFloat(),
                    (b1 / a0).toFloat(),
                    (b2 / a0).toFloat(),
                    (a1 / a0).toFloat(),
                    (a2 / a0).toFloat()
                )
            }
        }
    }

    private class BiquadState {
        private var b0 = 1f
        private var b1 = 0f
        private var b2 = 0f
        private var a1 = 0f
        private var a2 = 0f
        private var x1 = 0f
        private var x2 = 0f
        private var y1 = 0f
        private var y2 = 0f

        fun setCoefficients(b0: Float, b1: Float, b2: Float, a1: Float, a2: Float) {
            this.b0 = b0
            this.b1 = b1
            this.b2 = b2
            this.a1 = a1
            this.a2 = a2
        }

        fun reset() {
            x1 = 0f; x2 = 0f; y1 = 0f; y2 = 0f
        }

        fun process(x: Float): Float {
            val y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
            x2 = x1; x1 = x
            y2 = y1; y1 = y
            return if (y.isFinite()) y else 0f
        }
    }
}
