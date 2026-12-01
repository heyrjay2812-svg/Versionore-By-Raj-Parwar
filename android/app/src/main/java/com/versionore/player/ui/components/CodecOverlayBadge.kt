package com.versionore.player.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.GraphicEq
import androidx.compose.material.icons.rounded.HighQuality
import androidx.compose.material.icons.rounded.HdrOn
import androidx.compose.material.icons.rounded.Memory
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material.icons.rounded.SurroundSound
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.versionore.player.metadata.AudioCodecType
import com.versionore.player.metadata.DetectedMediaInfo
import com.versionore.player.metadata.HdrFormat
import com.versionore.player.ui.theme.VersionoreColors
import kotlinx.coroutines.delay
import java.util.Locale

/**
 * Right-top corner Codec Information Overlay.
 * Auto-hides after 5 seconds of inactivity; tapping opens detailed track & device inspector.
 * Displays ONLY verified track metadata (never filename heuristics).
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun RightTopCodecOverlay(
    mediaInfo: DetectedMediaInfo?,
    visible: Boolean,
    enabledInSettings: Boolean,
    onAutoHide: () -> Unit,
    onOpenDetails: () -> Unit,
    modifier: Modifier = Modifier
) {
    LaunchedEffect(visible, mediaInfo?.uri) {
        if (visible && enabledInSettings && mediaInfo != null) {
            delay(5_000L)
            onAutoHide()
        }
    }

    AnimatedVisibility(
        visible = enabledInSettings && visible && mediaInfo != null,
        enter = fadeIn(),
        exit = fadeOut(),
        modifier = modifier
    ) {
        mediaInfo?.let { info ->
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = Color(0xCC090910),
                border = BorderStroke(1.dp, Color(0x38FFFFFF)),
                modifier = Modifier
                    .clickable(onClick = onOpenDetails)
                    .padding(2.dp)
            ) {
                Column(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                    horizontalAlignment = Alignment.End
                ) {
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        if (info.resolutionLabel != "Unknown") {
                            CodecBadge(
                                label = info.resolutionLabel,
                                icon = Icons.Rounded.HighQuality,
                                accent = VersionoreColors.ElectricBlue
                            )
                        }
                        CodecBadge(
                            label = info.videoCodec.badgeLabel,
                            icon = Icons.Rounded.Memory,
                            accent = VersionoreColors.VioletAccent
                        )
                        if (info.hdrFormat != HdrFormat.SDR) {
                            CodecBadge(
                                label = info.hdrFormat.badgeLabel,
                                icon = Icons.Rounded.HdrOn,
                                accent = Color(0xFFFBBF24)
                            )
                        }
                        CodecBadge(
                            label = info.containerLabel,
                            icon = null,
                            accent = VersionoreColors.TextMuted
                        )
                    }

                    info.selectedAudioTrack?.let { audio ->
                        Spacer(modifier = Modifier.height(6.dp))
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            val audioAccent = when (audio.codec) {
                                AudioCodecType.DOLBY_ATMOS,
                                AudioCodecType.DOLBY_DIGITAL_PLUS,
                                AudioCodecType.DOLBY_DIGITAL -> Color(0xFF38BDF8)
                                AudioCodecType.DTS,
                                AudioCodecType.DTS_HD -> Color(0xFFA78BFA)
                                else -> VersionoreColors.TextPrimary
                            }
                            CodecBadge(
                                label = audio.codec.badgeLabel,
                                icon = Icons.Rounded.SurroundSound,
                                accent = audioAccent
                            )
                            if (audio.channelLayoutLabel != "Unknown") {
                                CodecBadge(
                                    label = audio.channelLayoutLabel,
                                    icon = Icons.Rounded.GraphicEq,
                                    accent = VersionoreColors.TextMuted
                                )
                            }
                            if (info.sourceFps > 0f) {
                                val fpsText = if (info.outputFps > info.sourceFps + 0.5f) {
                                    String.format(Locale.US, "%.1f→%.1f FPS", info.sourceFps, info.outputFps)
                                } else {
                                    String.format(Locale.US, "%.2f FPS", info.sourceFps)
                                }
                                CodecBadge(
                                    label = fpsText,
                                    icon = Icons.Rounded.Speed,
                                    accent = VersionoreColors.ElectricBlue
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CodecBadge(
    label: String,
    icon: ImageVector?,
    accent: Color
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .background(Color(0x24FFFFFF), RoundedCornerShape(8.dp))
            .padding(horizontal = 7.dp, vertical = 3.dp)
    ) {
        if (icon != null) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = accent,
                modifier = Modifier.size(12.dp)
            )
            Spacer(modifier = Modifier.width(4.dp))
        }
        Text(
            text = label,
            color = VersionoreColors.TextPrimary,
            fontSize = 11.sp,
            fontWeight = FontWeight.SemiBold,
            fontFamily = FontFamily.Monospace
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DetailedMediaInfoSheet(
    mediaInfo: DetectedMediaInfo,
    onDismiss: () -> Unit
) {
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = VersionoreColors.SurfaceObsidian,
        contentColor = VersionoreColors.TextPrimary
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp)
        ) {
            Text(
                text = "Verified Media & Hardware Telemetry",
                fontSize = 18.sp,
                fontWeight = FontWeight.Bold,
                color = VersionoreColors.TextPrimary
            )
            Text(
                text = "Inspected directly from Media3 Tracks, MediaExtractor & Device MediaCodecList",
                fontSize = 12.sp,
                color = VersionoreColors.TextMuted
            )
            Spacer(modifier = Modifier.height(14.dp))
            HorizontalDivider(color = VersionoreColors.HairlineBorder)
            Spacer(modifier = Modifier.height(12.dp))

            InfoRow("Container", mediaInfo.containerLabel)
            InfoRow("Resolution", "${mediaInfo.width} × ${mediaInfo.height} (${mediaInfo.resolutionLabel})")
            InfoRow("Video Codec", "${mediaInfo.videoCodec.badgeLabel} (${mediaInfo.videoMimeType ?: "N/A"})")
            InfoRow("HDR Transfer", mediaInfo.hdrFormat.badgeLabel)
            InfoRow("Source FPS", if (mediaInfo.sourceFps > 0f) String.format(Locale.US, "%.3f fps", mediaInfo.sourceFps) else "Unavailable")
            InfoRow("Output FPS", if (mediaInfo.outputFps > 0f) String.format(Locale.US, "%.3f fps", mediaInfo.outputFps) else "Unavailable")
            InfoRow("Video Bitrate", formatBitrate(mediaInfo.videoBitrateBps))
            InfoRow("Decoder Mode", if (mediaInfo.isHardwareDecodingActive) "Hardware MediaCodec" else "Software / Fallback")

            Spacer(modifier = Modifier.height(12.dp))
            HorizontalDivider(color = VersionoreColors.HairlineBorder)
            Spacer(modifier = Modifier.height(12.dp))

            val audio = mediaInfo.selectedAudioTrack
            InfoRow("Selected Audio Track", audio?.label ?: "None")
            InfoRow("Audio Codec", audio?.codec?.badgeLabel ?: "N/A")
            InfoRow("Channel Layout", audio?.channelLayoutLabel ?: "N/A")
            InfoRow("Sample Rate", if ((audio?.sampleRateHz ?: 0) > 0) "${audio?.sampleRateHz} Hz" else "N/A")
            InfoRow("Audio Bitrate", formatBitrate(audio?.bitrateBps ?: 0))

            Spacer(modifier = Modifier.height(12.dp))
            HorizontalDivider(color = VersionoreColors.HairlineBorder)
            Spacer(modifier = Modifier.height(12.dp))

            InfoRow(
                "Display HDR Support",
                mediaInfo.deviceCapabilities.displayHdrFormats
                    .takeIf { it.isNotEmpty() }
                    ?.joinToString(", ") { it.badgeLabel } ?: "SDR Only"
            )
            InfoRow(
                "HDMI/ARC Passthrough",
                mediaInfo.deviceCapabilities.audioPassthroughEncodings
                    .takeIf { it.isNotEmpty() }
                    ?.joinToString(", ") { it.badgeLabel } ?: "PCM Stereo Output"
            )
            Spacer(modifier = Modifier.height(24.dp))
        }
    }
}

@Composable
private fun InfoRow(label: String, value: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 5.dp),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(text = label, color = VersionoreColors.TextMuted, fontSize = 13.sp)
        Text(
            text = value,
            color = VersionoreColors.TextPrimary,
            fontSize = 13.sp,
            fontFamily = FontFamily.Monospace,
            fontWeight = FontWeight.Medium
        )
    }
}

private fun formatBitrate(bps: Int): String {
    if (bps <= 0) return "Variable / N/A"
    return if (bps >= 1_000_000) {
        String.format(Locale.US, "%.2f Mbps", bps / 1_000_000f)
    } else {
        "${bps / 1000} kbps"
    }
}
