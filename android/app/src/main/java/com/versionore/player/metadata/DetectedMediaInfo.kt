package com.versionore.player.metadata

enum class HdrFormat(val badgeLabel: String) {
    SDR("SDR"),
    HDR10("HDR10"),
    HDR10_PLUS("HDR10+"),
    DOLBY_VISION("Dolby Vision"),
    HLG("HLG")
}

enum class VideoCodecType(val badgeLabel: String) {
    HEVC("HEVC / H.265"),
    AVC("AVC / H.264"),
    AV1("AV1"),
    VP9("VP9"),
    MPEG4("MPEG-4"),
    OTHER("Video")
}

enum class AudioCodecType(val badgeLabel: String) {
    DOLBY_ATMOS("Dolby Atmos"),
    DOLBY_DIGITAL_PLUS("Dolby Digital Plus"),
    DOLBY_DIGITAL("Dolby Digital"),
    DTS_HD("DTS-HD"),
    DTS("DTS"),
    AAC("AAC"),
    FLAC("FLAC"),
    OPUS("Opus"),
    PCM("PCM"),
    OTHER("Audio")
}

data class AudioTrackMetadata(
    val id: String,
    val label: String,
    val language: String?,
    val mimeType: String?,
    val codec: AudioCodecType,
    val channelCount: Int,
    val channelLayoutLabel: String,
    val sampleRateHz: Int,
    val bitrateBps: Int,
    val isSelected: Boolean,
    val isHardwareSupported: Boolean
)

data class SubtitleTrackMetadata(
    val id: String,
    val label: String,
    val language: String?,
    val mimeType: String?,
    val isSelected: Boolean,
    val isExternal: Boolean
)

data class DeviceCapabilitiesSnapshot(
    val hardwareVideoDecoders: List<String>,
    val displayHdrFormats: List<HdrFormat>,
    val audioPassthroughEncodings: List<AudioCodecType>,
    val displayMaxRefreshHz: Float
)

data class DetectedMediaInfo(
    val uri: String,
    val containerLabel: String,
    val resolutionLabel: String,
    val width: Int,
    val height: Int,
    val videoCodec: VideoCodecType,
    val videoMimeType: String?,
    val hdrFormat: HdrFormat,
    val sourceFps: Float,
    val outputFps: Float,
    val videoBitrateBps: Int,
    val audioTracks: List<AudioTrackMetadata>,
    val subtitleTracks: List<SubtitleTrackMetadata>,
    val selectedAudioTrack: AudioTrackMetadata?,
    val deviceCapabilities: DeviceCapabilitiesSnapshot,
    val isHardwareDecodingActive: Boolean
)
