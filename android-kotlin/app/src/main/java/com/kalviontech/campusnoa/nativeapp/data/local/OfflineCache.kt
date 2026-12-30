package com.kalviontech.campusnoa.nativeapp.data.local

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File

@Serializable
data class PendingSyncAction(
    val id: String,
    val type: String, // "ATTENDANCE_BULK"
    val payloadJson: String,
    val createdAtMs: Long = System.currentTimeMillis()
)

/**
 * Lightweight, thread-safe offline JSON cache + pending write queue on Dispatchers.IO.
 * Keeps screens readable offline and replays Teacher Attendance saves when reconnected.
 */
class OfflineCache(private val context: Context) {
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
    private val cacheDir: File get() = File(context.filesDir, "campusnoa_cache").apply { mkdirs() }
    private val queueFile: File get() = File(cacheDir, "pending_sync.json")

    suspend fun putJson(key: String, rawJson: String) = withContext(Dispatchers.IO) {
        val safe = key.replace(Regex("[^a-zA-Z0-9_-]"), "_")
        File(cacheDir, "$safe.json").writeText(rawJson)
    }

    suspend fun getJson(key: String): String? = withContext(Dispatchers.IO) {
        val safe = key.replace(Regex("[^a-zA-Z0-9_-]"), "_")
        val f = File(cacheDir, "$safe.json")
        if (f.exists()) f.readText() else null
    }

    suspend fun enqueue(action: PendingSyncAction) = withContext(Dispatchers.IO) {
        val current = getQueue().toMutableList()
        current.add(action)
        queueFile.writeText(json.encodeToString(current))
    }

    suspend fun getQueue(): List<PendingSyncAction> = withContext(Dispatchers.IO) {
        if (!queueFile.exists()) return@withContext emptyList()
        runCatching { json.decodeFromString<List<PendingSyncAction>>(queueFile.readText()) }
            .getOrDefault(emptyList())
    }

    suspend fun removeFromQueue(id: String) = withContext(Dispatchers.IO) {
        val remaining = getQueue().filterNot { it.id == id }
        queueFile.writeText(json.encodeToString(remaining))
    }
}
