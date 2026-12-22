package com.eatscan.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.platform.LocalContext
import com.eatscan.app.scan.ExpiryRules
import com.eatscan.app.scan.ScanOutput
import com.eatscan.app.scan.reads
import com.eatscan.app.scan.runScan
import com.eatscan.app.ui.components.ResultCard
import com.eatscan.app.ui.components.STAGE_RESULT
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.Image
import androidx.compose.ui.res.painterResource
import com.eatscan.app.models.formatSize
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.eatscan.app.R
import com.eatscan.app.ScanTask
import com.eatscan.app.models.ModelsViewModel
import com.eatscan.app.models.PackState
import com.eatscan.app.ui.components.AppPage
import com.eatscan.app.ui.components.FlowLive
import com.eatscan.app.ui.components.FlowStrip
import com.eatscan.app.ui.components.Mood
import com.eatscan.app.ui.components.STAGE_CHECK
import com.eatscan.app.ui.components.mood
import com.eatscan.app.ui.components.Hero
import com.eatscan.app.ui.components.IconBadge
import com.eatscan.app.ui.components.ModelAlert
import com.eatscan.app.ui.components.ModelRow
import com.eatscan.app.ui.components.PhotoState
import com.eatscan.app.ui.components.PhotoStep
import com.eatscan.app.ui.components.StepItem
import com.eatscan.app.ui.components.StepState
import com.eatscan.app.ui.components.shared
import com.eatscan.app.ui.theme.accentFor

private fun listPadding(padding: PaddingValues) = PaddingValues(
    start = 20.dp, end = 20.dp,
    top = padding.calculateTopPadding(),
    bottom = padding.calculateBottomPadding() + 24.dp,
)

@Composable
fun TaskScreen(task: ScanTask, models: ModelsViewModel, onBack: () -> Unit) = AppPage(task.title, onBack) { padding ->
    val context = LocalContext.current
    val states by models.states.collectAsState()
    val pack = models.catalog.packFor(task)
    val packState = pack?.let { states[it.id] } ?: PackState.NotInstalled
    val ready = packState == PackState.Installed
    val expiryRules = remember { ExpiryRules.parse(context.assets.open("expiry.json").bufferedReader().readText()) }
    var photo by remember { mutableStateOf<PhotoState>(PhotoState.Empty) }
    var output by remember { mutableStateOf<ScanOutput?>(null) }
    val good = (photo as? PhotoState.Checked)?.photo?.takeIf { it.quality.usable }

    // A good photo goes straight to reading; a new photo clears the old answer.
    LaunchedEffect(good) {
        output = null
        if (good != null && pack != null && task.reads) {
            output = runCatching { runScan(task, models.packDir(pack), good.bitmap, expiryRules) }
                .getOrElse { ScanOutput(emptyList(), null) }
        }
    }

    val live = when {
        good != null && output == null -> FlowLive(STAGE_CHECK, Mood.SCANNING)
        output != null -> FlowLive(STAGE_RESULT, output?.expiry?.status?.mood ?: Mood.SUCCESS)
        else -> when (val p = photo) {
            PhotoState.Empty -> null
            PhotoState.Checking -> FlowLive(STAGE_CHECK, Mood.SCANNING)
            is PhotoState.Checked -> p.photo.quality.retake?.let { FlowLive(STAGE_CHECK, it.mood) }
        }
    }

    AnimatedContent(
        targetState = good != null && task.reads,
        transitionSpec = { (fadeIn(tween(300)) + slideInVertically { it / 8 }) togetherWith fadeOut(tween(150)) },
        label = "result-mode",
    ) { resultMode ->
        if (resultMode && good != null) {
            // One screen, no scrolling: live flow on top, the answer fills the middle, next photo at the bottom.
            Column(
                Modifier.fillMaxSize().padding(listPadding(padding)),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                FlowStrip(live = live)
                ResultCard(good, output, Modifier.weight(1f, fill = false))
                Spacer(Modifier.weight(0.001f))
                PhotoStep(enabled = true, state = photo, onState = { photo = it }, showCard = false)
            }
        } else {
            SetupList(task, padding, ready, packState, photo, live, onGet = { pack?.let(models::download) }) { photo = it }
        }
    }
}

@Composable
private fun SetupList(
    task: ScanTask,
    padding: PaddingValues,
    ready: Boolean,
    packState: PackState,
    photo: PhotoState,
    live: FlowLive?,
    onGet: () -> Unit,
    onPhoto: (PhotoState) -> Unit,
) {
    val (container, onContainer) = accentFor(task.ordinal)
    LazyColumn(contentPadding = listPadding(padding), verticalArrangement = Arrangement.spacedBy(24.dp)) {
        item {
            Box {
                Hero(task.illustration, container, Modifier.padding(bottom = 26.dp))
                IconBadge(
                    task.icon, container, onContainer, size = 56,
                    modifier = Modifier.align(Alignment.BottomStart).offset(x = 20.dp).shared("icon-${task.name}"),
                )
            }
        }
        item { FlowStrip(live = live) }
        item {
            Column {
                StepItem(1, "AI checks", if (ready) StepState.DONE else StepState.CURRENT) {
                    AnimatedVisibility(
                        visible = !ready,
                        enter = fadeIn() + expandVertically(),
                        exit = fadeOut() + shrinkVertically(),
                    ) {
                        ModelAlert(packState, onGet = onGet)
                    }
                }
                StepItem(2, "Photo", if (ready) StepState.CURRENT else StepState.LOCKED) {
                    PhotoStep(ready, photo, onPhoto)
                }
                StepItem(3, "Result", StepState.LOCKED, isLast = true)
            }
        }
    }
}

@Composable
fun ModelsScreen(models: ModelsViewModel) = AppPage("Models") { padding ->
    val states by models.states.collectAsState()
    val packs = models.catalog.packs
    val installed = packs.filter { states[it.id] == PackState.Installed }
    LazyColumn(contentPadding = listPadding(padding), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item { StorageSummary(installed.size, packs.size, installed.sumOf { it.size }) }
        item {
            Card(
                shape = MaterialTheme.shapes.large,
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
            ) {
                packs.forEachIndexed { index, pack ->
                    if (index > 0) HorizontalDivider(Modifier.padding(start = 74.dp), color = MaterialTheme.colorScheme.surfaceContainer)
                    ModelRow(
                        pack,
                        states[pack.id] ?: PackState.NotInstalled,
                        isDefault = models.catalog.isDefault(pack),
                        onDownload = { models.download(pack) },
                        onCancel = { models.cancel(pack) },
                        onDelete = { models.delete(pack) },
                    )
                }
            }
        }
    }
}

@Composable
private fun StorageSummary(ready: Int, total: Int, bytes: Long) {
    val colors = MaterialTheme.colorScheme
    Card(
        shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(containerColor = colors.tertiaryContainer.copy(alpha = 0.55f)),
    ) {
        Row(Modifier.padding(start = 20.dp, end = 12.dp, top = 12.dp, bottom = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text("$ready/$total ready", style = MaterialTheme.typography.titleMedium)
                Text("${formatSize(bytes)} on device", style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
            }
            Image(painterResource(R.drawable.ill_models), null, Modifier.height(72.dp))
        }
    }
}
