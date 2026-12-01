package com.versionore.player.ui.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.versionore.player.data.preferences.AspectRatioMode
import com.versionore.player.data.preferences.DecoderPreference
import com.versionore.player.data.preferences.UserPreferences
import com.versionore.player.ui.theme.GlassBorder
import com.versionore.player.ui.theme.GlassCardShape
import com.versionore.player.ui.theme.VersionoreColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(
    preferences: UserPreferences,
    onUpdateDecoder: (DecoderPreference) -> Unit,
    onUpdateAutoFps: (Boolean) -> Unit,
    onUpdateAspectRatio: (AspectRatioMode) -> Unit,
    onUpdatePassthrough: (Boolean) -> Unit,
    onUpdateCodecOverlay: (Boolean) -> Unit,
    onUpdateForceTv: (Boolean) -> Unit,
    onUpdateSubtitleSize: (Float) -> Unit,
    onOpenMotionSettings: () -> Unit,
    onOpenAudioEqualizer: () -> Unit,
    onOpenVideoEnhancer: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .background(VersionoreColors.AmoledBlack)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Settings", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = VersionoreColors.TextPrimary)

        // Playback Section
        Surface(shape = GlassCardShape, color = VersionoreColors.SurfaceObsidian, border = GlassBorder, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Playback Engine", fontWeight = FontWeight.SemiBold, color = VersionoreColors.ElectricBlue)
                Spacer(modifier = Modifier.height(10.dp))
                Text("Video Decoder", color = VersionoreColors.TextMuted, fontSize = 12.sp)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    DecoderPreference.entries.forEach { pref ->
                        FilterChip(
                            selected = preferences.decoderPreference == pref,
                            onClick = { onUpdateDecoder(pref) },
                            label = { Text(pref.label, fontSize = 12.sp) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(10.dp))
                Text("Default Aspect Ratio", color = VersionoreColors.TextMuted, fontSize = 12.sp)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    AspectRatioMode.entries.forEach { mode ->
                        FilterChip(
                            selected = preferences.aspectRatioMode == mode,
                            onClick = { onUpdateAspectRatio(mode) },
                            label = { Text(mode.label, fontSize = 12.sp) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                SettingSwitch("Auto Frame Rate Matching", preferences.autoFrameRateMatching, onUpdateAutoFps)
                SettingSwitch("HDMI / Audio Passthrough", preferences.audioPassthrough, onUpdatePassthrough)
            }
        }

        // Audio Equalizer & Virtual 5.1-9.1 Surround Summary Card
        Surface(
            shape = GlassCardShape,
            color = VersionoreColors.SurfaceObsidian,
            border = GlassBorder,
            onClick = onOpenAudioEqualizer,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Cinema Equalizer & Virtual Surround", fontWeight = FontWeight.SemiBold, color = VersionoreColors.ElectricBlue)
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "${preferences.audioDspConfig.channelLayout.label} · ${preferences.audioDspConfig.preset.label} · ${if (preferences.audioDspConfig.trueCinematicSound) "True Cinematic Sound" else "Standard"}",
                    color = VersionoreColors.TextMuted,
                    fontSize = 13.sp
                )
            }
        }

        // Video Enhancer Summary Card
        Surface(
            shape = GlassCardShape,
            color = VersionoreColors.SurfaceObsidian,
            border = GlassBorder,
            onClick = onOpenVideoEnhancer,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Cinema Video Enhancer (GPU)", fontWeight = FontWeight.SemiBold, color = VersionoreColors.VioletAccent)
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = if (preferences.videoEnhancerConfig.enabled) {
                        "${preferences.videoEnhancerConfig.preset.label} · Sharp ${(preferences.videoEnhancerConfig.sharpness * 100).toInt()}% · Contrast ${(preferences.videoEnhancerConfig.contrast * 100).toInt()}%"
                    } else {
                        "Off · Original Picture"
                    },
                    color = VersionoreColors.TextMuted,
                    fontSize = 13.sp
                )
            }
        }

        // AI Motion Summary Card
        Surface(
            shape = GlassCardShape,
            color = VersionoreColors.SurfaceObsidian,
            border = GlassBorder,
            onClick = onOpenMotionSettings,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("AI Motion (MEMC)", fontWeight = FontWeight.SemiBold, color = VersionoreColors.VioletAccent)
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "${preferences.motionConfig.interpolationMode.label} · ${preferences.motionConfig.inferenceMode.label} · Strength: ${preferences.motionConfig.strength.label}",
                    color = VersionoreColors.TextMuted,
                    fontSize = 13.sp
                )
            }
        }

        // Appearance & Subtitles
        Surface(shape = GlassCardShape, color = VersionoreColors.SurfaceObsidian, border = GlassBorder, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Appearance & Subtitles", fontWeight = FontWeight.SemiBold, color = VersionoreColors.ElectricBlue)
                Spacer(modifier = Modifier.height(8.dp))
                SettingSwitch("Right-Top Codec Overlay", preferences.showCodecOverlay, onUpdateCodecOverlay)
                SettingSwitch("Android TV 10-Foot Interface", preferences.forceTvInterface, onUpdateForceTv)
                Spacer(modifier = Modifier.height(8.dp))
                Text("Subtitle Font Size (${preferences.subtitleFontSizeSp.toInt()} sp)", color = VersionoreColors.TextMuted, fontSize = 12.sp)
                Slider(
                    value = preferences.subtitleFontSizeSp,
                    onValueChange = onUpdateSubtitleSize,
                    valueRange = 12f..32f
                )
            }
        }
        Spacer(modifier = Modifier.height(80.dp))
    }
}

@Composable
private fun SettingSwitch(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp)
    ) {
        Text(label, color = VersionoreColors.TextPrimary, fontSize = 14.sp)
        Switch(checked = checked, onCheckedChange = onChange)
    }
}
