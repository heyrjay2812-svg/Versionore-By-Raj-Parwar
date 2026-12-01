package com.versionore.player.playback

import android.app.Activity
import android.content.ComponentName
import android.content.Context
import android.net.Uri
import android.os.Build
import android.view.Display
import androidx.annotation.OptIn
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.TrackSelectionOverride
import androidx.media3.common.Tracks
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.DecoderReuseEvaluation
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.analytics.AnalyticsListener
import androidx.media3.exoplayer.audio.AudioSink
import androidx.media3.exoplayer.audio.DefaultAudioSink
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import com.google.common.util.concurrent.MoreExecutors
import com.versionore.player.audio.VersionoreAudioProcessor
import com.versionore.player.data.preferences.DecoderPreference
import com.versionore.player.data.preferences.UserPreferences
import com.versionore.player.metadata.DetectedMediaInfo
import com.versionore.player.metadata.MediaMetadataDetector
import com.versionore.player.video.VersionoreVideoEffects
import com.versionore.player.video.VideoEnhancerConfig
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlin.math.abs

@OptIn(UnstableApi::class)
class ExoPlayerEngine(
    private val context: Context,
    private val metadataDetector: MediaMetadataDetector,
    val audioProcessor: VersionoreAudioProcessor
) {
    private var exoPlayer: ExoPlayer? = null
    private var mediaController: MediaController? = null
    private var activeVideoUri: Uri? = null
    private var activeDecoderName: String? = null
    private var lastContainerHint: String? = null
    private var lastPreferences: UserPreferences = UserPreferences()
    private var lastEnhancerConfig: VideoEnhancerConfig = VideoEnhancerConfig()

    private val _detectedMediaInfo = MutableStateFlow<DetectedMediaInfo?>(null)
    val detectedMediaInfo: StateFlow<DetectedMediaInfo?> = _detectedMediaInfo.asStateFlow()

    private val _playbackError = MutableStateFlow<String?>(null)
    val playbackError: StateFlow<String?> = _playbackError.asStateFlow()

    private val _isPlaying = MutableStateFlow(false)
    val isPlaying: StateFlow<Boolean> = _isPlaying.asStateFlow()

    fun getOrCreatePlayer(preferences: UserPreferences): ExoPlayer {
        lastPreferences = preferences
        exoPlayer?.let { return it }

        val trackSelector = DefaultTrackSelector(context).apply {
            parameters = buildUponParameters()
                .setPreferredAudioLanguage("en")
                .setTunnelingEnabled(preferences.audioPassthrough)
                .build()
        }

        val renderersFactory = object : DefaultRenderersFactory(context) {
            override fun buildAudioSink(
                context: Context,
                enableFloatOutput: Boolean,
                enableAudioTrackPlaybackParams: Boolean
            ): AudioSink {
                return DefaultAudioSink.Builder(context)
                    .setAudioProcessors(arrayOf(audioProcessor))
                    .setEnableFloatOutput(enableFloatOutput)
                    .setEnableAudioTrackPlaybackParams(enableAudioTrackPlaybackParams)
                    .build()
            }
        }.apply {
            val mode = when (preferences.decoderPreference) {
                DecoderPreference.HARDWARE_PREFERRED -> DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON
                DecoderPreference.SOFTWARE_PREFERRED -> DefaultRenderersFactory.EXTENSION_RENDERER_MODE_PREFER
            }
            setExtensionRendererMode(mode)
            setEnableDecoderFallback(true)
        }

        val player = ExoPlayer.Builder(context, renderersFactory)
            .setTrackSelector(trackSelector)
            .setVideoChangeFrameRateStrategy(
                if (preferences.autoFrameRateMatching) {
                    C.VIDEO_CHANGE_FRAME_RATE_STRATEGY_ONLY_IF_SEAMLESS
                } else {
                    C.VIDEO_CHANGE_FRAME_RATE_STRATEGY_OFF
                }
            )
            .build()

        player.addListener(object : Player.Listener {
            override fun onTracksChanged(tracks: Tracks) {
                refreshMetadata(tracks)
            }

            override fun onIsPlayingChanged(isPlaying: Boolean) {
                _isPlaying.value = isPlaying
            }

            override fun onPlayerError(error: PlaybackException) {
                _playbackError.value = error.localizedMessage ?: "Playback error (${error.errorCodeName})"
            }
        })

        player.addAnalyticsListener(object : AnalyticsListener {
            override fun onVideoDecoderInitialized(
                eventTime: AnalyticsListener.EventTime,
                decoderName: String,
                initializedTimestampMs: Long,
                initializationDurationMs: Long
            ) {
                activeDecoderName = decoderName
                exoPlayer?.currentTracks?.let { refreshMetadata(it) }
            }

            override fun onVideoInputFormatChanged(
                eventTime: AnalyticsListener.EventTime,
                format: androidx.media3.common.Format,
                decoderReuseEvaluation: DecoderReuseEvaluation?
            ) {
                lastContainerHint = format.containerMimeType
                exoPlayer?.currentTracks?.let { refreshMetadata(it) }
            }
        })

        lastEnhancerConfig = preferences.videoEnhancerConfig
        if (preferences.videoEnhancerConfig.enabled) {
            player.setVideoEffects(VersionoreVideoEffects.buildEffects(preferences.videoEnhancerConfig))
        }
        exoPlayer = player
        return player
    }

    fun applyVideoEnhancer(config: VideoEnhancerConfig) {
        if (config == lastEnhancerConfig) return
        lastEnhancerConfig = config
        val player = exoPlayer ?: return
        player.setVideoEffects(VersionoreVideoEffects.buildEffects(config))
    }

    fun attachBackgroundController() {
        val token = SessionToken(context, ComponentName(context, VersionorePlaybackService::class.java))
        val future = MediaController.Builder(context, token).buildAsync()
        future.addListener(
            {
                mediaController = runCatching { future.get() }.getOrNull()
            },
            MoreExecutors.directExecutor()
        )
    }

    fun loadMedia(
        uri: Uri,
        title: String,
        resumePositionMs: Long,
        externalSubtitles: List<MediaItem.SubtitleConfiguration> = emptyList()
    ) {
        val player = getOrCreatePlayer(lastPreferences)
        activeVideoUri = uri
        _playbackError.value = null

        val mediaItem = MediaItem.Builder()
            .setUri(uri)
            .setMediaId(uri.toString())
            .setSubtitleConfigurations(externalSubtitles)
            .build()

        player.setMediaItem(mediaItem, resumePositionMs.coerceAtLeast(0L))
        player.prepare()
        player.playWhenReady = true
    }

    fun attachExternalSubtitle(subtitleUri: Uri, label: String, mimeType: String?) {
        val player = exoPlayer ?: return
        val currentItem = player.currentMediaItem ?: return
        val currentPosition = player.currentPosition
        val resolvedMime = mimeType ?: inferSubtitleMime(subtitleUri)

        val subtitleConfig = MediaItem.SubtitleConfiguration.Builder(subtitleUri)
            .setId("ext:${subtitleUri.hashCode()}")
            .setMimeType(resolvedMime)
            .setLabel(label)
            .setSelectionFlags(C.SELECTION_FLAG_DEFAULT)
            .build()

        val updatedConfigs = currentItem.localConfiguration?.subtitleConfigurations.orEmpty() + subtitleConfig
        val updatedItem = currentItem.buildUpon()
            .setSubtitleConfigurations(updatedConfigs)
            .build()

        player.setMediaItem(updatedItem, currentPosition)
        player.prepare()
        player.playWhenReady = true
    }

    fun selectAudioTrack(trackId: String) {
        val player = exoPlayer ?: return
        for (group in player.currentTracks.groups) {
            if (group.type == C.TRACK_TYPE_AUDIO) {
                for (i in 0 until group.length) {
                    val fmt = group.getTrackFormat(i)
                    val id = fmt.id ?: "audio-$i-${group.hashCode()}"
                    if (id == trackId) {
                        player.trackSelectionParameters = player.trackSelectionParameters
                            .buildUpon()
                            .setOverrideForType(TrackSelectionOverride(group.mediaTrackGroup, i))
                            .build()
                        return
                    }
                }
            }
        }
    }

    fun selectSubtitleTrack(trackId: String?) {
        val player = exoPlayer ?: return
        if (trackId == null) {
            player.trackSelectionParameters = player.trackSelectionParameters
                .buildUpon()
                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true)
                .build()
            return
        }
        player.trackSelectionParameters = player.trackSelectionParameters
            .buildUpon()
            .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, false)
            .build()

        for (group in player.currentTracks.groups) {
            if (group.type == C.TRACK_TYPE_TEXT) {
                for (i in 0 until group.length) {
                    val fmt = group.getTrackFormat(i)
                    val id = fmt.id ?: "sub-$i-${group.hashCode()}"
                    if (id == trackId) {
                        player.trackSelectionParameters = player.trackSelectionParameters
                            .buildUpon()
                            .setOverrideForType(TrackSelectionOverride(group.mediaTrackGroup, i))
                            .build()
                        return
                    }
                }
            }
        }
    }

    fun setPlaybackSpeed(speed: Float) {
        exoPlayer?.setPlaybackSpeed(speed.coerceIn(0.25f, 2.0f))
    }

    fun matchDisplayRefreshRate(activity: Activity, sourceFps: Float) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || sourceFps <= 0f) return
        val display = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            activity.display
        } else {
            @Suppress("DEPRECATION")
            activity.windowManager.defaultDisplay
        } ?: return

        val bestMode = display.supportedModes
            .filter { abs(it.refreshRate - sourceFps) < 0.6f || abs(it.refreshRate - sourceFps * 2f) < 0.6f }
            .minByOrNull { abs(it.refreshRate - sourceFps) }

        if (bestMode != null) {
            val attrs = activity.window.attributes
            attrs.preferredDisplayModeId = bestMode.modeId
            activity.window.attributes = attrs
        }
    }

    private fun refreshMetadata(tracks: Tracks, interpolatedOutputFps: Float? = null) {
        val uri = activeVideoUri ?: return
        _detectedMediaInfo.value = metadataDetector.inspectFromExoPlayerTracks(
            uri = uri,
            tracks = tracks,
            containerMimeOrExt = lastContainerHint,
            activeDecoderName = activeDecoderName,
            interpolatedOutputFps = interpolatedOutputFps
        )
    }

    private fun inferSubtitleMime(uri: Uri): String {
        val name = uri.lastPathSegment.orEmpty().lowercase()
        return when {
            name.endsWith(".srt") -> MimeTypes.APPLICATION_SUBRIP
            name.endsWith(".vtt") -> MimeTypes.TEXT_VTT
            name.endsWith(".ass") || name.endsWith(".ssa") -> MimeTypes.TEXT_SSA
            else -> MimeTypes.APPLICATION_SUBRIP
        }
    }

    fun release() {
        mediaController?.release()
        mediaController = null
        exoPlayer?.release()
        exoPlayer = null
    }
}
