package com.versionore.player.audio

enum class VirtualChannelLayout(val label: String, val channelCountLabel: String) {
    STEREO_2_0("Stereo 2.0", "2.0 CH"),
    VIRTUAL_5_1("Virtual 5.1 Surround", "5.1 CH"),
    VIRTUAL_7_1("Virtual 7.1 Surround", "7.1 CH"),
    VIRTUAL_9_1("Virtual 9.1 Spatial", "9.1 CH")
}

enum class VirtualSpeakerRole(
    val shortLabel: String,
    val fullName: String,
    val defaultAzimuthDeg: Float,
    val defaultElevationDeg: Float,
    val defaultDelayMs: Float
) {
    FL("FL", "Front Left", -30f, 0f, 0f),
    FR("FR", "Front Right", 30f, 0f, 0f),
    FC("FC", "Center Dialogue", 0f, 0f, 0.5f),
    LFE("LFE", "Subwoofer (LFE)", 0f, -15f, 1.0f),
    SL("SL", "Side Surround Left", -100f, 0f, 5.5f),
    SR("SR", "Side Surround Right", 100f, 0f, 5.5f),
    BL("BL", "Rear Back Left", -145f, 0f, 8.5f),
    BR("BR", "Rear Back Right", 145f, 0f, 8.5f),
    FLH("FLH", "Front Height Left", -35f, 40f, 7.0f),
    FRH("FRH", "Front Height Right", 35f, 40f, 7.0f);

    companion object {
        fun rolesForLayout(layout: VirtualChannelLayout): List<VirtualSpeakerRole> = when (layout) {
            VirtualChannelLayout.STEREO_2_0 -> listOf(FL, FR)
            VirtualChannelLayout.VIRTUAL_5_1 -> listOf(FL, FR, FC, LFE, SL, SR)
            VirtualChannelLayout.VIRTUAL_7_1 -> listOf(FL, FR, FC, LFE, SL, SR, BL, BR)
            VirtualChannelLayout.VIRTUAL_9_1 -> listOf(FL, FR, FC, LFE, SL, SR, BL, BR, FLH, FRH)
        }
    }
}

data class SpeakerCalibration(
    val role: VirtualSpeakerRole,
    val gainDb: Float = 0f,
    val delayMs: Float = role.defaultDelayMs,
    val enabled: Boolean = true
)

enum class EqPreset(val label: String, val bandsDb: List<Float>) {
    FLAT("Flat Reference", listOf(0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f)),
    TRUE_CINEMATIC("True Cinematic", listOf(4.5f, 3.5f, 2.0f, 0.5f, -0.5f, 0.5f, 2.5f, 3.0f, 2.5f, 2.0f)),
    IMAX_BASS("IMAX Deep Bass", listOf(6.5f, 5.5f, 3.5f, 1.0f, 0f, 0f, 1.0f, 2.0f, 2.0f, 1.5f)),
    DIALOGUE_CLARITY("Dialogue Clarity", listOf(-2.0f, -1.5f, 0f, 1.5f, 3.0f, 4.0f, 4.5f, 3.0f, 1.5f, 0.5f)),
    CONCERT_HALL("Concert Hall", listOf(2.5f, 2.0f, 1.0f, 0.5f, 0f, 1.0f, 2.0f, 3.0f, 3.5f, 3.0f)),
    LATE_NIGHT("Late Night", listOf(-3.0f, -2.0f, 0.5f, 2.0f, 2.5f, 2.5f, 2.0f, 1.0f, 0f, -1.0f)),
    CUSTOM("Custom", listOf(0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f))
}

val EQ_CENTER_FREQUENCIES_HZ = listOf(31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000)

data class AudioDspConfig(
    val equalizerEnabled: Boolean = true,
    val preset: EqPreset = EqPreset.TRUE_CINEMATIC,
    val bandGainsDb: List<Float> = EqPreset.TRUE_CINEMATIC.bandsDb,
    val channelLayout: VirtualChannelLayout = VirtualChannelLayout.VIRTUAL_7_1,
    val threeDSurroundEnabled: Boolean = true,
    val threeDDepth: Float = 0.65f,
    val spatialSurroundEnabled: Boolean = true,
    val spatialImmersion: Float = 0.70f,
    val trueCinematicSound: Boolean = true,
    val speakerCalibrations: Map<VirtualSpeakerRole, SpeakerCalibration> =
        VirtualSpeakerRole.entries.associateWith { SpeakerCalibration(it) }
)
