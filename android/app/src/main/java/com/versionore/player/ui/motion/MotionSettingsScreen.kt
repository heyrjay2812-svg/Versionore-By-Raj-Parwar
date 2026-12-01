package com.versionore.player.ui.motion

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
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.versionore.player.data.local.db.InterpolationModelEntity
import com.versionore.player.data.preferences.UserPreferences
import com.versionore.player.motion.InferenceMode
import com.versionore.player.motion.InterpolationAvailability
import com.versionore.player.motion.InterpolationMode
import com.versionore.player.motion.MotionConfig
import com.versionore.player.motion.MotionEngineCoordinator
import com.versionore.player.motion.MotionStrength
import com.versionore.player.motion.OnlineProcessingQuality
import com.versionore.player.ui.theme.GlassBorder
import com.versionore.player.ui.theme.GlassCardShape
import com.versionore.player.ui.theme.VersionoreColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MotionSettingsScreen(
    preferences: UserPreferences,
    models: List<InterpolationModelEntity>,
    coordinator: MotionEngineCoordinator,
    onUpdateMotionConfig: ((MotionConfig) -> MotionConfig) -> Unit,
    onUpdateCloudEndpoint: (String) -> Unit,
    onDownloadModel: (modelId: String, url: String) -> Unit,
    modifier: Modifier = Modifier
) {
    val config = preferences.motionConfig
    val status by coordinator.status.collectAsState()
    val hwCaps = remember { coordinator.offlineEngine.probeDeviceInferenceCapabilities() }
    var endpointInput by remember(preferences.cloudEndpointUrl) { mutableStateOf(preferences.cloudEndpointUrl) }
    var modelRepoUrl by remember { mutableStateOf("") }

    LaunchedEffect(config, preferences.cloudEndpointUrl) {
        coordinator.evaluateAndSelect(config)
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(VersionoreColors.AmoledBlack)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("AI Motion Interpolation (MEMC)", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = VersionoreColors.TextPrimary)

        // Honest Availability Banner
        Surface(
            shape = GlassCardShape,
            color = VersionoreColors.SurfaceObsidian,
            border = GlassBorder,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Engine Status", fontWeight = FontWeight.SemiBold, color = VersionoreColors.ElectricBlue)
                Spacer(modifier = Modifier.height(4.dp))
                val statusLabel = when (val st = status) {
                    is InterpolationAvailability.Ready -> "Active & Verified"
                    is InterpolationAvailability.Unavailable -> "Unavailable — ${st.reason}"
                    is InterpolationAvailability.FallbackToOriginal -> "Original Playback Fallback — ${st.reason}"
                }
                Text(statusLabel, color = VersionoreColors.TextPrimary, fontSize = 13.sp)
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "VERSIONORE never simulates interpolation by duplicating frames or altering FPS labels.",
                    color = VersionoreColors.TextMuted,
                    fontSize = 12.sp
                )
            }
        }

        // Mode & Target FPS
        Surface(shape = GlassCardShape, color = VersionoreColors.SurfaceObsidian, border = GlassBorder, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Target Frame Rate Mode", fontWeight = FontWeight.SemiBold, color = VersionoreColors.TextPrimary)
                Spacer(modifier = Modifier.height(10.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    InterpolationMode.entries.forEach { mode ->
                        FilterChip(
                            selected = config.interpolationMode == mode,
                            onClick = { onUpdateMotionConfig { it.copy(interpolationMode = mode) } },
                            label = { Text(mode.label, fontSize = 12.sp) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))
                Text("Motion Strength", fontWeight = FontWeight.SemiBold, color = VersionoreColors.TextPrimary)
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    MotionStrength.entries.forEach { strength ->
                        FilterChip(
                            selected = config.strength == strength,
                            onClick = { onUpdateMotionConfig { it.copy(strength = strength) } },
                            label = { Text(strength.label, fontSize = 12.sp) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))
                ToggleRow("Frame Blending Control", config.frameBlending) { checked ->
                    onUpdateMotionConfig { it.copy(frameBlending = checked) }
                }
                ToggleRow("Motion Artifact Reduction", config.artifactReduction) { checked ->
                    onUpdateMotionConfig { it.copy(artifactReduction = checked) }
                }
                ToggleRow("Scene-Change Detection", config.sceneChangeDetection) { checked ->
                    onUpdateMotionConfig { it.copy(sceneChangeDetection = checked) }
                }
            }
        }

        // Online / Offline / Auto Switch
        Surface(shape = GlassCardShape, color = VersionoreColors.SurfaceObsidian, border = GlassBorder, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Execution Mode", fontWeight = FontWeight.SemiBold, color = VersionoreColors.TextPrimary)
                Spacer(modifier = Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    InferenceMode.entries.forEach { mode ->
                        FilterChip(
                            selected = config.inferenceMode == mode,
                            onClick = { onUpdateMotionConfig { it.copy(inferenceMode = mode) } },
                            label = { Text(mode.label, fontSize = 12.sp) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))
                HorizontalDivider(color = VersionoreColors.HairlineBorder)
                Spacer(modifier = Modifier.height(12.dp))

                Text("Online Cloud GPU Mode", fontWeight = FontWeight.SemiBold, color = VersionoreColors.ElectricBlue)
                Spacer(modifier = Modifier.height(6.dp))
                OutlinedTextField(
                    value = endpointInput,
                    onValueChange = { endpointInput = it },
                    label = { Text("HTTPS Inference Endpoint") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OnlineProcessingQuality.entries.forEach { q ->
                        FilterChip(
                            selected = config.onlineQuality == q,
                            onClick = { onUpdateMotionConfig { it.copy(onlineQuality = q) } },
                            label = { Text(q.label, fontSize = 11.sp) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                Button(
                    onClick = { onUpdateCloudEndpoint(endpointInput) },
                    colors = ButtonDefaults.buttonColors(containerColor = VersionoreColors.VioletAccent)
                ) {
                    Text("Save Secure Endpoint")
                }
            }
        }

        // Offline Model Manager & Hardware Telemetry
        Surface(shape = GlassCardShape, color = VersionoreColors.SurfaceObsidian, border = GlassBorder, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Offline Mode & Hardware Monitor", fontWeight = FontWeight.SemiBold, color = VersionoreColors.VioletAccent)
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "NNAPI: ${if (hwCaps.hasNnapiSupport) "Supported" else "No"} · Vulkan Compute: ${if (hwCaps.hasVulkanOrGpuCompute) "Supported" else "No"} · Free RAM: ${hwCaps.availableMemoryMb} MB · Thermal: ${hwCaps.thermalStatusLabel}",
                    color = VersionoreColors.TextMuted,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp
                )
                Spacer(modifier = Modifier.height(10.dp))
                ToggleRow("Use GPU / NNAPI Acceleration", config.useGpuOrNnapi) { checked ->
                    onUpdateMotionConfig { it.copy(useGpuOrNnapi = checked) }
                }
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = modelRepoUrl,
                    onValueChange = { modelRepoUrl = it },
                    label = { Text("Model Artifact HTTPS URL (.onnx)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(10.dp))
                models.forEach { model ->
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 6.dp)
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(model.displayName, color = VersionoreColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                            Text("${model.architecture} · ${model.sizeBytes / (1024 * 1024)} MB · ${if (model.isDownloaded) "Downloaded" else "Not Downloaded"}", color = VersionoreColors.TextMuted, fontSize = 11.sp)
                        }
                        Button(
                            onClick = { onDownloadModel(model.modelId, modelRepoUrl) },
                            colors = ButtonDefaults.buttonColors(containerColor = VersionoreColors.SurfaceElevated)
                        ) {
                            Text(if (model.isDownloaded) "Select" else "Download", fontSize = 12.sp)
                        }
                    }
                }
            }
        }
        Spacer(modifier = Modifier.height(80.dp))
    }
}

@Composable
private fun ToggleRow(label: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp)
    ) {
        Text(label, color = VersionoreColors.TextPrimary, fontSize = 14.sp)
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
