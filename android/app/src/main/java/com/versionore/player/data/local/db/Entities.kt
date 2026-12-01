package com.versionore.player.data.local.db

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "video_items")
data class VideoItemEntity(
    @PrimaryKey val uri: String,
    val title: String,
    val folderName: String,
    val folderPath: String,
    val mimeType: String,
    val sizeBytes: Long,
    val durationMs: Long,
    val dateAddedSec: Long,
    val width: Int = 0,
    val height: Int = 0,
    val thumbnailPath: String? = null,
    val isFavorite: Boolean = false,
    val sourceType: String = "MEDIA_STORE" // MEDIA_STORE or SAF
)

@Entity(tableName = "playback_history")
data class PlaybackHistoryEntity(
    @PrimaryKey val videoUri: String,
    val lastPositionMs: Long,
    val durationMs: Long,
    val lastPlayedEpochMs: Long,
    val selectedAudioTrackId: String? = null,
    val selectedSubtitleUri: String? = null,
    val playbackSpeed: Float = 1.0f
)

@Entity(tableName = "interpolation_models")
data class InterpolationModelEntity(
    @PrimaryKey val modelId: String,
    val displayName: String,
    val architecture: String, // e.g. RIFE-v4.6-ONNX
    val version: String,
    val sizeBytes: Long,
    val localFilePath: String?,
    val sha256: String,
    val isDownloaded: Boolean = false,
    val requiresNnapiOrGpu: Boolean = true
)
