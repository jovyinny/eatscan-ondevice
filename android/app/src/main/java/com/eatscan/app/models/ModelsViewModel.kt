package com.eatscan.app.models

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.File

sealed interface PackState {
    data object NotInstalled : PackState
    data class Downloading(val progress: Float) : PackState
    data object Installed : PackState
    data class Failed(val error: DownloadError) : PackState
}

class ModelsViewModel(app: Application) : AndroidViewModel(app) {
    val catalog: Catalog = Catalog.parse(app.assets.open("catalog.json").bufferedReader().readText())
    private val store = ModelStore(File(app.filesDir, "models"))
    private val jobs = mutableMapOf<String, Job>()

    private val _states = MutableStateFlow(
        catalog.packs.associate { it.id to if (store.isInstalled(it)) PackState.Installed else PackState.NotInstalled },
    )
    val states: StateFlow<Map<String, PackState>> = _states

    private val prefs = app.getSharedPreferences("models", 0)
    private val _chosen = MutableStateFlow(
        catalog.packs.map { it.family }.distinct().mapNotNull { f ->
            prefs.getString("tier_$f", null)?.let { t -> runCatching { f to Tier.valueOf(t) }.getOrNull() }
        }.toMap(),
    )
    /** The size the user picked per family; missing means the default. */
    val chosen: StateFlow<Map<String, Tier>> = _chosen

    fun choose(family: String, tier: Tier) {
        prefs.edit().putString("tier_$family", tier.name).apply()
        _chosen.update { it + (family to tier) }
    }

    private fun installed(pack: ModelPack) = _states.value[pack.id] == PackState.Installed

    fun packFor(task: com.eatscan.app.ScanTask) = catalog.packFor(task, _chosen.value, ::installed)

    fun inUse(family: List<ModelPack>) = catalog.inUse(family, _chosen.value, ::installed)

    /** Pick a size; one not on the device starts downloading and takes over when ready. */
    fun pick(pack: ModelPack) {
        choose(pack.family, pack.tier)
        if (!installed(pack)) download(pack)
    }

    init {
        if (!prefs.getBoolean(DEFAULTS_FETCHED, false)) {
            prefs.edit().putBoolean(DEFAULTS_FETCHED, true).apply()
            catalog.defaultPacks.filter { _states.value[it.id] == PackState.NotInstalled }.forEach(::download)
        }
    }

    fun packDir(pack: ModelPack) = store.dir(pack)

    private fun set(pack: ModelPack, state: PackState) = _states.update { it + (pack.id to state) }

    fun download(pack: ModelPack) {
        if (jobs[pack.id]?.isActive == true) return
        set(pack, PackState.Downloading(0f))
        jobs[pack.id] = viewModelScope.launch {
            try {
                store.download(pack) { set(pack, PackState.Downloading(it)) }
                set(pack, PackState.Installed)
            } catch (e: DownloadException) {
                set(pack, PackState.Failed(e.error))
            } finally {
                jobs.remove(pack.id)
            }
        }
    }

    fun cancel(pack: ModelPack) {
        jobs.remove(pack.id)?.cancel()
        store.delete(pack)
        set(pack, PackState.NotInstalled)
    }

    fun delete(pack: ModelPack) = cancel(pack)

    private companion object {
        /** Defaults download once, on first launch, so a model the user removed stays removed. */
        const val DEFAULTS_FETCHED = "defaults_fetched"
    }
}
