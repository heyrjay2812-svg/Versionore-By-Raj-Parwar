package com.versionore.player.motion

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.ByteArrayOutputStream
import java.util.concurrent.TimeUnit

/**
 * Remote Cloud GPU frame interpolation engine.
 * Communicates with a secure remote GPU inference backend configured at runtime.
 * Never embeds API keys or static secrets inside the APK.
 */
class OnlineInterpolationEngine(
    private val context: Context,
    private val endpointProvider: () -> String,
    private val sessionTokenProvider: suspend () -> String?
) : FrameInterpolationEngine {

    override val engineId: String = "online-cloud-gpu"

    private val client = OkHttpClient.Builder()
        .connectTimeout(8, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .writeTimeout(25, TimeUnit.SECONDS)
        .build()

    private val _availability = MutableStateFlow<InterpolationAvailability>(
        InterpolationAvailability.Unavailable("Cloud GPU endpoint not configured")
    )
    override val availability: StateFlow<InterpolationAvailability> = _availability.asStateFlow()

    private val _telemetry = MutableStateFlow(
        InterpolationTelemetry(activeBackendName = "Online Cloud GPU")
    )
    override val telemetry: StateFlow<InterpolationTelemetry> = _telemetry.asStateFlow()

    override suspend fun checkAvailability(config: MotionConfig): InterpolationAvailability =
        withContext(Dispatchers.IO) {
            val endpoint = endpointProvider().trim()
            if (endpoint.isEmpty() || !endpoint.startsWith("https://")) {
                val state = InterpolationAvailability.Unavailable(
                    "Secure HTTPS Cloud GPU inference endpoint is not configured."
                )
                _availability.value = state
                return@withContext state
            }

            val bandwidthMbps = measureDownstreamBandwidthMbps()
            _telemetry.value = _telemetry.value.copy(networkSpeedMbps = bandwidthMbps)

            if (bandwidthMbps == null || bandwidthMbps < 5f) {
                val state = InterpolationAvailability.FallbackToOriginal(
                    "Network connection unavailable or insufficient bandwidth for cloud frame streaming."
                )
                _availability.value = state
                return@withContext state
            }

            runCatching {
                val requestBuilder = Request.Builder()
                    .url("${endpoint.trimEnd('/')}/health")
                    .get()
                sessionTokenProvider()?.let { token ->
                    requestBuilder.header("Authorization", "Bearer $token")
                }
                client.newCall(requestBuilder.build()).execute().use { response ->
                    if (response.isSuccessful) {
                        InterpolationAvailability.Ready
                    } else {
                        InterpolationAvailability.Unavailable("Cloud GPU service returned HTTP ${response.code}")
                    }
                }
            }.getOrElse { err ->
                InterpolationAvailability.Unavailable("Cloud GPU unreachable: ${err.localizedMessage}")
            }.also { _availability.value = it }
        }

    override suspend fun initialize(config: MotionConfig): InterpolationAvailability {
        return checkAvailability(config)
    }

    override suspend fun interpolateFrame(request: InterpolationFrameRequest): InterpolationFrameResult =
        withContext(Dispatchers.IO) {
            val endpoint = endpointProvider().trim()
            if (_availability.value !is InterpolationAvailability.Ready || endpoint.isEmpty()) {
                return@withContext InterpolationFrameResult.Unavailable(
                    "Online Cloud GPU engine is not ready."
                )
            }

            val startNs = System.nanoTime()
            val bytesA = encodeBitmapJpeg(request.frameA)
            val bytesB = encodeBitmapJpeg(request.frameB)

            val multipart = MultipartBody.Builder()
                .setType(MultipartBody.FORM)
                .addFormDataPart("frame_a", "a.jpg", bytesA.toRequestBody("image/jpeg".toMediaType()))
                .addFormDataPart("frame_b", "b.jpg", bytesB.toRequestBody("image/jpeg".toMediaType()))
                .addFormDataPart("timestep", request.timestep.toString())
                .addFormDataPart("strength", request.strength.name)
                .addFormDataPart("scene_cut", request.sceneChangeDetection.toString())
                .build()

            val reqBuilder = Request.Builder()
                .url("${endpoint.trimEnd('/')}/v1/rife/interpolate")
                .post(multipart)
            sessionTokenProvider()?.let { token ->
                reqBuilder.header("Authorization", "Bearer $token")
            }

            runCatching {
                client.newCall(reqBuilder.build()).execute().use { response ->
                    if (response.code == 204) {
                        return@withContext InterpolationFrameResult.SceneCutDetected("Remote scene cut boundary")
                    }
                    if (!response.isSuccessful) {
                        return@withContext InterpolationFrameResult.Unavailable("Cloud error HTTP ${response.code}")
                    }
                    val bodyBytes = response.body?.bytes()
                        ?: return@withContext InterpolationFrameResult.Unavailable("Empty cloud frame response")
                    val bmp = BitmapFactory.decodeByteArray(bodyBytes, 0, bodyBytes.size)
                        ?: return@withContext InterpolationFrameResult.Unavailable("Invalid decoded frame bitmap")
                    val elapsedMs = (System.nanoTime() - startNs) / 1_000_000f
                    _telemetry.value = _telemetry.value.copy(
                        avgFrameInferenceMs = elapsedMs,
                        isInterpolating = true
                    )
                    InterpolationFrameResult.Success(bmp, elapsedMs)
                }
            }.getOrElse { err ->
                InterpolationFrameResult.Unavailable(err.localizedMessage ?: "Cloud GPU inference failed")
            }
        }

    override suspend fun release() {
        _telemetry.value = _telemetry.value.copy(isInterpolating = false)
    }

    private fun encodeBitmapJpeg(bitmap: Bitmap): ByteArray {
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.JPEG, 92, out)
        return out.toByteArray()
    }

    private fun measureDownstreamBandwidthMbps(): Float? {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return null
        val network = cm.activeNetwork ?: return null
        val caps = cm.getNetworkCapabilities(network) ?: return null
        if (!caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)) return null
        val kbps = caps.linkDownstreamBandwidthKbps
        return if (kbps > 0) kbps / 1000f else null
    }
}
