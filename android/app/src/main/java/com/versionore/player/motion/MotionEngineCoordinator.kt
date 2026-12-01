package com.versionore.player.motion

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Coordinates switching between [OnlineInterpolationEngine], [OfflineInterpolationEngine],
 * and original-FPS bypass playback without ever faking interpolation.
 */
class MotionEngineCoordinator(
    val onlineEngine: OnlineInterpolationEngine,
    val offlineEngine: OfflineInterpolationEngine
) {
    private val _activeEngine = MutableStateFlow<FrameInterpolationEngine?>(null)
    val activeEngine: StateFlow<FrameInterpolationEngine?> = _activeEngine.asStateFlow()

    private val _status = MutableStateFlow<InterpolationAvailability>(
        InterpolationAvailability.Unavailable("Original FPS mode active")
    )
    val status: StateFlow<InterpolationAvailability> = _status.asStateFlow()

    suspend fun evaluateAndSelect(config: MotionConfig): InterpolationAvailability {
        if (config.interpolationMode == InterpolationMode.ORIGINAL) {
            _activeEngine.value = null
            val state = InterpolationAvailability.Unavailable("Original FPS selected (MEMC bypassed)")
            _status.value = state
            return state
        }

        return when (config.inferenceMode) {
            InferenceMode.ONLINE -> {
                val res = onlineEngine.initialize(config)
                _activeEngine.value = if (res is InterpolationAvailability.Ready) onlineEngine else null
                _status.value = res
                res
            }
            InferenceMode.OFFLINE -> {
                val res = offlineEngine.initialize(config)
                _activeEngine.value = if (res is InterpolationAvailability.Ready) offlineEngine else null
                _status.value = res
                res
            }
            InferenceMode.AUTO -> {
                val offlineRes = offlineEngine.initialize(config)
                if (offlineRes is InterpolationAvailability.Ready) {
                    _activeEngine.value = offlineEngine
                    _status.value = offlineRes
                    offlineRes
                } else {
                    val onlineRes = onlineEngine.initialize(config)
                    if (onlineRes is InterpolationAvailability.Ready) {
                        _activeEngine.value = onlineEngine
                        _status.value = onlineRes
                        onlineRes
                    } else {
                        _activeEngine.value = null
                        val combined = InterpolationAvailability.FallbackToOriginal(
                            "Offline & Online interpolation engines unavailable. Using original playback."
                        )
                        _status.value = combined
                        combined
                    }
                }
            }
        }
    }
}
