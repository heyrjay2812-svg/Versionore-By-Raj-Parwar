package com.versionore.player.motion

enum class InterpolationMode(val label: String, val targetFps: Float?) {
    ORIGINAL("Original FPS", null),
    FPS_24_TO_48("24 to 48 FPS", 48f),
    FPS_24_TO_60("24 to 60 FPS", 60f),
    FPS_30_TO_60("30 to 60 FPS", 60f),
    FPS_30_TO_90("30 to 90 FPS", 90f),
    FPS_30_TO_120("30 to 120 FPS", 120f),
    AUTO_AI_SMOOTHNESS("Auto AI Smoothness", null)
}

enum class MotionStrength(val label: String, val opticalFlowScale: Float) {
    LOW("Low", 0.35f),
    MEDIUM("Medium", 0.65f),
    HIGH("High", 1.0f)
}

enum class InferenceMode(val label: String) {
    ONLINE("Online Cloud GPU"),
    OFFLINE("Offline Device NPU/GPU"),
    AUTO("Auto (Smart Switch)")
}

enum class OnlineProcessingQuality(val label: String) {
    FAST("Fast (720p Flow)"),
    BALANCED("Balanced (1080p Flow)"),
    CINEMA_MASTER("Cinema Master (Full Res)")
}

data class MotionConfig(
    val interpolationMode: InterpolationMode = InterpolationMode.ORIGINAL,
    val strength: MotionStrength = MotionStrength.MEDIUM,
    val inferenceMode: InferenceMode = InferenceMode.AUTO,
    val frameBlending: Boolean = false,
    val artifactReduction: Boolean = true,
    val sceneChangeDetection: Boolean = true,
    val useGpuOrNnapi: Boolean = true,
    val onlineQuality: OnlineProcessingQuality = OnlineProcessingQuality.BALANCED,
    val selectedOfflineModelId: String = "rife-v4.6-lite"
)
