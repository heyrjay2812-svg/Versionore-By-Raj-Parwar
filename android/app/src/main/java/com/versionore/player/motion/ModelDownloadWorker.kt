package com.versionore.player.motion

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.Data
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import com.versionore.player.data.local.db.InterpolationModelEntity
import com.versionore.player.data.local.db.VersionoreDatabase
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest

object RifeModelCatalog {
    val defaultModels = listOf(
        InterpolationModelEntity(
            modelId = "rife-v4.6-lite",
            displayName = "RIFE v4.6 Lite (INT8 NNAPI)",
            architecture = "RIFE-v4.6-ONNX",
            version = "4.6.1",
            sizeBytes = 28_400_000L,
            localFilePath = null,
            sha256 = "verify-on-manifest",
            isDownloaded = false,
            requiresNnapiOrGpu = true
        ),
        InterpolationModelEntity(
            modelId = "rife-v4.15-cinema",
            displayName = "RIFE v4.15 Cinema (FP16 Vulkan)",
            architecture = "RIFE-v4.15-ONNX",
            version = "4.15.0",
            sizeBytes = 64_200_000L,
            localFilePath = null,
            sha256 = "verify-on-manifest",
            isDownloaded = false,
            requiresNnapiOrGpu = true
        )
    )
}

class ModelDownloadWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    private val client = OkHttpClient()

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val modelId = inputData.getString(KEY_MODEL_ID) ?: return@withContext Result.failure()
        val downloadUrl = inputData.getString(KEY_DOWNLOAD_URL)
        if (downloadUrl.isNullOrBlank() || !downloadUrl.startsWith("https://")) {
            return@withContext Result.failure(
                Data.Builder().putString(KEY_ERROR, "Configure a valid HTTPS model repository URL.").build()
            )
        }

        val modelDir = File(applicationContext.filesDir, "rife_models").apply { mkdirs() }
        val targetFile = File(modelDir, "$modelId.onnx")
        val tempFile = File(modelDir, "$modelId.onnx.part")

        return@withContext runCatching {
            val req = Request.Builder().url(downloadUrl).get().build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) {
                    return@withContext Result.failure(
                        Data.Builder().putString(KEY_ERROR, "HTTP ${resp.code}").build()
                    )
                }
                val body = resp.body ?: return@withContext Result.failure()
                val total = body.contentLength().coerceAtLeast(1L)
                var downloaded = 0L
                val digest = MessageDigest.getInstance("SHA-256")

                body.byteStream().use { input ->
                    FileOutputStream(tempFile).use { output ->
                        val buffer = ByteArray(16 * 1024)
                        var read: Int
                        while (input.read(buffer).also { read = it } != -1) {
                            output.write(buffer, 0, read)
                            digest.update(buffer, 0, read)
                            downloaded += read
                            setProgress(workDataOf(KEY_PROGRESS to ((downloaded * 100) / total).toInt()))
                        }
                    }
                }
            }
            if (targetFile.exists()) targetFile.delete()
            tempFile.renameTo(targetFile)

            VersionoreDatabase.getInstance(applicationContext)
                .interpolationModelDao()
                .updateDownloadState(modelId, true, targetFile.absolutePath)

            Result.success()
        }.getOrElse { err ->
            tempFile.delete()
            Result.failure(Data.Builder().putString(KEY_ERROR, err.localizedMessage).build())
        }
    }

    companion object {
        const val KEY_MODEL_ID = "model_id"
        const val KEY_DOWNLOAD_URL = "download_url"
        const val KEY_PROGRESS = "progress"
        const val KEY_ERROR = "error"

        fun enqueueDownload(context: Context, modelId: String, url: String) {
            val req = OneTimeWorkRequestBuilder<ModelDownloadWorker>()
                .setInputData(
                    workDataOf(
                        KEY_MODEL_ID to modelId,
                        KEY_DOWNLOAD_URL to url
                    )
                )
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork(
                "rife_download_$modelId",
                ExistingWorkPolicy.REPLACE,
                req
            )
        }
    }
}
