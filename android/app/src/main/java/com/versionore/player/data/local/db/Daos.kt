package com.versionore.player.data.local.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface VideoDao {
    @Query("SELECT * FROM video_items ORDER BY title ASC")
    fun observeAllVideos(): Flow<List<VideoItemEntity>>

    @Query("SELECT * FROM video_items WHERE isFavorite = 1 ORDER BY title ASC")
    fun observeFavorites(): Flow<List<VideoItemEntity>>

    @Query("SELECT * FROM video_items WHERE uri = :uri LIMIT 1")
    suspend fun getByUri(uri: String): VideoItemEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(items: List<VideoItemEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(item: VideoItemEntity)

    @Query("UPDATE video_items SET isFavorite = :favorite WHERE uri = :uri")
    suspend fun setFavorite(uri: String, favorite: Boolean)

    @Query("UPDATE video_items SET thumbnailPath = :path WHERE uri = :uri")
    suspend fun updateThumbnail(uri: String, path: String)
}

@Dao
interface PlaybackHistoryDao {
    @Query("SELECT * FROM playback_history ORDER BY lastPlayedEpochMs DESC")
    fun observeHistory(): Flow<List<PlaybackHistoryEntity>>

    @Query("SELECT * FROM playback_history WHERE videoUri = :uri LIMIT 1")
    suspend fun getHistory(uri: String): PlaybackHistoryEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entry: PlaybackHistoryEntity)

    @Query("DELETE FROM playback_history WHERE videoUri = :uri")
    suspend fun deleteByUri(uri: String)
}

@Dao
interface InterpolationModelDao {
    @Query("SELECT * FROM interpolation_models ORDER BY displayName ASC")
    fun observeModels(): Flow<List<InterpolationModelEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(models: List<InterpolationModelEntity>)

    @Query("UPDATE interpolation_models SET isDownloaded = :downloaded, localFilePath = :path WHERE modelId = :modelId")
    suspend fun updateDownloadState(modelId: String, downloaded: Boolean, path: String?)
}
