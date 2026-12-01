package com.versionore.player

import android.app.Application
import android.content.Context
import com.versionore.player.audio.VersionoreAudioProcessor
import com.versionore.player.data.local.db.VersionoreDatabase
import com.versionore.player.data.preferences.UserPreferencesRepository
import com.versionore.player.data.repository.VideoLibraryRepository
import com.versionore.player.metadata.MediaMetadataDetector
import com.versionore.player.motion.MotionEngineCoordinator
import com.versionore.player.motion.OfflineInterpolationEngine
import com.versionore.player.motion.OnlineInterpolationEngine
import com.versionore.player.motion.RifeModelCatalog
import com.versionore.player.playback.ExoPlayerEngine
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class AppContainer(context: Context) {
    private val appContext = context.applicationContext
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    val database: VersionoreDatabase = VersionoreDatabase.getInstance(appContext)
    val preferencesRepository = UserPreferencesRepository(appContext)
    val libraryRepository = VideoLibraryRepository(
        context = appContext,
        videoDao = database.videoDao(),
        historyDao = database.playbackHistoryDao()
    )
    val metadataDetector = MediaMetadataDetector(appContext)
    val audioProcessor = VersionoreAudioProcessor(appContext)
    val playerEngine = ExoPlayerEngine(appContext, metadataDetector, audioProcessor)

    private var cachedEndpoint: String = ""

    init {
        scope.launch {
            database.interpolationModelDao().upsertAll(RifeModelCatalog.defaultModels)
            preferencesRepository.preferencesFlow.collect { prefs ->
                cachedEndpoint = prefs.cloudEndpointUrl
                audioProcessor.updateConfig(prefs.audioDspConfig)
                withContext(Dispatchers.Main) {
                    playerEngine.applyVideoEnhancer(prefs.videoEnhancerConfig)
                }
            }
        }
    }

    val onlineInterpolationEngine = OnlineInterpolationEngine(
        context = appContext,
        endpointProvider = { cachedEndpoint },
        sessionTokenProvider = {
            // Obtain ephemeral bearer token from authenticated session store at runtime.
            null
        }
    )

    val offlineInterpolationEngine = OfflineInterpolationEngine(appContext)

    val motionCoordinator = MotionEngineCoordinator(
        onlineEngine = onlineInterpolationEngine,
        offlineEngine = offlineInterpolationEngine
    )
}

class VersionoreApplication : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
