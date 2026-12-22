package com.eatscan.app.ui

import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.eatscan.app.R
import com.eatscan.app.ScanTask
import com.eatscan.app.models.ModelsViewModel
import com.eatscan.app.models.PackState
import com.eatscan.app.ui.components.AppPage
import com.eatscan.app.ui.components.FlowStrip
import com.eatscan.app.ui.components.Hero
import com.eatscan.app.ui.components.IconBadge
import com.eatscan.app.ui.components.ModelAlert
import com.eatscan.app.ui.components.ModelRow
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
    val states by models.states.collectAsState()
    val (container, onContainer) = accentFor(task.ordinal)
    val pack = models.catalog.packFor(task)
    val packState = pack?.let { states[it.id] } ?: PackState.NotInstalled
    val ready = packState == PackState.Installed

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
        item { FlowStrip() }
        item {
            Column {
                StepItem(1, "Get model", if (ready) StepState.DONE else StepState.CURRENT) {
                    AnimatedVisibility(
                        visible = !ready,
                        enter = fadeIn() + expandVertically(),
                        exit = fadeOut() + shrinkVertically(),
                    ) {
                        ModelAlert(packState, onGet = { pack?.let(models::download) })
                    }
                }
                StepItem(2, "Take a photo", if (ready) StepState.CURRENT else StepState.LOCKED) {
                    Button(onClick = {}, enabled = ready, modifier = Modifier.fillMaxWidth()) {
                        Icon(Icons.Rounded.CameraAlt, null, Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Camera")
                    }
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
