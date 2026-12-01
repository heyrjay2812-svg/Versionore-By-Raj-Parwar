package com.versionore.player.motion

import android.graphics.Bitmap
import kotlinx.coroutines.flow.StateFlow

sealed class InterpolationAvailability {
    data object Ready : InterpolationAvailability()
    data class Unavailable(val reason: String) : InterpolationAvailability()
    data class FallbackToOriginal(val reason: String) : InterpolationAvailability()
}

data class InterpolationTelemetry(
    val sourceFps: Float = 0f,
    val actualOutputFps: Float = 0f,
    val avgFrameInferenceMs: Float = 0f,
    val activeBackendName: String = "Original Playback (Bypass)",
    val thermalStateLabel: String = "Nominal",
    val availableMemoryMb: Long = 0L,
    val networkSpeedMbps: Float? = null,
    val isInterpolating: Boolean = false
)

data class InterpolationFrameRequest(
    val frameA: Bitmap,
    val frameB: Bitmap,
    val timestep: Float,
    val strength: MotionStrength,
    val sceneChangeDetection: Boolean,
    val artifactReduction: Boolean
)

sealed class InterpolationFrameResult {
    data class Success(val interpolatedFrame: Bitmap, val inferenceTimeMs: Float) : InterpolationFrameResult()
    data class SceneCutDetected(val reason: String) : InterpolationFrameResult()
    data class Unavailable(val reason: String) : InterpolationFrameResult()
}

/**
 * Abstract contract for genuine AI frame interpolation (MEMC) engines.
 * Implementations MUST perform authentic optical-flow / RIFE inference or remote GPU processing.
 * Frame duplication or relabeling FPS without real synthesis is strictly prohibited.
 */
interface FrameInterpolationEngine {
    val engineId: String
    val availability: StateFlow<InterpolationAvailability>
    val telemetry: StateFlow<InterpolationTelemetry>

    suspend fun checkAvailability(config: MotionConfig): InterpolationAvailability
    suspend fun initialize(config: MotionConfig): InterpolationAvailability
    suspend fun interpolateFrame(request: InterpolationFrameRequest): InterpolationFrameResult
    suspend fun release()
}
