package com.versionore.player.ui.audio

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.versionore.player.audio.AudioDspConfig
import com.versionore.player.audio.EQ_CENTER_FREQUENCIES_HZ
import com.versionore.player.audio.EqPreset
import com.versionore.player.audio.SpeakerCalibration
import com.versionore.player.audio.VirtualChannelLayout
import com.versionore.player.audio.VirtualSpeakerRole
import com.versionore.player.ui.theme.GlassBorder
import com.versionore.player.ui.theme.GlassCardShape
import com.versionore.player.ui.theme.VersionoreColors
import java.util.Locale
import kotlin.math.cos
import kotlin.math.sin

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AudioEqualizerScreen(
    config: AudioDspConfig,
    isPlatformSpatializerActive: Boolean,
    onUpdateConfig: ((AudioDspConfig) -> AudioDspConfig) -> Unit,
    modifier: Modifier = Modifier
) {
    val activeSpeakers = remember(config.channelLayout) {
        VirtualSpeakerRole.rolesForLayout(config.channelLayout)
    }
    var selectedSpeaker by remember(config.channelLayout) {
        mutableStateOf(VirtualSpeakerRole.FL)
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(VersionoreColors.AmoledBlack)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = "Cinema Audio Equalizer & Virtual Surround",
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            color = VersionoreColors.TextPrimary
        )

        // Soundstage Modes: 3D Surround, Spatial Surround, True Cinematic Sound
        Surface(shape = GlassCardShape, color = VersionoreColors.SurfaceObsidian, border = GlassBorder, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Cinema Acoustic Processing", fontWeight = FontWeight.SemiBold, color = VersionoreColors.ElectricBlue)
                Spacer(modifier = Modifier.height(8.dp))

                DspToggle("True Cinematic Sound (LFE + Dialogue + Dynamics)", config.trueCinematicSound) { checked ->
                    onUpdateConfig {
                        val updated = it.copy(trueCinematicSound = checked)
                        if (checked) updated.copy(preset = EqPreset.TRUE_CINEMATIC, bandGainsDb = EqPreset.TRUE_CINEMATIC.bandsDb) else updated
                    }
                }
                DspToggle("3D Surround Virtualizer", config.threeDSurroundEnabled) { checked ->
                    onUpdateConfig { it.copy(threeDSurroundEnabled = checked) }
                }
                if (config.threeDSurroundEnabled) {
                    Slider(
                        value = config.threeDDepth,
                        onValueChange = { v -> onUpdateConfig { it.copy(threeDDepth = v) } },
                        colors = SliderDefaults.colors(thumbColor = VersionoreColors.ElectricBlue, activeTrackColor = VersionoreColors.VioletAccent)
                    )
                }

                DspToggle(
                    label = if (isPlatformSpatializerActive) "Spatial Surround (Android Spatializer Active)" else "Spatial Surround (HRTF Height Engine)",
                    checked = config.spatialSurroundEnabled
                ) { checked ->
                    onUpdateConfig { it.copy(spatialSurroundEnabled = checked) }
                }
                if (config.spatialSurroundEnabled) {
                    Slider(
                        value = config.spatialImmersion,
                        onValueChange = { v -> onUpdateConfig { it.copy(spatialImmersion = v) } },
                        colors = SliderDefaults.colors(thumbColor = VersionoreColors.ElectricBlue, activeTrackColor = VersionoreColors.VioletAccent)
                    )
                }
            }
        }

        // Virtual 5.1 / 7.1 / 9.1 Speaker Configuration
        Surface(shape = GlassCardShape, color = VersionoreColors.SurfaceObsidian, border = GlassBorder, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Virtual Channel Layout (Up to 9.1 CH)", fontWeight = FontWeight.SemiBold, color = VersionoreColors.VioletAccent)
                Spacer(modifier = Modifier.height(10.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    VirtualChannelLayout.entries.forEach { layout ->
                        FilterChip(
                            selected = config.channelLayout == layout,
                            onClick = { onUpdateConfig { it.copy(channelLayout = layout) } },
                            label = { Text(layout.label, fontSize = 12.sp) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Acoustic Soundstage Visualizer
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(210.dp)
                        .background(Color(0xFF05050A), RoundedCornerShape(14.dp))
                ) {
                    Canvas(modifier = Modifier.size(185.dp)) {
                        val center = Offset(size.width / 2f, size.height / 2f)
                        val radius = size.minDimension * 0.42f
                        drawCircle(color = Color(0x22FFFFFF), radius = radius, center = center, style = Stroke(1.5f))
                        drawCircle(color = Color(0x16FFFFFF), radius = radius * 0.58f, center = center, style = Stroke(1f))
                        drawCircle(color = VersionoreColors.ElectricBlue, radius = 8f, center = center)

                        activeSpeakers.forEach { role ->
                            val rad = Math.toRadians((role.defaultAzimuthDeg - 90f).toDouble())
                            val dist = if (role.defaultElevationDeg > 0f) radius * 0.68f else radius
                            val pos = Offset(
                                x = center.x + (cos(rad) * dist).toFloat(),
                                y = center.y + (sin(rad) * dist).toFloat()
                            )
                            val cal = config.speakerCalibrations[role]
                            val isSelected = selectedSpeaker == role
                            val nodeColor = when {
                                cal?.enabled == false -> Color(0xFF3F3F46)
                                isSelected -> VersionoreColors.ElectricBlue
                                else -> VersionoreColors.VioletAccent
                            }
                            drawCircle(color = nodeColor, radius = if (isSelected) 13f else 9f, center = pos)
                        }
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    activeSpeakers.forEach { role ->
                        FilterChip(
                            selected = selectedSpeaker == role,
                            onClick = { selectedSpeaker = role },
                            label = { Text(role.shortLabel, fontFamily = FontFamily.Monospace, fontSize = 11.sp) }
                        )
                    }
                }

                val cal = config.speakerCalibrations[selectedSpeaker] ?: SpeakerCalibration(selectedSpeaker)
                Spacer(modifier = Modifier.height(10.dp))
                HorizontalDivider(color = VersionoreColors.HairlineBorder)
                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "${selectedSpeaker.fullName} (${selectedSpeaker.shortLabel})",
                        color = VersionoreColors.TextPrimary,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 14.sp
                    )
                    Switch(
                        checked = cal.enabled,
                        onCheckedChange = { enabled ->
                            onUpdateConfig {
                                val nextMap = it.speakerCalibrations.toMutableMap()
                                nextMap[selectedSpeaker] = cal.copy(enabled = enabled)
                                it.copy(speakerCalibrations = nextMap)
                            }
                        }
                    )
                }

                Text(
                    text = String.format(Locale.US, "Speaker Trim: %+.1f dB", cal.gainDb),
                    color = VersionoreColors.TextMuted,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 12.sp
                )
                Slider(
                    value = cal.gainDb,
                    onValueChange = { v ->
                        onUpdateConfig {
                            val nextMap = it.speakerCalibrations.toMutableMap()
                            nextMap[selectedSpeaker] = cal.copy(gainDb = v)
                            it.copy(speakerCalibrations = nextMap)
                        }
                    },
                    valueRange = -12f..6f
                )

                Text(
                    text = String.format(Locale.US, "Acoustic Delay: %.1f ms", cal.delayMs),
                    color = VersionoreColors.TextMuted,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 12.sp
                )
                Slider(
                    value = cal.delayMs,
                    onValueChange = { v ->
                        onUpdateConfig {
                            val nextMap = it.speakerCalibrations.toMutableMap()
                            nextMap[selectedSpeaker] = cal.copy(delayMs = v)
                            it.copy(speakerCalibrations = nextMap)
                        }
                    },
                    valueRange = 0f..25f
                )
            }
        }

        // 10-Band Parametric Equalizer
        Surface(shape = GlassCardShape, color = VersionoreColors.SurfaceObsidian, border = GlassBorder, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                DspToggle("10-Band Equalizer", config.equalizerEnabled) { checked ->
                    onUpdateConfig { it.copy(equalizerEnabled = checked) }
                }
                Spacer(modifier = Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    EqPreset.entries.filter { it != EqPreset.CUSTOM }.forEach { preset ->
                        FilterChip(
                            selected = config.preset == preset,
                            onClick = {
                                onUpdateConfig { it.copy(preset = preset, bandGainsDb = preset.bandsDb) }
                            },
                            label = { Text(preset.label, fontSize = 12.sp) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(12.dp))
                EQ_CENTER_FREQUENCIES_HZ.forEachIndexed { idx, freq ->
                    val gain = config.bandGainsDb.getOrElse(idx) { 0f }
                    val label = if (freq >= 1000) "${freq / 1000}k" else "${freq}"
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                        Text(label, fontFamily = FontFamily.Monospace, fontSize = 11.sp, color = VersionoreColors.TextMuted, modifier = Modifier.width(38.dp))
                        Slider(
                            value = gain,
                            onValueChange = { v ->
                                onUpdateConfig {
                                    val nextBands = it.bandGainsDb.toMutableList()
                                    nextBands[idx] = v
                                    it.copy(preset = EqPreset.CUSTOM, bandGainsDb = nextBands)
                                }
                            },
                            valueRange = -12f..12f,
                            modifier = Modifier.weight(1f)
                        )
                        Text(
                            text = String.format(Locale.US, "%+.1fdB", gain),
                            fontFamily = FontFamily.Monospace,
                            fontSize = 11.sp,
                            color = VersionoreColors.TextPrimary,
                            modifier = Modifier.width(52.dp)
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(80.dp))
    }
}

@Composable
private fun DspToggle(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onChange(!checked) }
            .padding(vertical = 4.dp)
    ) {
        Text(label, color = VersionoreColors.TextPrimary, fontSize = 14.sp, modifier = Modifier.weight(1f))
        Switch(checked = checked, onCheckedChange = onChange)
    }
}
