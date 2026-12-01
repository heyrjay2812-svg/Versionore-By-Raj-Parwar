package com.versionore.player.video

import android.content.Context
import android.opengl.GLES20
import androidx.annotation.OptIn
import androidx.media3.common.Effect
import androidx.media3.common.VideoFrameProcessingException
import androidx.media3.common.util.GlProgram
import androidx.media3.common.util.GlUtil
import androidx.media3.common.util.Size
import androidx.media3.common.util.UnstableApi
import androidx.media3.effect.BaseGlShaderProgram
import androidx.media3.effect.Brightness
import androidx.media3.effect.Contrast
import androidx.media3.effect.GlEffect
import androidx.media3.effect.GlShaderProgram
import androidx.media3.effect.HslAdjustment
import androidx.media3.effect.RgbMatrix
import java.io.IOException

/**
 * Builds genuine GPU Media3 [Effect] pipeline for real-time video enhancement:
 * - GPU Contrast & Brightness adjustment
 * - GPU HSL Saturation adjustment
 * - GPU Color Temperature RGB matrix
 * - Custom OpenGL ES 2.0 Unsharp-Mask & Denoise fragment shader ([CinemaEnhanceGlEffect])
 *   with optional Split-Screen A/B Comparison.
 */
@OptIn(UnstableApi::class)
object VersionoreVideoEffects {

    fun buildEffects(config: VideoEnhancerConfig): List<Effect> {
        if (!config.enabled || config.preset == EnhancerPreset.OFF) {
            return emptyList()
        }

        val effects = mutableListOf<Effect>()

        // 1. Contrast (-1f..1f in Media3, where 0f = neutral)
        val contrastDelta = (config.contrast - 1.0f).coerceIn(-0.5f, 0.6f)
        if (kotlin.math.abs(contrastDelta) > 0.01f) {
            effects.add(Contrast(contrastDelta))
        }

        // 2. Brightness (-1f..1f in Media3, where 0f = neutral)
        val brightnessDelta = (config.brightness - 1.0f).coerceIn(-0.4f, 0.4f)
        if (kotlin.math.abs(brightnessDelta) > 0.01f) {
            effects.add(Brightness(brightnessDelta))
        }

        // 3. Saturation (-100f..100f in Media3 HslAdjustment)
        val satDelta = ((config.saturation - 1.0f) * 100f).coerceIn(-60f, 80f)
        if (kotlin.math.abs(satDelta) > 1f) {
            effects.add(
                HslAdjustment.Builder()
                    .adjustSaturation(satDelta)
                    .build()
            )
        }

        // 4. Color Temperature via RgbMatrix
        if (kotlin.math.abs(config.temperature) > 0.01f) {
            val t = config.temperature.coerceIn(-0.3f, 0.3f)
            val rScale = 1f + t * 0.35f
            val bScale = 1f - t * 0.35f
            effects.add(
                RgbMatrix { _, _ ->
                    floatArrayOf(
                        rScale, 0f, 0f, 0f,
                        0f, 1f, 0f, 0f,
                        0f, 0f, bScale, 0f,
                        0f, 0f, 0f, 1f
                    )
                }
            )
        }

        // 5. GPU Unsharp Mask Detail & Bilateral-like Denoise Shader
        if (config.sharpness > 0.02f || config.denoise > 0.02f) {
            effects.add(
                CinemaEnhanceGlEffect(
                    sharpness = config.sharpness,
                    denoise = config.denoise,
                    splitCompare = config.splitCompareEnabled
                )
            )
        }

        return effects
    }
}

@OptIn(UnstableApi::class)
private class CinemaEnhanceGlEffect(
    private val sharpness: Float,
    private val denoise: Float,
    private val splitCompare: Boolean
) : GlEffect {
    override fun toGlShaderProgram(context: Context, useHdr: Boolean): GlShaderProgram {
        return CinemaEnhanceShaderProgram(useHdr, sharpness, denoise, splitCompare)
    }
}

@OptIn(UnstableApi::class)
private class CinemaEnhanceShaderProgram(
    useHdr: Boolean,
    private val sharpness: Float,
    private val denoise: Float,
    private val splitCompare: Boolean
) : BaseGlShaderProgram(useHdr, 1) {

    private var glProgram: GlProgram? = null
    private var width = 1
    private var height = 1

    init {
        try {
            glProgram = GlProgram(VERTEX_SHADER, FRAGMENT_SHADER).apply {
                setBufferAttribute(
                    "aFramePosition",
                    GlUtil.getNormalizedCoordinateBounds(),
                    GlUtil.HOMOGENEOUS_COORDINATE_VECTOR_SIZE
                )
            }
        } catch (e: IOException) {
            throw VideoFrameProcessingException(e)
        } catch (e: GlUtil.GlException) {
            throw VideoFrameProcessingException(e)
        }
    }

    override fun configure(inputWidth: Int, inputHeight: Int): Size {
        width = inputWidth.coerceAtLeast(1)
        height = inputHeight.coerceAtLeast(1)
        return Size(width, height)
    }

    override fun drawFrame(inputTexId: Int, presentationTimeUs: Long) {
        val program = glProgram ?: return
        try {
            program.use()
            program.setSamplerTexIdUniform("uTexSampler", inputTexId, 0)
            program.setFloatsUniform("uTexelSize", floatArrayOf(1f / width, 1f / height))
            program.setFloatUniform("uSharpness", sharpness.coerceIn(0f, 1f))
            program.setFloatUniform("uDenoise", denoise.coerceIn(0f, 1f))
            program.setFloatUniform("uSplitCompare", if (splitCompare) 1f else 0f)
            program.bindAttributesAndUniforms()
            GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4)
        } catch (e: GlUtil.GlException) {
            throw VideoFrameProcessingException(e, presentationTimeUs)
        }
    }

    override fun release() {
        super.release()
        runCatching { glProgram?.delete() }
    }

    companion object {
        private const val VERTEX_SHADER = """
            attribute vec4 aFramePosition;
            varying vec2 vTexSamplingCoord;
            void main() {
                gl_Position = aFramePosition;
                vTexSamplingCoord = vec2(aFramePosition.x * 0.5 + 0.5, aFramePosition.y * 0.5 + 0.5);
            }
        """

        private const val FRAGMENT_SHADER = """
            precision mediump float;
            uniform sampler2D uTexSampler;
            uniform vec2 uTexelSize;
            uniform float uSharpness;
            uniform float uDenoise;
            uniform float uSplitCompare;
            varying vec2 vTexSamplingCoord;

            void main() {
                vec4 center = texture2D(uTexSampler, vTexSamplingCoord);
                if (uSplitCompare > 0.5 && vTexSamplingCoord.x < 0.5) {
                    gl_FragColor = center;
                    return;
                }
                vec3 n = texture2D(uTexSampler, vTexSamplingCoord + vec2(0.0, uTexelSize.y)).rgb;
                vec3 s = texture2D(uTexSampler, vTexSamplingCoord - vec2(0.0, uTexelSize.y)).rgb;
                vec3 e = texture2D(uTexSampler, vTexSamplingCoord + vec2(uTexelSize.x, 0.0)).rgb;
                vec3 w = texture2D(uTexSampler, vTexSamplingCoord - vec2(uTexelSize.x, 0.0)).rgb;

                vec3 blur = (n + s + e + w + center.rgb) * 0.2;
                vec3 denoised = mix(center.rgb, blur, uDenoise * 0.45);
                vec3 detail = center.rgb - blur;
                vec3 sharpened = clamp(denoised + detail * (uSharpness * 1.4), 0.0, 1.0);

                gl_FragColor = vec4(sharpened, center.a);
            }
        """
    }
}
