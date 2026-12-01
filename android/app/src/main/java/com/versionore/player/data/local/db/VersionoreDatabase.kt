package com.versionore.player.data.local.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        VideoItemEntity::class,
        PlaybackHistoryEntity::class,
        InterpolationModelEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class VersionoreDatabase : RoomDatabase() {
    abstract fun videoDao(): VideoDao
    abstract fun playbackHistoryDao(): PlaybackHistoryDao
    abstract fun interpolationModelDao(): InterpolationModelDao

    companion object {
        @Volatile
        private var INSTANCE: VersionoreDatabase? = null

        fun getInstance(context: Context): VersionoreDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    VersionoreDatabase::class.java,
                    "versionore_cinema.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
