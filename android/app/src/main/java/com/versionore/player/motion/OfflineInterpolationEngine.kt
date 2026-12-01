package com.versionore.player.motion

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import android.os.PowerManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import java.io.File

data class DeviceHardwareInferenceCapabilities(
    val hasNnapiSupport: Boolean,
    val hasVulkanOrGpuCompute: Boolean,
    val availableMemoryMb: Long,
    val thermalStatusLabel: String,
    val isThermallyThrottled: Boolean
)

/**
 * Local Offline RIFE-compatible frame interpolation engine.
 * Monitors device GPU/NNAPI support, free RAM, thermal status, and downloaded model files.
 *
 * When native ONNX Runtime / Vulkan RIFE JNI library is not linked or no model is downloaded,
 * this engine strictly reports [InterpolationAvailability.Unavailable] and never fakes output FPS.
 */
class OfflineInterpolationEngine(
    private val context: Context
) : FrameInterpolationEngine {

    override val engineId: String = "offline-rife-local"

    private val _availability = MutableStateFlow<InterpolationAvailability>(
        InterpolationAvailability.Unavailable("Local RIFE runtime / model not initialized")
    )
    override val availability: StateFlow<InterpolationAvailability> = _availability.asStateFlow()

    private val _telemetry = MutableStateFlow(
        InterpolationTelemetry(activeBackendName = "Offline RIFE (Device NPU/GPU)")
    )
    override val telemetry: StateFlow<InterpolationTelemetry> = _telemetry.asStateFlow()

    private var nativeSessionReady = false

    fun probeDeviceInferenceCapabilities(): DeviceHardwareInferenceCapabilities {
        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        val memInfo = ActivityManager.MemoryInfo()
        am?.getMemoryInfo(memInfo)
        val availMb = memInfo.availMem / (1024L * 1024L)

        var thermalLabel = "Nominal"
        var throttled = false
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
            when (pm?.currentThermalStatus) {
                PowerManager.THERMAL_STATUS_NONE,
                PowerManager.THERMAL_STATUS_LIGHT -> thermalLabel = "Nominal"
                PowerManager.THERMAL_STATUS_MODERATE -> thermalLabel = "Warm (Moderate)"
                PowerManager.THERMAL_STATUS_SEVERE,
                PowerManager.THERMAL_STATUS_CRITICAL,
                PowerManager.THERMAL_STATUS_EMERGENCY,
                PowerManager.THERMAL_STATUS_SHUTDOWN -> {
                    thermalLabel = "Throttled (High Temp)"
                    throttled = true
                }
            }
        }

        val hasNnapi = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1
        val hasVulkan = context.packageManager.hasSystemFeature("android.hardware.vulkan.level")

        return DeviceHardwareInferenceCapabilities(
            hasNnapiSupport = hasNnapi,
            hasVulkanOrGpuCompute = hasVulkan,
            availableMemoryMb = availMb,
            thermalStatusLabel = thermalLabel,
            isThermallyThrottled = throttled
        )
    }

    override suspend fun checkAvailability(config: MotionConfig): InterpolationAvailability =
        withContext(Dispatchers.IO) {
            val hw = probeDeviceInferenceCapabilities()
            _telemetry.value = _telemetry.value.copy(
                availableMemoryMb = hw.availableMemoryMb,
                thermalStateLabel = hw.thermalStatusLabel
            )

            if (hw.isThermallyThrottled) {
                val state = InterpolationAvailability.FallbackToOriginal(
                    "Device thermal limit reached (${hw.thermalStatusLabel}). Falling back to original playback."
                )
                _availability.value = state
                return@withContext state
            }

            if (hw.availableMemoryMb < 512L) {
                val state = InterpolationAvailability.FallbackToOriginal(
                    "Insufficient free RAM (${hw.availableMemoryMb} MB) for optical flow buffers."
                )
                _availability.value = state
                return@withContext state
            }

            val modelFile = File(File(context.filesDir, "rife_models"), "${config.selectedOfflineModelId}.onnx")
            if (!modelFile.exists() || modelFile.length() == 0L) {
                val state = InterpolationAvailability.Unavailable(
                    "Model '${config.selectedOfflineModelId}' not downloaded yet. Open Motion AI Model Manager."
                )
                _availability.value = state
                return@withContext state
            }

            if (!isNativeOnnxOrRifeLinked()) {
                val state = InterpolationAvailability.Unavailable(
                    "Model present, but native ONNX Runtime / Vulkan RIFE JNI library is not linked in this build. See INTEGRATION_GUIDE.md."
                )
                _availability.value = state
                return@withContext state
            }

            InterpolationAvailability.Ready.also { _availability.value = it }
        }

    override suspend fun initialize(config: MotionConfig): InterpolationAvailability {
        val status = checkAvailability(config)
        nativeSessionReady = status is InterpolationAvailability.Ready
        return status
    }

    override suspend fun interpolateFrame(request: InterpolationFrameRequest): InterpolationFrameResult {
        if (!nativeSessionReady) {
            return InterpolationFrameResult.Unavailable(
                "Offline RIFE native session unavailable; using original playback."
            )
        }
        // Hook point for JNI / ORT session execution once libversionore_rife.so is compiled
        return InterpolationFrameResult.Unavailable("Native JNI tensor runner not linked.")
    }

    override suspend fun release() {
        nativeSessionReady = false
        _telemetry.value = _telemetry.value.copy(isInterpolating = false)
    }

    private fun isNativeOnnxOrRifeLinked(): Boolean {
        return runCatching {
            Class.forName("ai.onnxruntime.OrtEnvironment")
            true
        }.getOrDefault(false)
    }
}
