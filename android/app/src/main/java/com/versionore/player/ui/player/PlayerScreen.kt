package com.versionore.player.ui.player

import android.app.Activity
import android.media.AudioManager
import android.content.Context
import android.net.Uri
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.annotation.OptIn
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AspectRatio
import androidx.compose.material.icons.rounded.Audiotrack
import androidx.compose.material.icons.rounded.AutoFixHigh
import androidx.compose.material.icons.rounded.FastForward
import androidx.compose.material.icons.rounded.FastRewind
import androidx.compose.material.icons.rounded.GraphicEq
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PictureInPictureAlt
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material.icons.rounded.Subtitles
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.util.UnstableApi
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import com.versionore.player.audio.AudioDspConfig
import com.versionore.player.data.preferences.AspectRatioMode
import com.versionore.player.data.preferences.UserPreferences
import com.versionore.player.motion.InterpolationAvailability
import com.versionore.player.motion.MotionEngineCoordinator
import com.versionore.player.playback.ExoPlayerEngine
import com.versionore.player.ui.audio.AudioEqualizerScreen
import com.versionore.player.ui.components.DetailedMediaInfoSheet
import com.versionore.player.ui.components.RightTopCodecOverlay
import com.versionore.player.ui.theme.VersionoreColors
import com.versionore.player.ui.video.VideoEnhancerScreen
import com.versionore.player.video.VideoEnhancerConfig
import kotlinx.coroutines.delay
import java.util.Locale

@OptIn(UnstableApi::class, ExperimentalMaterial3Api::class)
@Composable
fun PlayerScreen(
    videoUri: Uri,
    videoTitle: String,
    resumePositionMs: Long,
    preferences: UserPreferences,
    playerEngine: ExoPlayerEngine,
    motionCoordinator: MotionEngineCoordinator,
    onSaveProgress: (positionMs: Long, durationMs: Long, speed: Float) -> Unit,
    onUpdateAudioDsp: ((AudioDspConfig) -> AudioDspConfig) -> Unit,
    onUpdateVideoEnhancer: ((VideoEnhancerConfig) -> VideoEnhancerConfig) -> Unit,
    onPickExternalSubtitle: () -> Unit,
    onEnterPip: () -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val activity = context as? Activity
    val audioManager = remember { context.getSystemService(Context.AUDIO_SERVICE) as AudioManager }
    val player = remember { playerEngine.getOrCreatePlayer(preferences) }

    val mediaInfo by playerEngine.detectedMediaInfo.collectAsState()
    val playbackError by playerEngine.playbackError.collectAsState()
    val isPlaying by playerEngine.isPlaying.collectAsState()
    val motionStatus by motionCoordinator.status.collectAsState()

    var controlsVisible by remember { mutableStateOf(true) }
    var codecOverlayVisible by remember { mutableStateOf(true) }
    var showMediaDetailsSheet by remember { mutableStateOf(false) }
    var showTracksSheet by remember { mutableStateOf(false) }
    var showAudioEqSheet by remember { mutableStateOf(false) }
    var showVideoEnhancerSheet by remember { mutableStateOf(false) }
    var showSpeedMenu by remember { mutableStateOf(false) }
    var aspectMode by remember(preferences.aspectRatioMode) { mutableStateOf(preferences.aspectRatioMode) }
    var playbackSpeed by remember { mutableFloatStateOf(1.0f) }

    var currentPosMs by remember { mutableLongStateOf(resumePositionMs) }
    var durationMs by remember { mutableLongStateOf(0L) }
    var gestureHudText by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(videoUri) {
        playerEngine.loadMedia(videoUri, videoTitle, resumePositionMs)
        codecOverlayVisible = true
    }

    LaunchedEffect(mediaInfo?.sourceFps, preferences.autoFrameRateMatching) {
        val fps = mediaInfo?.sourceFps ?: 0f
        if (preferences.autoFrameRateMatching && fps > 0f && activity != null) {
            playerEngine.matchDisplayRefreshRate(activity, fps)
        }
    }

    LaunchedEffect(player) {
        while (true) {
            currentPosMs = player.currentPosition.coerceAtLeast(0L)
            durationMs = player.duration.coerceAtLeast(0L)
            if (durationMs > 0L) {
                onSaveProgress(currentPosMs, durationMs, playbackSpeed)
            }
            delay(1000L)
        }
    }

    LaunchedEffect(controlsVisible) {
        if (controlsVisible) {
            delay(4500L)
            controlsVisible = false
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            onSaveProgress(player.currentPosition.coerceAtLeast(0L), player.duration.coerceAtLeast(0L), playbackSpeed)
            player.pause()
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
            .pointerInput(Unit) {
                detectTapGestures(
                    onTap = {
                        controlsVisible = !controlsVisible
                        if (controlsVisible) codecOverlayVisible = true
                    },
                    onDoubleTap = { offset ->
                        if (offset.x < size.width / 2f) {
                            player.seekTo((player.currentPosition - 10_000L).coerceAtLeast(0L))
                            gestureHudText = "-10s"
                        } else {
                            player.seekTo((player.currentPosition + 10_000L))
                            gestureHudText = "+10s"
                        }
                    }
                )
            }
            .pointerInput(Unit) {
                detectVerticalDragGestures(
                    onDragEnd = { gestureHudText = null },
                    onVerticalDrag = { change, dragAmount ->
                        change.consume()
                        val isLeftSide = change.position.x < size.width / 2f
                        if (isLeftSide && activity != null) {
                            val lp = activity.window.attributes
                            val current = if (lp.screenBrightness < 0f) 0.5f else lp.screenBrightness
                            val updated = (current - dragAmount / 600f).coerceIn(0.05f, 1.0f)
                            lp.screenBrightness = updated
                            activity.window.attributes = lp
                            gestureHudText = "Brightness ${(updated * 100).toInt()}%"
                        } else {
                            val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
                            val currVol = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)
                            val delta = if (dragAmount < 0) 1 else -1
                            val nextVol = (currVol + delta).coerceIn(0, maxVol)
                            audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, nextVol, 0)
                            val pct = if (maxVol > 0) (nextVol * 100 / maxVol) else 0
                            gestureHudText = "Volume $pct%"
                        }
                    }
                )
            }
            .pointerInput(Unit) {
                detectHorizontalDragGestures(
                    onDragEnd = { gestureHudText = null },
                    onHorizontalDrag = { change, dragAmount ->
                        change.consume()
                        val seekDeltaMs = (dragAmount * 120f).toLong()
                        val target = (player.currentPosition + seekDeltaMs).coerceAtLeast(0L)
                        player.seekTo(target)
                        gestureHudText = "Seek ${formatMs(target)}"
                    }
                )
            }
    ) {
        AndroidView(
            factory = { ctx ->
                PlayerView(ctx).apply {
                    this.player = player
                    useController = false
                    layoutParams = FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                }
            },
            update = { view ->
                view.resizeMode = when (aspectMode) {
                    AspectRatioMode.FIT -> AspectRatioFrameLayout.RESIZE_MODE_FIT
                    AspectRatioMode.FILL -> AspectRatioFrameLayout.RESIZE_MODE_FILL
                    AspectRatioMode.ZOOM -> AspectRatioFrameLayout.RESIZE_MODE_ZOOM
                    AspectRatioMode.RATIO_16_9,
                    AspectRatioMode.RATIO_21_9 -> AspectRatioFrameLayout.RESIZE_MODE_FIXED_WIDTH
                }
            },
            modifier = Modifier.fillMaxSize()
        )

        if (preferences.videoEnhancerConfig.enabled && preferences.videoEnhancerConfig.splitCompareEnabled) {
            Box(
                modifier = Modifier
                    .align(Alignment.Center)
                    .width(2.dp)
                    .fillMaxSize()
                    .background(VersionoreColors.ElectricBlue)
            )
        }

        // Right-Top Corner Codec Information Overlay (5s auto-hide, tap for full telemetry)
        RightTopCodecOverlay(
            mediaInfo = mediaInfo,
            visible = codecOverlayVisible,
            enabledInSettings = preferences.showCodecOverlay,
            onAutoHide = { codecOverlayVisible = false },
            onOpenDetails = { showMediaDetailsSheet = true },
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(top = 16.dp, end = 16.dp)
        )

        // Gesture Feedback HUD
        gestureHudText?.let { hud ->
            Surface(
                color = Color(0xCC0B0B14),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.align(Alignment.Center)
            ) {
                Text(
                    text = hud,
                    color = VersionoreColors.ElectricBlue,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 15.sp,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp)
                )
            }
        }

        // Playback Error Banner
        playbackError?.let { err ->
            Surface(
                color = Color(0xDD2A0A10),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 110.dp, start = 20.dp, end = 20.dp)
            ) {
                Text(
                    text = err,
                    color = Color.White,
                    fontSize = 13.sp,
                    modifier = Modifier.padding(12.dp)
                )
            }
        }

        // Player Controls Overlay
        if (controlsVisible) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            listOf(Color(0xAA000000), Color.Transparent, Color(0xCC000000))
                        )
                    )
            ) {
                // Top Bar
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .align(Alignment.TopStart)
                        .padding(16.dp)
                ) {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back", tint = Color.White)
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = videoTitle,
                            color = Color.White,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 16.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        val memcNote = when (val st = motionStatus) {
                            is InterpolationAvailability.Ready -> "MEMC Active"
                            is InterpolationAvailability.Unavailable -> "Original FPS · ${st.reason}"
                            is InterpolationAvailability.FallbackToOriginal -> "Original FPS · ${st.reason}"
                        }
                        Text(
                            text = memcNote,
                            color = VersionoreColors.TextMuted,
                            fontSize = 11.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    IconButton(onClick = { showMediaDetailsSheet = true }) {
                        Icon(Icons.Rounded.Info, contentDescription = "Media Info", tint = VersionoreColors.ElectricBlue)
                    }
                    IconButton(onClick = onEnterPip) {
                        Icon(Icons.Rounded.PictureInPictureAlt, contentDescription = "PiP", tint = Color.White)
                    }
                }

                // Center Transport Controls
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(28.dp),
                    modifier = Modifier.align(Alignment.Center)
                ) {
                    IconButton(onClick = {
                        player.seekTo((player.currentPosition - 10_000L).coerceAtLeast(0L))
                    }) {
                        Icon(Icons.Rounded.FastRewind, contentDescription = "Rewind 10s", tint = Color.White, modifier = Modifier.size(36.dp))
                    }
                    IconButton(
                        onClick = { if (player.isPlaying) player.pause() else player.play() },
                        modifier = Modifier.size(64.dp)
                    ) {
                        Icon(
                            imageVector = if (isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                            contentDescription = if (isPlaying) "Pause" else "Play",
                            tint = Color.White,
                            modifier = Modifier.size(48.dp)
                        )
                    }
                    IconButton(onClick = {
                        player.seekTo(player.currentPosition + 10_000L)
                    }) {
                        Icon(Icons.Rounded.FastForward, contentDescription = "Forward 10s", tint = Color.White, modifier = Modifier.size(36.dp))
                    }
                }

                // Bottom Scrub & Action Bar
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .align(Alignment.BottomCenter)
                        .padding(horizontal = 16.dp, vertical = 14.dp)
                ) {
                    val safeDuration = durationMs.coerceAtLeast(1L)
                    Slider(
                        value = (currentPosMs.toFloat() / safeDuration.toFloat()).coerceIn(0f, 1f),
                        onValueChange = { ratio ->
                            val target = (ratio * safeDuration).toLong()
                            currentPosMs = target
                            player.seekTo(target)
                        },
                        colors = SliderDefaults.colors(
                            thumbColor = VersionoreColors.ElectricBlue,
                            activeTrackColor = VersionoreColors.VioletAccent,
                            inactiveTrackColor = Color(0x44FFFFFF)
                        )
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = "${formatMs(currentPosMs)} / ${formatMs(durationMs)}",
                            color = Color.White,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 12.sp
                        )
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box {
                                TextButton(onClick = { showSpeedMenu = true }) {
                                    Icon(Icons.Rounded.Speed, contentDescription = null, tint = VersionoreColors.ElectricBlue, modifier = Modifier.size(16.dp))
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text("${playbackSpeed}x", color = Color.White, fontFamily = FontFamily.Monospace, fontSize = 12.sp)
                                }
                                DropdownMenu(
                                    expanded = showSpeedMenu,
                                    onDismissRequest = { showSpeedMenu = false },
                                    containerColor = VersionoreColors.SurfaceElevated
                                ) {
                                    listOf(0.25f, 0.5f, 0.75f, 1.0f, 1.25f, 1.5f, 1.75f, 2.0f).forEach { spd ->
                                        DropdownMenuItem(
                                            text = { Text("${spd}x", color = Color.White) },
                                            onClick = {
                                                playbackSpeed = spd
                                                playerEngine.setPlaybackSpeed(spd)
                                                showSpeedMenu = false
                                            }
                                        )
                                    }
                                }
                            }
                            IconButton(onClick = { showVideoEnhancerSheet = true }) {
                                Icon(
                                    Icons.Rounded.AutoFixHigh,
                                    contentDescription = "Video Enhancer",
                                    tint = if (preferences.videoEnhancerConfig.enabled) VersionoreColors.VioletAccent else Color.White
                                )
                            }
                            IconButton(onClick = { showAudioEqSheet = true }) {
                                Icon(Icons.Rounded.GraphicEq, contentDescription = "Equalizer & Virtual Surround", tint = VersionoreColors.ElectricBlue)
                            }
                            IconButton(onClick = { showTracksSheet = true }) {
                                Icon(Icons.Rounded.Audiotrack, contentDescription = "Audio & Subtitles", tint = Color.White)
                            }
                            IconButton(onClick = onPickExternalSubtitle) {
                                Icon(Icons.Rounded.Subtitles, contentDescription = "Load Subtitle", tint = VersionoreColors.VioletAccent)
                            }
                            IconButton(onClick = {
                                val nextIdx = (AspectRatioMode.entries.indexOf(aspectMode) + 1) % AspectRatioMode.entries.size
                                aspectMode = AspectRatioMode.entries[nextIdx]
                            }) {
                                Icon(Icons.Rounded.AspectRatio, contentDescription = "Aspect Ratio", tint = Color.White)
                            }
                        }
                    }
                }
            }
        }

        // Down-Right Side: Fake Dolby Atmos Logo in transparent form, very small
        Surface(
            shape = RoundedCornerShape(6.dp),
            color = Color(0x66000000),
            border = BorderStroke(1.dp, Color(0x33FFFFFF)),
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(end = 18.dp, bottom = 18.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp)
            ) {
                // Mirrored D D symbol
                Text(
                    text = "DD",
                    color = Color(0x99FFFFFF),
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Black,
                    letterSpacing = (-1).sp
                )
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                    text = "DOLBY ATMOS",
                    color = Color(0x99FFFFFF),
                    fontSize = 9.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.2.sp
                )
            }
        }
    }

    if (showMediaDetailsSheet && mediaInfo != null) {
        DetailedMediaInfoSheet(
            mediaInfo = mediaInfo!!,
            onDismiss = { showMediaDetailsSheet = false }
        )
    }

    if (showTracksSheet) {
        TrackSelectionSheet(
            mediaInfo = mediaInfo,
            onSelectAudio = { playerEngine.selectAudioTrack(it) },
            onSelectSubtitle = { playerEngine.selectSubtitleTrack(it) },
            onLoadExternalSubtitle = {
                showTracksSheet = false
                onPickExternalSubtitle()
            },
            onDismiss = { showTracksSheet = false }
        )
    }

    if (showAudioEqSheet) {
        ModalBottomSheet(
            onDismissRequest = { showAudioEqSheet = false },
            containerColor = VersionoreColors.SurfaceObsidian,
            contentColor = VersionoreColors.TextPrimary
        ) {
            AudioEqualizerScreen(
                config = preferences.audioDspConfig,
                isPlatformSpatializerActive = playerEngine.audioProcessor.isPlatformSpatializerAvailable(),
                onUpdateConfig = onUpdateAudioDsp
            )
        }
    }

    if (showVideoEnhancerSheet) {
        ModalBottomSheet(
            onDismissRequest = { showVideoEnhancerSheet = false },
            containerColor = VersionoreColors.SurfaceObsidian,
            contentColor = VersionoreColors.TextPrimary
        ) {
            VideoEnhancerScreen(
                config = preferences.videoEnhancerConfig,
                onUpdateConfig = onUpdateVideoEnhancer
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TrackSelectionSheet(
    mediaInfo: com.versionore.player.metadata.DetectedMediaInfo?,
    onSelectAudio: (String) -> Unit,
    onSelectSubtitle: (String?) -> Unit,
    onLoadExternalSubtitle: () -> Unit,
    onDismiss: () -> Unit
) {
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = VersionoreColors.SurfaceObsidian,
        contentColor = VersionoreColors.TextPrimary
    ) {
        Column(modifier = Modifier.padding(20.dp)) {
            Text("Audio Tracks", fontWeight = FontWeight.Bold, fontSize = 16.sp)
            Spacer(modifier = Modifier.height(8.dp))
            if (mediaInfo?.audioTracks.isNullOrEmpty()) {
                Text("No audio tracks detected", color = VersionoreColors.TextMuted, fontSize = 13.sp)
            } else {
                mediaInfo?.audioTracks?.forEach { track ->
                    TextButton(onClick = {
                        onSelectAudio(track.id)
                        onDismiss()
                    }) {
                        Text(
                            text = "${if (track.isSelected) "● " else ""}${track.label} · ${track.codec.badgeLabel} · ${track.channelLayoutLabel}",
                            color = if (track.isSelected) VersionoreColors.ElectricBlue else VersionoreColors.TextPrimary
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(14.dp))
            Text("Subtitles (SRT / ASS / SSA / VTT)", fontWeight = FontWeight.Bold, fontSize = 16.sp)
            Spacer(modifier = Modifier.height(8.dp))
            TextButton(onClick = {
                onSelectSubtitle(null)
                onDismiss()
            }) {
                Text("Off", color = VersionoreColors.TextMuted)
            }
            mediaInfo?.subtitleTracks?.forEach { sub ->
                TextButton(onClick = {
                    onSelectSubtitle(sub.id)
                    onDismiss()
                }) {
                    Text(
                        text = "${if (sub.isSelected) "● " else ""}${sub.label}",
                        color = if (sub.isSelected) VersionoreColors.VioletAccent else VersionoreColors.TextPrimary
                    )
                }
            }
            TextButton(onClick = onLoadExternalSubtitle) {
                Text("+ Attach External Subtitle File", color = VersionoreColors.ElectricBlue)
            }
            Spacer(modifier = Modifier.height(16.dp))
        }
    }
}

private fun formatMs(ms: Long): String {
    val totalSec = (ms / 1000L).coerceAtLeast(0L)
    val h = totalSec / 3600L
    val m = (totalSec % 3600L) / 60L
    val s = totalSec % 60L
    return if (h > 0) String.format(Locale.US, "%d:%02d:%02d", h, m, s)
    else String.format(Locale.US, "%02d:%02d", m, s)
}
