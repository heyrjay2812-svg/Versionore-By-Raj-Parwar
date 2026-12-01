package com.versionore.player

import android.Manifest
import android.app.PictureInPictureParams
import android.app.UiModeManager
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Rational
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesomeMotion
import androidx.compose.material.icons.rounded.AutoFixHigh
import androidx.compose.material.icons.rounded.GraphicEq
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.core.content.ContextCompat
import com.versionore.player.data.local.db.VideoItemEntity
import com.versionore.player.data.preferences.UserPreferences
import com.versionore.player.motion.ModelDownloadWorker
import com.versionore.player.ui.audio.AudioEqualizerScreen
import com.versionore.player.ui.components.VersionoreSplashScreen
import com.versionore.player.ui.library.LibraryScreen
import com.versionore.player.ui.motion.MotionSettingsScreen
import com.versionore.player.ui.player.PlayerScreen
import com.versionore.player.ui.settings.SettingsScreen
import com.versionore.player.ui.theme.VersionoreColors
import com.versionore.player.ui.theme.VersionoreTheme
import com.versionore.player.ui.tv.TvHomeScreen
import com.versionore.player.ui.video.VideoEnhancerScreen
import kotlinx.coroutines.launch

enum class AppTab { LIBRARY, ENHANCE, AUDIO_EQ, MOTION_AI, SETTINGS }

class MainActivity : ComponentActivity() {

    private val appContainer by lazy { (application as VersionoreApplication).container }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        appContainer.playerEngine.attachBackgroundController()

        val externalViewUri = if (intent?.action == Intent.ACTION_VIEW) intent.data else null

        setContent {
            VersionoreTheme {
                val scope = rememberCoroutineScope()
                val prefs by appContainer.preferencesRepository.preferencesFlow.collectAsState(initial = UserPreferences())
                val videos by appContainer.libraryRepository.observeVideos().collectAsState(initial = emptyList())
                val history by appContainer.libraryRepository.observeHistory().collectAsState(initial = emptyList())
                val models by appContainer.database.interpolationModelDao().observeModels().collectAsState(initial = emptyList())

                var showSplash by remember { mutableStateOf(externalViewUri == null) }
                var activeTab by remember { mutableStateOf(AppTab.LIBRARY) }
                var activePlayerItem by remember { mutableStateOf<Pair<Uri, String>?>(externalViewUri?.let { it to (it.lastPathSegment ?: "External Video") }) }
                var activeResumeMs by remember { mutableLongStateOf(0L) }

                val permissionLauncher = rememberLauncherForActivityResult(
                    ActivityResultContracts.RequestPermission()
                ) { granted ->
                    if (granted) {
                        scope.launch { appContainer.libraryRepository.scanMediaStoreVideos() }
                    }
                }

                val safFolderLauncher = rememberLauncherForActivityResult(
                    ActivityResultContracts.OpenDocumentTree()
                ) { treeUri ->
                    if (treeUri != null) {
                        contentResolver.takePersistableUriPermission(
                            treeUri,
                            Intent.FLAG_GRANT_READ_URI_PERMISSION
                        )
                        scope.launch {
                            appContainer.preferencesRepository.addSafTreeUri(treeUri.toString())
                            appContainer.libraryRepository.importSafFolder(treeUri)
                        }
                    }
                }

                val safFileLauncher = rememberLauncherForActivityResult(
                    ActivityResultContracts.OpenDocument()
                ) { fileUri ->
                    if (fileUri != null) {
                        runCatching {
                            contentResolver.takePersistableUriPermission(
                                fileUri,
                                Intent.FLAG_GRANT_READ_URI_PERMISSION
                            )
                        }
                        scope.launch {
                            val imported = appContainer.libraryRepository.importSingleSafFile(fileUri)
                            activeResumeMs = appContainer.libraryRepository.getResumePosition(fileUri.toString())
                            activePlayerItem = fileUri to (imported?.title ?: fileUri.lastPathSegment ?: "Video")
                        }
                    }
                }

                val subtitleFileLauncher = rememberLauncherForActivityResult(
                    ActivityResultContracts.OpenDocument()
                ) { subUri ->
                    if (subUri != null) {
                        val name = subUri.lastPathSegment ?: "External Subtitle"
                        appContainer.playerEngine.attachExternalSubtitle(subUri, name, contentResolver.getType(subUri))
                    }
                }

                LaunchedEffect(Unit) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        if (!android.os.Environment.isExternalStorageManager()) {
                            try {
                                val manageIntent = Intent(android.provider.Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION).apply {
                                    data = Uri.parse("package:${packageName}")
                                }
                                startActivity(manageIntent)
                            } catch (_: Exception) {
                                val manageIntent = Intent(android.provider.Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION)
                                startActivity(manageIntent)
                            }
                        }
                    }

                    val perm = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        Manifest.permission.READ_MEDIA_VIDEO
                    } else {
                        Manifest.permission.READ_EXTERNAL_STORAGE
                    }
                    if (ContextCompat.checkSelfPermission(this@MainActivity, perm) == PackageManager.PERMISSION_GRANTED) {
                        appContainer.libraryRepository.scanMediaStoreVideos()
                    } else {
                        permissionLauncher.launch(perm)
                    }
                }

                // Strictly Android TV Mi Box mode
                val isTvDevice = true

                val startPlayback: (VideoItemEntity) -> Unit = { item ->
                    scope.launch {
                        activeResumeMs = appContainer.libraryRepository.getResumePosition(item.uri)
                        activePlayerItem = Uri.parse(item.uri) to item.title
                    }
                }

                if (showSplash) {
                    VersionoreSplashScreen(onFinished = { showSplash = false })
                } else if (activePlayerItem != null) {
                    val (uri, title) = activePlayerItem!!
                    PlayerScreen(
                        videoUri = uri,
                        videoTitle = title,
                        resumePositionMs = activeResumeMs,
                        preferences = prefs,
                        playerEngine = appContainer.playerEngine,
                        motionCoordinator = appContainer.motionCoordinator,
                        onSaveProgress = { pos, dur, speed ->
                            scope.launch {
                                appContainer.libraryRepository.savePlaybackProgress(
                                    videoUri = uri.toString(),
                                    positionMs = pos,
                                    durationMs = dur,
                                    speed = speed
                                )
                            }
                        },
                        onUpdateAudioDsp = { transform ->
                            scope.launch { appContainer.preferencesRepository.updateAudioDspConfig(transform) }
                        },
                        onUpdateVideoEnhancer = { transform ->
                            scope.launch { appContainer.preferencesRepository.updateVideoEnhancerConfig(transform) }
                        },
                        onPickExternalSubtitle = {
                            subtitleFileLauncher.launch(arrayOf("*/*"))
                        },
                        onEnterPip = { enterCinemaPip() },
                        onBack = { activePlayerItem = null }
                    )
                } else if (isTvDevice && activeTab == AppTab.LIBRARY) {
                    TvHomeScreen(
                        videos = videos,
                        history = history,
                        onPlayVideo = startPlayback,
                        onOpenSafFolder = { safFolderLauncher.launch(null) },
                        onOpenSettings = { activeTab = AppTab.SETTINGS },
                        onOpenMotionSettings = { activeTab = AppTab.MOTION_AI }
                    )
                } else {
                    Scaffold(
                        containerColor = VersionoreColors.AmoledBlack,
                        bottomBar = {
                            NavigationBar(containerColor = VersionoreColors.SurfaceObsidian) {
                                NavigationBarItem(
                                    selected = activeTab == AppTab.LIBRARY,
                                    onClick = { activeTab = AppTab.LIBRARY },
                                    icon = { Icon(Icons.Rounded.Movie, contentDescription = null) },
                                    label = { Text("Library") }
                                )
                                NavigationBarItem(
                                    selected = activeTab == AppTab.ENHANCE,
                                    onClick = { activeTab = AppTab.ENHANCE },
                                    icon = { Icon(Icons.Rounded.AutoFixHigh, contentDescription = null) },
                                    label = { Text("Enhance") }
                                )
                                NavigationBarItem(
                                    selected = activeTab == AppTab.AUDIO_EQ,
                                    onClick = { activeTab = AppTab.AUDIO_EQ },
                                    icon = { Icon(Icons.Rounded.GraphicEq, contentDescription = null) },
                                    label = { Text("Audio EQ") }
                                )
                                NavigationBarItem(
                                    selected = activeTab == AppTab.MOTION_AI,
                                    onClick = { activeTab = AppTab.MOTION_AI },
                                    icon = { Icon(Icons.Rounded.AutoAwesomeMotion, contentDescription = null) },
                                    label = { Text("Motion") }
                                )
                                NavigationBarItem(
                                    selected = activeTab == AppTab.SETTINGS,
                                    onClick = { activeTab = AppTab.SETTINGS },
                                    icon = { Icon(Icons.Rounded.Settings, contentDescription = null) },
                                    label = { Text("Settings") }
                                )
                            }
                        }
                    ) { innerPadding ->
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(innerPadding)
                        ) {
                            when (activeTab) {
                                AppTab.LIBRARY -> LibraryScreen(
                                    videos = videos,
                                    history = history,
                                    onPlayVideo = startPlayback,
                                    onToggleFavorite = { item ->
                                        scope.launch {
                                            appContainer.libraryRepository.toggleFavorite(item.uri, !item.isFavorite)
                                        }
                                    },
                                    onPickSafFolder = { safFolderLauncher.launch(null) },
                                    onPickSafFile = { safFileLauncher.launch(arrayOf("video/*")) },
                                    onRescanMediaStore = {
                                        scope.launch { appContainer.libraryRepository.scanMediaStoreVideos() }
                                    }
                                )
                                AppTab.ENHANCE -> VideoEnhancerScreen(
                                    config = prefs.videoEnhancerConfig,
                                    onUpdateConfig = { transform ->
                                        scope.launch { appContainer.preferencesRepository.updateVideoEnhancerConfig(transform) }
                                    }
                                )
                                AppTab.AUDIO_EQ -> AudioEqualizerScreen(
                                    config = prefs.audioDspConfig,
                                    isPlatformSpatializerActive = appContainer.audioProcessor.isPlatformSpatializerAvailable(),
                                    onUpdateConfig = { transform ->
                                        scope.launch { appContainer.preferencesRepository.updateAudioDspConfig(transform) }
                                    }
                                )
                                AppTab.MOTION_AI -> MotionSettingsScreen(
                                    preferences = prefs,
                                    models = models,
                                    coordinator = appContainer.motionCoordinator,
                                    onUpdateMotionConfig = { transform ->
                                        scope.launch { appContainer.preferencesRepository.updateMotionConfig(transform) }
                                    },
                                    onUpdateCloudEndpoint = { url ->
                                        scope.launch { appContainer.preferencesRepository.setCloudEndpointUrl(url) }
                                    },
                                    onDownloadModel = { modelId, url ->
                                        ModelDownloadWorker.enqueueDownload(this@MainActivity, modelId, url)
                                    }
                                )
                                AppTab.SETTINGS -> SettingsScreen(
                                    preferences = prefs,
                                    onUpdateDecoder = { dec ->
                                        scope.launch { appContainer.preferencesRepository.updatePlaybackSettings(decoderPreference = dec) }
                                    },
                                    onUpdateAutoFps = { enabled ->
                                        scope.launch { appContainer.preferencesRepository.updatePlaybackSettings(autoFrameRateMatching = enabled) }
                                    },
                                    onUpdateAspectRatio = { ratio ->
                                        scope.launch { appContainer.preferencesRepository.updatePlaybackSettings(aspectRatioMode = ratio) }
                                    },
                                    onUpdatePassthrough = { enabled ->
                                        scope.launch { appContainer.preferencesRepository.updatePlaybackSettings(audioPassthrough = enabled) }
                                    },
                                    onUpdateCodecOverlay = { enabled ->
                                        scope.launch { appContainer.preferencesRepository.updateAppearanceSettings(showCodecOverlay = enabled) }
                                    },
                                    onUpdateForceTv = { enabled ->
                                        scope.launch { appContainer.preferencesRepository.updateAppearanceSettings(forceTvInterface = enabled) }
                                    },
                                    onUpdateSubtitleSize = { sp ->
                                        scope.launch { appContainer.preferencesRepository.updateAppearanceSettings(subtitleFontSizeSp = sp) }
                                    },
                                    onOpenMotionSettings = { activeTab = AppTab.MOTION_AI },
                                    onOpenAudioEqualizer = { activeTab = AppTab.AUDIO_EQ },
                                    onOpenVideoEnhancer = { activeTab = AppTab.ENHANCE }
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    private fun enterCinemaPip() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val params = PictureInPictureParams.Builder()
                .setAspectRatio(Rational(16, 9))
                .build()
            enterPictureInPictureMode(params)
        }
    }
}
