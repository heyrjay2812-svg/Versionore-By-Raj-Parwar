package com.versionore.player.data.repository

import android.content.ContentUris
import android.content.Context
import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.documentfile.provider.DocumentFile
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import com.versionore.player.data.local.db.PlaybackHistoryDao
import com.versionore.player.data.local.db.PlaybackHistoryEntity
import com.versionore.player.data.local.db.VideoDao
import com.versionore.player.data.local.db.VideoItemEntity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream

enum class LibrarySortOption(val label: String) {
    NAME_ASC("Name"),
    DATE_DESC("Date Added"),
    SIZE_DESC("File Size"),
    DURATION_DESC("Duration")
}

class VideoLibraryRepository(
    private val context: Context,
    private val videoDao: VideoDao,
    private val historyDao: PlaybackHistoryDao
) {
    fun observeVideos(): Flow<List<VideoItemEntity>> = videoDao.observeAllVideos()
    fun observeFavorites(): Flow<List<VideoItemEntity>> = videoDao.observeFavorites()
    fun observeHistory(): Flow<List<PlaybackHistoryEntity>> = historyDao.observeHistory()

    suspend fun toggleFavorite(uri: String, favorite: Boolean) {
        videoDao.setFavorite(uri, favorite)
    }

    suspend fun savePlaybackProgress(
        videoUri: String,
        positionMs: Long,
        durationMs: Long,
        audioTrackId: String? = null,
        subtitleUri: String? = null,
        speed: Float = 1.0f
    ) {
        if (durationMs <= 0L) return
        historyDao.upsert(
            PlaybackHistoryEntity(
                videoUri = videoUri,
                lastPositionMs = positionMs.coerceAtLeast(0L),
                durationMs = durationMs,
                lastPlayedEpochMs = System.currentTimeMillis(),
                selectedAudioTrackId = audioTrackId,
                selectedSubtitleUri = subtitleUri,
                playbackSpeed = speed
            )
        )
    }

    suspend fun getResumePosition(videoUri: String): Long {
        val entry = historyDao.getHistory(videoUri) ?: return 0L
        // Reset if watched past 95%
        return if (entry.durationMs > 0 && entry.lastPositionMs > (entry.durationMs * 0.95).toLong()) {
            0L
        } else {
            entry.lastPositionMs
        }
    }

    suspend fun scanMediaStoreVideos() = withContext(Dispatchers.IO) {
        val collection = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
        } else {
            MediaStore.Video.Media.EXTERNAL_CONTENT_URI
        }

        val projection = arrayOf(
            MediaStore.Video.Media._ID,
            MediaStore.Video.Media.DISPLAY_NAME,
            MediaStore.Video.Media.BUCKET_DISPLAY_NAME,
            MediaStore.Video.Media.DURATION,
            MediaStore.Video.Media.SIZE,
            MediaStore.Video.Media.DATE_ADDED,
            MediaStore.Video.Media.MIME_TYPE,
            MediaStore.Video.Media.WIDTH,
            MediaStore.Video.Media.HEIGHT
        )

        val scanned = mutableListOf<VideoItemEntity>()
        context.contentResolver.query(
            collection,
            projection,
            null,
            null,
            "${MediaStore.Video.Media.DATE_ADDED} DESC"
        )?.use { cursor ->
            val idCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media._ID)
            val nameCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DISPLAY_NAME)
            val bucketCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.BUCKET_DISPLAY_NAME)
            val durCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DURATION)
            val sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.SIZE)
            val dateCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DATE_ADDED)
            val mimeCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.MIME_TYPE)
            val widthCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.WIDTH)
            val heightCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.HEIGHT)

            while (cursor.moveToNext()) {
                val id = cursor.getLong(idCol)
                val uri = ContentUris.withAppendedId(collection, id).toString()
                val existing = videoDao.getByUri(uri)
                val folder = cursor.getString(bucketCol) ?: "Videos"
                scanned.add(
                    VideoItemEntity(
                        uri = uri,
                        title = cursor.getString(nameCol) ?: "Video $id",
                        folderName = folder,
                        folderPath = "MediaStore/$folder",
                        mimeType = cursor.getString(mimeCol) ?: "video/*",
                        sizeBytes = cursor.getLong(sizeCol),
                        durationMs = cursor.getLong(durCol),
                        dateAddedSec = cursor.getLong(dateCol),
                        width = cursor.getInt(widthCol),
                        height = cursor.getInt(heightCol),
                        thumbnailPath = existing?.thumbnailPath,
                        isFavorite = existing?.isFavorite ?: false,
                        sourceType = "MEDIA_STORE"
                    )
                )
            }
        }
        if (scanned.isNotEmpty()) {
            videoDao.upsertAll(scanned)
            enqueueThumbnailGeneration(scanned.filter { it.thumbnailPath == null }.map { it.uri })
        }
    }

    suspend fun importSafFolder(treeUri: Uri) = withContext(Dispatchers.IO) {
        val root = DocumentFile.fromTreeUri(context, treeUri) ?: return@withContext
        val folderTitle = root.name ?: "SAF Folder"
        val items = mutableListOf<VideoItemEntity>()
        collectSafVideos(root, folderTitle, treeUri.toString(), items)
        if (items.isNotEmpty()) {
            videoDao.upsertAll(items)
            enqueueThumbnailGeneration(items.map { it.uri })
        }
    }

    suspend fun importSingleSafFile(fileUri: Uri): VideoItemEntity? = withContext(Dispatchers.IO) {
        val doc = DocumentFile.fromSingleUri(context, fileUri) ?: return@withContext null
        val entity = buildSafEntity(doc, "Picked Files", fileUri.toString()) ?: return@withContext null
        videoDao.upsert(entity)
        enqueueThumbnailGeneration(listOf(entity.uri))
        entity
    }

    private fun collectSafVideos(
        dir: DocumentFile,
        folderName: String,
        folderPath: String,
        out: MutableList<VideoItemEntity>
    ) {
        for (child in dir.listFiles()) {
            if (child.isDirectory) {
                collectSafVideos(child, child.name ?: folderName, "$folderPath/${child.name}", out)
            } else if (child.isFile) {
                buildSafEntity(child, folderName, folderPath)?.let { out.add(it) }
            }
        }
    }

    private fun buildSafEntity(doc: DocumentFile, folderName: String, folderPath: String): VideoItemEntity? {
        val name = doc.name ?: return null
        val mime = doc.type ?: ""
        val ext = name.substringAfterLast('.', "").lowercase()
        val supportedExts = setOf("mp4", "mkv", "webm", "mov", "avi", "m4v", "ts")
        if (!mime.startsWith("video/") && ext !in supportedExts) return null

        val retriever = MediaMetadataRetriever()
        var durationMs = 0L
        var width = 0
        var height = 0
        runCatching {
            retriever.setDataSource(context, doc.uri)
            durationMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
            width = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toIntOrNull() ?: 0
            height = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toIntOrNull() ?: 0
        }
        runCatching { retriever.release() }

        return VideoItemEntity(
            uri = doc.uri.toString(),
            title = name,
            folderName = folderName,
            folderPath = folderPath,
            mimeType = mime.ifBlank { "video/$ext" },
            sizeBytes = doc.length(),
            durationMs = durationMs,
            dateAddedSec = doc.lastModified() / 1000L,
            width = width,
            height = height,
            sourceType = "SAF"
        )
    }

    private fun enqueueThumbnailGeneration(uris: List<String>) {
        if (uris.isEmpty()) return
        val request = OneTimeWorkRequestBuilder<ThumbnailWorker>()
            .setInputData(workDataOf(ThumbnailWorker.KEY_URIS to uris.take(40).toTypedArray()))
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(
            "versionore_thumbnails",
            ExistingWorkPolicy.APPEND_OR_REPLACE,
            request
        )
    }
}

class ThumbnailWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val uris = inputData.getStringArray(KEY_URIS) ?: return@withContext Result.success()
        val dao = com.versionore.player.data.local.db.VersionoreDatabase.getInstance(applicationContext).videoDao()
        val thumbDir = File(applicationContext.cacheDir, "posters").apply { mkdirs() }

        uris.forEach { uriStr ->
            runCatching {
                val uri = Uri.parse(uriStr)
                val retriever = MediaMetadataRetriever()
                retriever.setDataSource(applicationContext, uri)
                val frame = retriever.getFrameAtTime(2_000_000L, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
                    ?: retriever.frameAtTime
                retriever.release()
                if (frame != null) {
                    val outFile = File(thumbDir, "${uriStr.hashCode()}.jpg")
                    FileOutputStream(outFile).use { stream ->
                        frame.compress(Bitmap.CompressFormat.JPEG, 85, stream)
                    }
                    dao.updateThumbnail(uriStr, outFile.absolutePath)
                    frame.recycle()
                }
            }
        }
        Result.success()
    }

    companion object {
        const val KEY_URIS = "thumbnail_uris"
    }
}
