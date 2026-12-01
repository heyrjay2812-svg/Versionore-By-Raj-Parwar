package com.versionore.player.metadata

import android.content.Context
import android.hardware.display.DisplayManager
import android.media.AudioDeviceInfo
import android.media.AudioFormat
import android.media.AudioManager
import android.media.MediaCodecList
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import android.os.Build
import android.view.Display
import androidx.annotation.OptIn
import androidx.media3.common.C
import androidx.media3.common.ColorInfo
import androidx.media3.common.Format
import androidx.media3.common.MimeTypes
import androidx.media3.common.Tracks
import androidx.media3.common.util.UnstableApi

/**
 * Inspects actual media tracks from Media3 ExoPlayer [Tracks], [MediaExtractor],
 * [MediaCodecList], [Display.HdrCapabilities], and [AudioManager] output devices.
 *
 * Strictly forbids filename-based guessing: Dolby Atmos, DTS, HDR10, etc. are
 * reported ONLY when present in actual track MIME/codecs/color metadata.
 */
@OptIn(UnstableApi::class)
class MediaMetadataDetector(private val context: Context) {

    fun probeDeviceCapabilities(): DeviceCapabilitiesSnapshot {
        val codecInfos = MediaCodecList(MediaCodecList.REGULAR_CODECS).codecInfos
        val hwDecoders = codecInfos
            .filter { !it.isEncoder && isHardwareAccelerated(it) }
            .flatMap { it.supportedTypes.toList() }
            .distinct()
            .sorted()

        val displayHdr = mutableListOf<HdrFormat>()
        var maxRefresh = 60f
        val displayManager = context.getSystemService(Context.DISPLAY_SERVICE) as? DisplayManager
        val display = displayManager?.getDisplay(Display.DEFAULT_DISPLAY)
        if (display != null) {
            maxRefresh = display.supportedModes.maxOfOrNull { it.refreshRate } ?: display.refreshRate
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                val types = display.hdrCapabilities?.supportedHdrTypes ?: IntArray(0)
                types.forEach { hdrType ->
                    when (hdrType) {
                        Display.HdrCapabilities.HDR_TYPE_DOLBY_VISION -> displayHdr.add(HdrFormat.DOLBY_VISION)
                        Display.HdrCapabilities.HDR_TYPE_HDR10_PLUS -> displayHdr.add(HdrFormat.HDR10_PLUS)
                        Display.HdrCapabilities.HDR_TYPE_HDR10 -> displayHdr.add(HdrFormat.HDR10)
                        Display.HdrCapabilities.HDR_TYPE_HLG -> displayHdr.add(HdrFormat.HLG)
                    }
                }
            }
        }

        val passthrough = mutableListOf<AudioCodecType>()
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        val devices = audioManager?.getDevices(AudioManager.GET_DEVICES_OUTPUTS) ?: emptyArray()
        devices.forEach { device ->
            if (device.type == AudioDeviceInfo.TYPE_HDMI ||
                device.type == AudioDeviceInfo.TYPE_HDMI_ARC ||
                device.type == AudioDeviceInfo.TYPE_HDMI_EARC
            ) {
                device.encodings.forEach { encoding ->
                    when (encoding) {
                        AudioFormat.ENCODING_AC3 -> passthrough.add(AudioCodecType.DOLBY_DIGITAL)
                        AudioFormat.ENCODING_E_AC3 -> passthrough.add(AudioCodecType.DOLBY_DIGITAL_PLUS)
                        AudioFormat.ENCODING_E_AC3_JOC -> passthrough.add(AudioCodecType.DOLBY_ATMOS)
                        AudioFormat.ENCODING_DTS -> passthrough.add(AudioCodecType.DTS)
                        AudioFormat.ENCODING_DTS_HD -> passthrough.add(AudioCodecType.DTS_HD)
                    }
                }
            }
        }

        return DeviceCapabilitiesSnapshot(
            hardwareVideoDecoders = hwDecoders,
            displayHdrFormats = displayHdr.distinct(),
            audioPassthroughEncodings = passthrough.distinct(),
            displayMaxRefreshHz = maxRefresh
        )
    }

    fun inspectFromExoPlayerTracks(
        uri: Uri,
        tracks: Tracks,
        containerMimeOrExt: String?,
        activeDecoderName: String?,
        interpolatedOutputFps: Float? = null
    ): DetectedMediaInfo {
        val capabilities = probeDeviceCapabilities()
        var videoFormat: Format? = null
        val audioTracks = mutableListOf<AudioTrackMetadata>()
        val subtitleTracks = mutableListOf<SubtitleTrackMetadata>()

        for (group in tracks.groups) {
            when (group.type) {
                C.TRACK_TYPE_VIDEO -> {
                    for (i in 0 until group.length) {
                        val format = group.getTrackFormat(i)
                        if (group.isTrackSelected(i) || videoFormat == null) {
                            videoFormat = format
                        }
                    }
                }
                C.TRACK_TYPE_AUDIO -> {
                    for (i in 0 until group.length) {
                        val format = group.getTrackFormat(i)
                        val codec = mapAudioCodec(format.sampleMimeType, format.codecs)
                        val channels = format.channelCount.coerceAtLeast(0)
                        val layout = when (channels) {
                            1 -> "Mono"
                            2 -> "Stereo"
                            6 -> "5.1 CH"
                            8 -> "7.1 CH"
                            else -> if (channels > 0) "$channels CH" else "Unknown"
                        }
                        audioTracks.add(
                            AudioTrackMetadata(
                                id = format.id ?: "audio-$i-${group.hashCode()}",
                                label = format.label ?: format.language?.uppercase() ?: "Track ${audioTracks.size + 1}",
                                language = format.language,
                                mimeType = format.sampleMimeType,
                                codec = codec,
                                channelCount = channels,
                                channelLayoutLabel = layout,
                                sampleRateHz = format.sampleRate.coerceAtLeast(0),
                                bitrateBps = format.bitrate.coerceAtLeast(0),
                                isSelected = group.isTrackSelected(i),
                                isHardwareSupported = group.isTrackSupported(i)
                            )
                        )
                    }
                }
                C.TRACK_TYPE_TEXT -> {
                    for (i in 0 until group.length) {
                        val format = group.getTrackFormat(i)
                        subtitleTracks.add(
                            SubtitleTrackMetadata(
                                id = format.id ?: "sub-$i-${group.hashCode()}",
                                label = format.label ?: format.language?.uppercase() ?: "Subtitle ${subtitleTracks.size + 1}",
                                language = format.language,
                                mimeType = format.sampleMimeType,
                                isSelected = group.isTrackSelected(i),
                                isExternal = (format.selectionFlags and C.SELECTION_FLAG_FORCED) == 0 && format.id?.startsWith("ext:") == true
                            )
                        )
                    }
                }
            }
        }

        // Supplement frame rate or bitrate via MediaExtractor if ExoPlayer Format reports NO_VALUE
        val extractedFallback = if (videoFormat == null || videoFormat.frameRate <= 0f || videoFormat.bitrate <= 0) {
            extractLowLevelTrackHints(uri)
        } else {
            null
        }

        val width = videoFormat?.width?.takeIf { it > 0 } ?: extractedFallback?.width ?: 0
        val height = videoFormat?.height?.takeIf { it > 0 } ?: extractedFallback?.height ?: 0
        val sourceFps = videoFormat?.frameRate?.takeIf { it > 0f } ?: extractedFallback?.frameRate ?: 0f
        val videoBitrate = videoFormat?.bitrate?.takeIf { it > 0 } ?: extractedFallback?.videoBitrate ?: 0
        val videoMime = videoFormat?.sampleMimeType ?: extractedFallback?.videoMime

        val detectedVideoCodec = mapVideoCodec(videoMime, videoFormat?.codecs)
        val detectedHdr = mapHdrFormat(videoFormat?.colorInfo, videoMime, videoFormat?.codecs)
        val container = detectContainerFormat(uri, containerMimeOrExt)

        val resolutionBadge = when {
            width >= 3800 || height >= 2100 -> "4K UHD"
            width >= 2500 || height >= 1400 -> "1440p QHD"
            width >= 1900 || height >= 1060 -> "1080p FHD"
            width >= 1260 || height >= 700 -> "720p HD"
            width > 0 && height > 0 -> "${width}x${height}"
            else -> "Unknown"
        }

        val isHwActive = activeDecoderName?.let { name ->
            !name.startsWith("c2.android.", ignoreCase = true) &&
                !name.startsWith("OMX.google.", ignoreCase = true)
        } ?: false

        return DetectedMediaInfo(
            uri = uri.toString(),
            containerLabel = container,
            resolutionLabel = resolutionBadge,
            width = width,
            height = height,
            videoCodec = detectedVideoCodec,
            videoMimeType = videoMime,
            hdrFormat = detectedHdr,
            sourceFps = sourceFps,
            outputFps = interpolatedOutputFps ?: sourceFps,
            videoBitrateBps = videoBitrate,
            audioTracks = audioTracks,
            subtitleTracks = subtitleTracks,
            selectedAudioTrack = audioTracks.firstOrNull { it.isSelected } ?: audioTracks.firstOrNull(),
            deviceCapabilities = capabilities,
            isHardwareDecodingActive = isHwActive
        )
    }

    private data class ExtractorHints(
        val width: Int,
        val height: Int,
        val frameRate: Float,
        val videoBitrate: Int,
        val videoMime: String?
    )

    private fun extractLowLevelTrackHints(uri: Uri): ExtractorHints? {
        val extractor = MediaExtractor()
        return try {
            extractor.setDataSource(context, uri, null)
            for (i in 0 until extractor.trackCount) {
                val format = extractor.getTrackFormat(i)
                val mime = format.getString(MediaFormat.KEY_MIME) ?: continue
                if (mime.startsWith("video/")) {
                    val w = if (format.containsKey(MediaFormat.KEY_WIDTH)) format.getInteger(MediaFormat.KEY_WIDTH) else 0
                    val h = if (format.containsKey(MediaFormat.KEY_HEIGHT)) format.getInteger(MediaFormat.KEY_HEIGHT) else 0
                    val fps = if (format.containsKey(MediaFormat.KEY_FRAME_RATE)) {
                        runCatching { format.getFloat(MediaFormat.KEY_FRAME_RATE) }
                            .getOrElse { format.getInteger(MediaFormat.KEY_FRAME_RATE).toFloat() }
                    } else 0f
                    val bitrate = if (format.containsKey(MediaFormat.KEY_BIT_RATE)) format.getInteger(MediaFormat.KEY_BIT_RATE) else 0
                    return ExtractorHints(w, h, fps, bitrate, mime)
                }
            }
            null
        } catch (_: Throwable) {
            null
        } finally {
            runCatching { extractor.release() }
        }
    }

    private fun mapVideoCodec(mime: String?, codecs: String?): VideoCodecType {
        val c = codecs.orEmpty().lowercase()
        return when {
            mime == MimeTypes.VIDEO_H265 || mime == MimeTypes.VIDEO_DOLBY_VISION || c.startsWith("hvc") || c.startsWith("hev") || c.startsWith("dvhe") || c.startsWith("dvh1") -> VideoCodecType.HEVC
            mime == MimeTypes.VIDEO_H264 || c.startsWith("avc") -> VideoCodecType.AVC
            mime == MimeTypes.VIDEO_AV1 || c.startsWith("av01") -> VideoCodecType.AV1
            mime == MimeTypes.VIDEO_VP9 || c.startsWith("vp09") || c.startsWith("vp9") -> VideoCodecType.VP9
            mime == MimeTypes.VIDEO_MP4V -> VideoCodecType.MPEG4
            else -> VideoCodecType.OTHER
        }
    }

    private fun mapAudioCodec(mime: String?, codecs: String?): AudioCodecType {
        val c = codecs.orEmpty().lowercase()
        return when {
            mime == MimeTypes.AUDIO_E_AC3_JOC || c.contains("ec-3+joc") || c.contains("atmos") -> AudioCodecType.DOLBY_ATMOS
            mime == MimeTypes.AUDIO_E_AC3 || c.startsWith("ec-3") -> AudioCodecType.DOLBY_DIGITAL_PLUS
            mime == MimeTypes.AUDIO_AC3 || c.startsWith("ac-3") -> AudioCodecType.DOLBY_DIGITAL
            mime == MimeTypes.AUDIO_DTS_HD || mime == MimeTypes.AUDIO_DTS_X -> AudioCodecType.DTS_HD
            mime == MimeTypes.AUDIO_DTS -> AudioCodecType.DTS
            mime == MimeTypes.AUDIO_AAC || c.startsWith("mp4a") -> AudioCodecType.AAC
            mime == MimeTypes.AUDIO_FLAC -> AudioCodecType.FLAC
            mime == MimeTypes.AUDIO_OPUS -> AudioCodecType.OPUS
            mime == MimeTypes.AUDIO_RAW -> AudioCodecType.PCM
            else -> AudioCodecType.OTHER
        }
    }

    private fun mapHdrFormat(colorInfo: ColorInfo?, mime: String?, codecs: String?): HdrFormat {
        val c = codecs.orEmpty().lowercase()
        if (mime == MimeTypes.VIDEO_DOLBY_VISION || c.startsWith("dvhe") || c.startsWith("dvh1")) {
            return HdrFormat.DOLBY_VISION
        }
        val transfer = colorInfo?.colorTransfer ?: return HdrFormat.SDR
        return when (transfer) {
            C.COLOR_TRANSFER_ST2084 -> {
                if (colorInfo.hdrStaticInfo != null) HdrFormat.HDR10 else HdrFormat.HDR10
            }
            C.COLOR_TRANSFER_HLG -> HdrFormat.HLG
            else -> HdrFormat.SDR
        }
    }

    private fun detectContainerFormat(uri: Uri, containerHint: String?): String {
        val mime = context.contentResolver.getType(uri).orEmpty().lowercase()
        val hint = containerHint.orEmpty().lowercase()
        val path = uri.lastPathSegment.orEmpty().lowercase()
        return when {
            mime.contains("matroska") || hint.contains("matroska") || path.endsWith(".mkv") -> "MKV"
            mime.contains("webm") || hint.contains("webm") || path.endsWith(".webm") -> "WebM"
            mime.contains("mp4") || hint.contains("mp4") || path.endsWith(".mp4") -> "MP4"
            mime.contains("quicktime") || path.endsWith(".mov") -> "MOV"
            mime.contains("avi") || mime.contains("msvideo") || path.endsWith(".avi") -> "AVI"
            else -> "Media"
        }
    }

    private fun isHardwareAccelerated(info: android.media.MediaCodecInfo): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            info.isHardwareAccelerated
        } else {
            !info.name.startsWith("OMX.google.", ignoreCase = true)
        }
    }
}
