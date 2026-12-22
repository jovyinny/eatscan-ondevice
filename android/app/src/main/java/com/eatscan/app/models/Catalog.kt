package com.eatscan.app.models

import com.eatscan.app.ScanTask
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class ModelFile(val name: String, val url: String, val sha256: String, val size: Long)

@Serializable
data class ModelPack(
    val id: String,
    val name: String,
    val summary: String,
    val license: String,
    val tasks: List<ScanTask>,
    val files: List<ModelFile>,
) {
    val size: Long get() = files.sumOf { it.size }
}

@Serializable
data class Catalog(val packs: List<ModelPack>) {
    fun packFor(task: ScanTask): ModelPack? = packs.firstOrNull { task in it.tasks }

    companion object {
        private val json = Json { ignoreUnknownKeys = true }
        fun parse(text: String): Catalog = json.decodeFromString(serializer(), text)
    }
}

fun formatSize(bytes: Long): String = when {
    bytes >= 1_000_000 -> "%.0f MB".format(bytes / 1_000_000.0)
    bytes >= 1_000 -> "%.0f KB".format(bytes / 1_000.0)
    else -> "$bytes B"
}
