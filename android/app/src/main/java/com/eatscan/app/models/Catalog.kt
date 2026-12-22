package com.eatscan.app.models

import com.eatscan.app.ScanTask
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class ModelFile(val name: String, val url: String, val sha256: String, val size: Long)

/** What a pack does, which picks its icon. */
@Serializable
enum class PackKind { TEXT, FOOD }

/** Model size: small is fast and the default, medium reads or finds more. */
@Serializable
enum class Tier { SMALL, MEDIUM }

@Serializable
data class ModelPack(
    val id: String,
    val name: String,
    val summary: String,
    val license: String,
    val kind: PackKind = PackKind.TEXT,
    val family: String = id,
    val tier: Tier = Tier.SMALL,
    /** What this size gives you, in a few words. */
    val perk: String = "",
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

    /** Families in catalog order, each with its sizes small first. */
    val families: List<List<ModelPack>> get() = packs.groupBy { it.family }.values.map { f -> f.sortedBy { it.tier } }

    /**
     * The pack a task runs: the chosen size once it is on the device, otherwise any size
     * already on the device, otherwise the chosen one so the task can offer to get it.
     */
    fun packFor(task: ScanTask, chosen: Map<String, Tier>, installed: (ModelPack) -> Boolean = { true }): ModelPack? {
        val base = packFor(task) ?: return null
        val family = packs.filter { it.family == base.family }
        val pick = family.firstOrNull { it.tier == chosen[base.family] } ?: base
        return pick.takeIf(installed) ?: family.firstOrNull(installed) ?: pick
    }

    fun inUse(family: List<ModelPack>, chosen: Map<String, Tier>, installed: (ModelPack) -> Boolean): ModelPack =
        packFor(family.first().tasks.first(), chosen, installed)!!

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
