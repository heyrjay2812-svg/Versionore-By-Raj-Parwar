package com.versionore.player.video

enum class EnhancerPreset(
    val label: String,
    val sharpness: Float,
    val contrast: Float,
    val saturation: Float,
    val brightness: Float,
    val temperature: Float,
    val denoise: Float
) {
    OFF("Original (Off)", 0f, 1.0f, 1.0f, 1.0f, 0f, 0f),
    CINEMA_VIVID("Cinema Vivid", 0.45f, 1.14f, 1.18f, 1.02f, 0.06f, 0.15f),
    HDR_TONE_BOOST("HDR Tone Boost", 0.55f, 1.22f, 1.24f, 1.06f, 0f, 0.10f),
    CRISP_DETAIL("Crisp 4K Detail", 0.80f, 1.08f, 1.05f, 1.0f, -0.04f, 0.20f),
    ANIME("Anime & Animation", 0.65f, 1.12f, 1.28f, 1.03f, 0f, 0.35f),
    WARM_FILM("Warm Film", 0.30f, 1.10f, 1.08f, 1.0f, 0.18f, 0.10f),
    NIGHT_CLARITY("Night Clarity", 0.40f, 1.06f, 1.04f, 1.18f, -0.08f, 0.30f),
    CUSTOM("Custom", 0.45f, 1.10f, 1.10f, 1.0f, 0f, 0.15f)
}

data class VideoEnhancerConfig(
    val enabled: Boolean = false,
    val preset: EnhancerPreset = EnhancerPreset.CINEMA_VIVID,
    val sharpness: Float = EnhancerPreset.CINEMA_VIVID.sharpness,       // 0.0 .. 1.0
    val contrast: Float = EnhancerPreset.CINEMA_VIVID.contrast,          // 0.75 .. 1.45
    val saturation: Float = EnhancerPreset.CINEMA_VIVID.saturation,      // 0.70 .. 1.50
    val brightness: Float = EnhancerPreset.CINEMA_VIVID.brightness,      // 0.75 .. 1.35
    val temperature: Float = EnhancerPreset.CINEMA_VIVID.temperature,    // -0.30 .. 0.30
    val denoise: Float = EnhancerPreset.CINEMA_VIVID.denoise,            // 0.0 .. 1.0
    val splitCompareEnabled: Boolean = false
)
