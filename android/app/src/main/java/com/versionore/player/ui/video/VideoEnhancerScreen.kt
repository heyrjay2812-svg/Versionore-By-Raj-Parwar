package com.versionore.player.ui.video

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.versionore.player.ui.theme.GlassBorder
import com.versionore.player.ui.theme.GlassCardShape
import com.versionore.player.ui.theme.VersionoreColors
import com.versionore.player.video.EnhancerPreset
import com.versionore.player.video.VideoEnhancerConfig
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun VideoEnhancerScreen(
    config: VideoEnhancerConfig,
    onUpdateConfig: ((VideoEnhancerConfig) -> VideoEnhancerConfig) -> Unit,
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
        Text(
            text = "Cinema Video Enhancer (GPU Shader)",
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            color = VersionoreColors.TextPrimary
        )

        Surface(shape = GlassCardShape, color = VersionoreColors.SurfaceObsidian, border = GlassBorder, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                EnhanceToggle("Enable Video Enhancer", config.enabled) { checked ->
                    onUpdateConfig { it.copy(enabled = checked) }
                }
                EnhanceToggle("Split-Screen A/B Compare", config.splitCompareEnabled) { checked ->
                    onUpdateConfig { it.copy(splitCompareEnabled = checked) }
                }
                Spacer(modifier = Modifier.height(10.dp))
                Text("Optical Presets", fontWeight = FontWeight.SemiBold, color = VersionoreColors.ElectricBlue)
                Spacer(modifier = Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    EnhancerPreset.entries.filter { it != EnhancerPreset.CUSTOM }.forEach { preset ->
                        FilterChip(
                            selected = config.preset == preset,
                            onClick = {
                                onUpdateConfig {
                                    it.copy(
                                        enabled = preset != EnhancerPreset.OFF,
                                        preset = preset,
                                        sharpness = preset.sharpness,
                                        contrast = preset.contrast,
                                        saturation = preset.saturation,
                                        brightness = preset.brightness,
                                        temperature = preset.temperature,
                                        denoise = preset.denoise
                                    )
                                }
                            },
                            label = { Text(preset.label, fontSize = 12.sp) }
                        )
                    }
                }
            }
        }

        Surface(shape = GlassCardShape, color = VersionoreColors.SurfaceObsidian, border = GlassBorder, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Fine-Tune Parameters", fontWeight = FontWeight.SemiBold, color = VersionoreColors.VioletAccent)

                EnhanceSlider(
                    label = "Detail Sharpness",
                    value = config.sharpness,
                    range = 0f..1f,
                    valueLabel = "${(config.sharpness * 100).toInt()}%"
                ) { v ->
                    onUpdateConfig { it.copy(enabled = true, preset = EnhancerPreset.CUSTOM, sharpness = v) }
                }

                EnhanceSlider(
                    label = "Dynamic Contrast",
                    value = config.contrast,
                    range = 0.75f..1.45f,
                    valueLabel = "${(config.contrast * 100).toInt()}%"
                ) { v ->
                    onUpdateConfig { it.copy(enabled = true, preset = EnhancerPreset.CUSTOM, contrast = v) }
                }

                EnhanceSlider(
                    label = "Color Saturation",
                    value = config.saturation,
                    range = 0.70f..1.50f,
                    valueLabel = "${(config.saturation * 100).toInt()}%"
                ) { v ->
                    onUpdateConfig { it.copy(enabled = true, preset = EnhancerPreset.CUSTOM, saturation = v) }
                }

                EnhanceSlider(
                    label = "Shadow Brightness",
                    value = config.brightness,
                    range = 0.75f..1.35f,
                    valueLabel = "${(config.brightness * 100).toInt()}%"
                ) { v ->
                    onUpdateConfig { it.copy(enabled = true, preset = EnhancerPreset.CUSTOM, brightness = v) }
                }

                EnhanceSlider(
                    label = "Color Temperature",
                    value = config.temperature,
                    range = -0.30f..0.30f,
                    valueLabel = String.format(Locale.US, "%+.0f", config.temperature * 100f)
                ) { v ->
                    onUpdateConfig { it.copy(enabled = true, preset = EnhancerPreset.CUSTOM, temperature = v) }
                }

                EnhanceSlider(
                    label = "Noise & Banding Reduction",
                    value = config.denoise,
                    range = 0f..1f,
                    valueLabel = "${(config.denoise * 100).toInt()}%"
                ) { v ->
                    onUpdateConfig { it.copy(enabled = true, preset = EnhancerPreset.CUSTOM, denoise = v) }
                }
            }
        }
        Spacer(modifier = Modifier.height(80.dp))
    }
}

@Composable
private fun EnhanceToggle(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onChange(!checked) }
            .padding(vertical = 4.dp)
    ) {
        Text(label, color = VersionoreColors.TextPrimary, fontSize = 14.sp)
        Switch(checked = checked, onCheckedChange = onChange)
    }
}

@Composable
private fun EnhanceSlider(
    label: String,
    value: Float,
    range: ClosedFloatingPointRange<Float>,
    valueLabel: String,
    onValueChange: (Float) -> Unit
) {
    Column {
        Row(
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(label, color = VersionoreColors.TextMuted, fontSize = 12.sp)
            Text(valueLabel, color = VersionoreColors.TextPrimary, fontFamily = FontFamily.Monospace, fontSize = 12.sp)
        }
        Slider(
            value = value,
            onValueChange = onValueChange,
            valueRange = range,
            colors = SliderDefaults.colors(
                thumbColor = VersionoreColors.ElectricBlue,
                activeTrackColor = VersionoreColors.VioletAccent
            )
        )
    }
}
