package com.eatscan.app.models

import com.eatscan.app.ScanTask
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class ModelFile(val name: String, val url: String, val sha256: String, val size: Long)

/** What a pack does, which picks its icon. */
@Serializable
enum class PackKind { TEXT, FOOD }

@Serializable
data class ModelPack(
    val id: String,
    val name: String,
    val summary: String,
    val license: String,
    val kind: PackKind = PackKind.TEXT,
    val tasks: List<ScanTask>,
    val files: List<ModelFile>,
) {
    val size: Long get() = files.sumOf { it.size }
}

@Serializable
data class Catalog(val packs: List<ModelPack>, val defaults: Map<ScanTask, String> = emptyMap()) {
    /** The task's default pack, or any pack that supports it. */
    fun packFor(task: ScanTask): ModelPack? =
        packs.firstOrNull { it.id == defaults[task] } ?: packs.firstOrNull { task in it.tasks }

    fun isDefault(pack: ModelPack) = pack.id in defaults.values

    val defaultPacks: List<ModelPack> get() = defaults.values.distinct().mapNotNull { id -> packs.firstOrNull { it.id == id } }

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
