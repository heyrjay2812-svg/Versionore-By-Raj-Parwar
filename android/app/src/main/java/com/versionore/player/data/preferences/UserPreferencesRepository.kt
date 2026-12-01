package com.versionore.player.data.preferences

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.versionore.player.audio.AudioDspConfig
import com.versionore.player.audio.EqPreset
import com.versionore.player.audio.SpeakerCalibration
import com.versionore.player.audio.VirtualChannelLayout
import com.versionore.player.audio.VirtualSpeakerRole
import com.versionore.player.motion.InferenceMode
import com.versionore.player.motion.InterpolationMode
import com.versionore.player.motion.MotionConfig
import com.versionore.player.motion.MotionStrength
import com.versionore.player.motion.OnlineProcessingQuality
import com.versionore.player.video.EnhancerPreset
import com.versionore.player.video.VideoEnhancerConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "versionore_settings")

enum class AspectRatioMode(val label: String) {
    FIT("Fit"),
    FILL("Fill"),
    ZOOM("Zoom"),
    RATIO_16_9("16:9"),
    RATIO_21_9("21:9")
}

enum class DecoderPreference(val label: String) {
    HARDWARE_PREFERRED("Hardware Preferred"),
    SOFTWARE_PREFERRED("Software Preferred")
}

data class UserPreferences(
    val decoderPreference: DecoderPreference = DecoderPreference.HARDWARE_PREFERRED,
    val autoFrameRateMatching: Boolean = true,
    val aspectRatioMode: AspectRatioMode = AspectRatioMode.FIT,
    val audioPassthrough: Boolean = true,
    val showCodecOverlay: Boolean = true,
    val forceTvInterface: Boolean = false,
    val subtitleFontSizeSp: Float = 18f,
    val subtitleBackgroundOpacity: Float = 0.65f,
    val motionConfig: MotionConfig = MotionConfig(),
    val audioDspConfig: AudioDspConfig = AudioDspConfig(),
    val videoEnhancerConfig: VideoEnhancerConfig = VideoEnhancerConfig(),
    val persistedSafTreeUris: Set<String> = emptySet(),
    val cloudEndpointUrl: String = ""
)

class UserPreferencesRepository(private val context: Context) {
    private object Keys {
        val DECODER_PREF = stringPreferencesKey("decoder_pref")
        val AUTO_FPS_MATCH = booleanPreferencesKey("auto_fps_match")
        val ASPECT_RATIO = stringPreferencesKey("aspect_ratio")
        val AUDIO_PASSTHROUGH = booleanPreferencesKey("audio_passthrough")
        val SHOW_CODEC_OVERLAY = booleanPreferencesKey("show_codec_overlay")
        val FORCE_TV_UI = booleanPreferencesKey("force_tv_ui")
        val SUBTITLE_FONT_SP = floatPreferencesKey("subtitle_font_sp")
        val SUBTITLE_BG_OPACITY = floatPreferencesKey("subtitle_bg_opacity")
        val MOTION_MODE = stringPreferencesKey("motion_mode")
        val MOTION_STRENGTH = stringPreferencesKey("motion_strength")
        val INFERENCE_MODE = stringPreferencesKey("inference_mode")
        val FRAME_BLENDING = booleanPreferencesKey("frame_blending")
        val ARTIFACT_REDUCTION = booleanPreferencesKey("artifact_reduction")
        val SCENE_CHANGE_DETECTION = booleanPreferencesKey("scene_change_detection")
        val GPU_ACCELERATION = booleanPreferencesKey("gpu_acceleration")
        val ONLINE_QUALITY = stringPreferencesKey("online_quality")
        val SELECTED_MODEL_ID = stringPreferencesKey("selected_model_id")
        val SAF_TREE_URIS = stringSetPreferencesKey("saf_tree_uris")
        val CLOUD_ENDPOINT_URL = stringPreferencesKey("cloud_endpoint_url")
        val AUDIO_EQ_ENABLED = booleanPreferencesKey("audio_eq_enabled")
        val AUDIO_EQ_PRESET = stringPreferencesKey("audio_eq_preset")
        val AUDIO_EQ_BANDS = stringPreferencesKey("audio_eq_bands")
        val AUDIO_LAYOUT = stringPreferencesKey("audio_layout")
        val AUDIO_3D_ENABLED = booleanPreferencesKey("audio_3d_enabled")
        val AUDIO_3D_DEPTH = floatPreferencesKey("audio_3d_depth")
        val AUDIO_SPATIAL_ENABLED = booleanPreferencesKey("audio_spatial_enabled")
        val AUDIO_SPATIAL_IMMERSION = floatPreferencesKey("audio_spatial_immersion")
        val AUDIO_TRUE_CINEMA = booleanPreferencesKey("audio_true_cinema")
        val AUDIO_SPEAKERS_CSV = stringPreferencesKey("audio_speakers_csv")
        val ENHANCE_ENABLED = booleanPreferencesKey("enhance_enabled")
        val ENHANCE_PRESET = stringPreferencesKey("enhance_preset")
        val ENHANCE_SHARPNESS = floatPreferencesKey("enhance_sharpness")
        val ENHANCE_CONTRAST = floatPreferencesKey("enhance_contrast")
        val ENHANCE_SATURATION = floatPreferencesKey("enhance_saturation")
        val ENHANCE_BRIGHTNESS = floatPreferencesKey("enhance_brightness")
        val ENHANCE_TEMP = floatPreferencesKey("enhance_temp")
        val ENHANCE_DENOISE = floatPreferencesKey("enhance_denoise")
        val ENHANCE_SPLIT = booleanPreferencesKey("enhance_split")
    }

    val preferencesFlow: Flow<UserPreferences> = context.dataStore.data.map { prefs ->
        UserPreferences(
            decoderPreference = prefs[Keys.DECODER_PREF]?.let {
                runCatching { DecoderPreference.valueOf(it) }.getOrNull()
            } ?: DecoderPreference.HARDWARE_PREFERRED,
            autoFrameRateMatching = prefs[Keys.AUTO_FPS_MATCH] ?: true,
            aspectRatioMode = prefs[Keys.ASPECT_RATIO]?.let {
                runCatching { AspectRatioMode.valueOf(it) }.getOrNull()
            } ?: AspectRatioMode.FIT,
            audioPassthrough = prefs[Keys.AUDIO_PASSTHROUGH] ?: true,
            showCodecOverlay = prefs[Keys.SHOW_CODEC_OVERLAY] ?: true,
            forceTvInterface = prefs[Keys.FORCE_TV_UI] ?: false,
            subtitleFontSizeSp = prefs[Keys.SUBTITLE_FONT_SP] ?: 18f,
            subtitleBackgroundOpacity = prefs[Keys.SUBTITLE_BG_OPACITY] ?: 0.65f,
            motionConfig = MotionConfig(
                interpolationMode = prefs[Keys.MOTION_MODE]?.let {
                    runCatching { InterpolationMode.valueOf(it) }.getOrNull()
                } ?: InterpolationMode.ORIGINAL,
                strength = prefs[Keys.MOTION_STRENGTH]?.let {
                    runCatching { MotionStrength.valueOf(it) }.getOrNull()
                } ?: MotionStrength.MEDIUM,
                inferenceMode = prefs[Keys.INFERENCE_MODE]?.let {
                    runCatching { InferenceMode.valueOf(it) }.getOrNull()
                } ?: InferenceMode.AUTO,
                frameBlending = prefs[Keys.FRAME_BLENDING] ?: false,
                artifactReduction = prefs[Keys.ARTIFACT_REDUCTION] ?: true,
                sceneChangeDetection = prefs[Keys.SCENE_CHANGE_DETECTION] ?: true,
                useGpuOrNnapi = prefs[Keys.GPU_ACCELERATION] ?: true,
                onlineQuality = prefs[Keys.ONLINE_QUALITY]?.let {
                    runCatching { OnlineProcessingQuality.valueOf(it) }.getOrNull()
                } ?: OnlineProcessingQuality.BALANCED,
                selectedOfflineModelId = prefs[Keys.SELECTED_MODEL_ID] ?: "rife-v4.6-lite"
            ),
            audioDspConfig = decodeAudioDsp(prefs),
            videoEnhancerConfig = decodeVideoEnhancer(prefs),
            persistedSafTreeUris = prefs[Keys.SAF_TREE_URIS] ?: emptySet(),
            cloudEndpointUrl = prefs[Keys.CLOUD_ENDPOINT_URL] ?: ""
        )
    }

    private fun decodeAudioDsp(prefs: Preferences): AudioDspConfig {
        val preset = prefs[Keys.AUDIO_EQ_PRESET]?.let {
            runCatching { EqPreset.valueOf(it) }.getOrNull()
        } ?: EqPreset.TRUE_CINEMATIC
        val bands = prefs[Keys.AUDIO_EQ_BANDS]
            ?.split(",")
            ?.mapNotNull { it.toFloatOrNull() }
            ?.takeIf { it.size == 10 }
            ?: preset.bandsDb
        val layout = prefs[Keys.AUDIO_LAYOUT]?.let {
            runCatching { VirtualChannelLayout.valueOf(it) }.getOrNull()
        } ?: VirtualChannelLayout.VIRTUAL_7_1
        val speakerMap = VirtualSpeakerRole.entries.associateWith { SpeakerCalibration(it) }.toMutableMap()
        prefs[Keys.AUDIO_SPEAKERS_CSV]?.split(";")?.forEach { entry ->
            val parts = entry.split(":")
            if (parts.size == 4) {
                val role = runCatching { VirtualSpeakerRole.valueOf(parts[0]) }.getOrNull()
                val gain = parts[1].toFloatOrNull()
                val delay = parts[2].toFloatOrNull()
                val enabled = parts[3].toBooleanStrictOrNull()
                if (role != null && gain != null && delay != null && enabled != null) {
                    speakerMap[role] = SpeakerCalibration(role, gain, delay, enabled)
                }
            }
        }
        return AudioDspConfig(
            equalizerEnabled = prefs[Keys.AUDIO_EQ_ENABLED] ?: true,
            preset = preset,
            bandGainsDb = bands,
            channelLayout = layout,
            threeDSurroundEnabled = prefs[Keys.AUDIO_3D_ENABLED] ?: true,
            threeDDepth = prefs[Keys.AUDIO_3D_DEPTH] ?: 0.65f,
            spatialSurroundEnabled = prefs[Keys.AUDIO_SPATIAL_ENABLED] ?: true,
            spatialImmersion = prefs[Keys.AUDIO_SPATIAL_IMMERSION] ?: 0.70f,
            trueCinematicSound = prefs[Keys.AUDIO_TRUE_CINEMA] ?: true,
            speakerCalibrations = speakerMap
        )
    }

    suspend fun updatePlaybackSettings(
        decoderPreference: DecoderPreference? = null,
        autoFrameRateMatching: Boolean? = null,
        aspectRatioMode: AspectRatioMode? = null,
        audioPassthrough: Boolean? = null
    ) {
        context.dataStore.edit { prefs ->
            decoderPreference?.let { prefs[Keys.DECODER_PREF] = it.name }
            autoFrameRateMatching?.let { prefs[Keys.AUTO_FPS_MATCH] = it }
            aspectRatioMode?.let { prefs[Keys.ASPECT_RATIO] = it.name }
            audioPassthrough?.let { prefs[Keys.AUDIO_PASSTHROUGH] = it }
        }
    }

    suspend fun updateAppearanceSettings(
        showCodecOverlay: Boolean? = null,
        forceTvInterface: Boolean? = null,
        subtitleFontSizeSp: Float? = null,
        subtitleBackgroundOpacity: Float? = null
    ) {
        context.dataStore.edit { prefs ->
            showCodecOverlay?.let { prefs[Keys.SHOW_CODEC_OVERLAY] = it }
            forceTvInterface?.let { prefs[Keys.FORCE_TV_UI] = it }
            subtitleFontSizeSp?.let { prefs[Keys.SUBTITLE_FONT_SP] = it }
            subtitleBackgroundOpacity?.let { prefs[Keys.SUBTITLE_BG_OPACITY] = it }
        }
    }

    suspend fun updateMotionConfig(transform: (MotionConfig) -> MotionConfig) {
        context.dataStore.edit { prefs ->
            val current = MotionConfig(
                interpolationMode = prefs[Keys.MOTION_MODE]?.let {
                    runCatching { InterpolationMode.valueOf(it) }.getOrNull()
                } ?: InterpolationMode.ORIGINAL,
                strength = prefs[Keys.MOTION_STRENGTH]?.let {
                    runCatching { MotionStrength.valueOf(it) }.getOrNull()
                } ?: MotionStrength.MEDIUM,
                inferenceMode = prefs[Keys.INFERENCE_MODE]?.let {
                    runCatching { InferenceMode.valueOf(it) }.getOrNull()
                } ?: InferenceMode.AUTO,
                frameBlending = prefs[Keys.FRAME_BLENDING] ?: false,
                artifactReduction = prefs[Keys.ARTIFACT_REDUCTION] ?: true,
                sceneChangeDetection = prefs[Keys.SCENE_CHANGE_DETECTION] ?: true,
                useGpuOrNnapi = prefs[Keys.GPU_ACCELERATION] ?: true,
                onlineQuality = prefs[Keys.ONLINE_QUALITY]?.let {
                    runCatching { OnlineProcessingQuality.valueOf(it) }.getOrNull()
                } ?: OnlineProcessingQuality.BALANCED,
                selectedOfflineModelId = prefs[Keys.SELECTED_MODEL_ID] ?: "rife-v4.6-lite"
            )
            val updated = transform(current)
            prefs[Keys.MOTION_MODE] = updated.interpolationMode.name
            prefs[Keys.MOTION_STRENGTH] = updated.strength.name
            prefs[Keys.INFERENCE_MODE] = updated.inferenceMode.name
            prefs[Keys.FRAME_BLENDING] = updated.frameBlending
            prefs[Keys.ARTIFACT_REDUCTION] = updated.artifactReduction
            prefs[Keys.SCENE_CHANGE_DETECTION] = updated.sceneChangeDetection
            prefs[Keys.GPU_ACCELERATION] = updated.useGpuOrNnapi
            prefs[Keys.ONLINE_QUALITY] = updated.onlineQuality.name
            prefs[Keys.SELECTED_MODEL_ID] = updated.selectedOfflineModelId
        }
    }

    suspend fun addSafTreeUri(uriString: String) {
        context.dataStore.edit { prefs ->
            val current = prefs[Keys.SAF_TREE_URIS] ?: emptySet()
            prefs[Keys.SAF_TREE_URIS] = current + uriString
        }
    }

    suspend fun setCloudEndpointUrl(url: String) {
        context.dataStore.edit { prefs ->
            prefs[Keys.CLOUD_ENDPOINT_URL] = url.trim()
        }
    }

    suspend fun updateAudioDspConfig(transform: (AudioDspConfig) -> AudioDspConfig) {
        context.dataStore.edit { prefs ->
            val updated = transform(decodeAudioDsp(prefs))
            prefs[Keys.AUDIO_EQ_ENABLED] = updated.equalizerEnabled
            prefs[Keys.AUDIO_EQ_PRESET] = updated.preset.name
            prefs[Keys.AUDIO_EQ_BANDS] = updated.bandGainsDb.joinToString(",")
            prefs[Keys.AUDIO_LAYOUT] = updated.channelLayout.name
            prefs[Keys.AUDIO_3D_ENABLED] = updated.threeDSurroundEnabled
            prefs[Keys.AUDIO_3D_DEPTH] = updated.threeDDepth
            prefs[Keys.AUDIO_SPATIAL_ENABLED] = updated.spatialSurroundEnabled
            prefs[Keys.AUDIO_SPATIAL_IMMERSION] = updated.spatialImmersion
            prefs[Keys.AUDIO_TRUE_CINEMA] = updated.trueCinematicSound
            prefs[Keys.AUDIO_SPEAKERS_CSV] = updated.speakerCalibrations.values.joinToString(";") {
                "${it.role.name}:${it.gainDb}:${it.delayMs}:${it.enabled}"
            }
        }
    }

    private fun decodeVideoEnhancer(prefs: Preferences): VideoEnhancerConfig {
        val preset = prefs[Keys.ENHANCE_PRESET]?.let {
            runCatching { EnhancerPreset.valueOf(it) }.getOrNull()
        } ?: EnhancerPreset.CINEMA_VIVID
        return VideoEnhancerConfig(
            enabled = prefs[Keys.ENHANCE_ENABLED] ?: false,
            preset = preset,
            sharpness = prefs[Keys.ENHANCE_SHARPNESS] ?: preset.sharpness,
            contrast = prefs[Keys.ENHANCE_CONTRAST] ?: preset.contrast,
            saturation = prefs[Keys.ENHANCE_SATURATION] ?: preset.saturation,
            brightness = prefs[Keys.ENHANCE_BRIGHTNESS] ?: preset.brightness,
            temperature = prefs[Keys.ENHANCE_TEMP] ?: preset.temperature,
            denoise = prefs[Keys.ENHANCE_DENOISE] ?: preset.denoise,
            splitCompareEnabled = prefs[Keys.ENHANCE_SPLIT] ?: false
        )
    }

    suspend fun updateVideoEnhancerConfig(transform: (VideoEnhancerConfig) -> VideoEnhancerConfig) {
        context.dataStore.edit { prefs ->
            val updated = transform(decodeVideoEnhancer(prefs))
            prefs[Keys.ENHANCE_ENABLED] = updated.enabled
            prefs[Keys.ENHANCE_PRESET] = updated.preset.name
            prefs[Keys.ENHANCE_SHARPNESS] = updated.sharpness
            prefs[Keys.ENHANCE_CONTRAST] = updated.contrast
            prefs[Keys.ENHANCE_SATURATION] = updated.saturation
            prefs[Keys.ENHANCE_BRIGHTNESS] = updated.brightness
            prefs[Keys.ENHANCE_TEMP] = updated.temperature
            prefs[Keys.ENHANCE_DENOISE] = updated.denoise
            prefs[Keys.ENHANCE_SPLIT] = updated.splitCompareEnabled
        }
    }
}
