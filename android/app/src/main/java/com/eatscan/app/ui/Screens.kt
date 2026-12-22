package com.eatscan.app.ui

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.eatscan.app.ScanTask
import com.eatscan.app.models.ModelsViewModel
import com.eatscan.app.models.PackState
import com.eatscan.app.ui.components.AppPage
import com.eatscan.app.ui.components.PackCard

private fun listPadding(padding: PaddingValues) = PaddingValues(
    start = 20.dp, end = 20.dp,
    top = padding.calculateTopPadding(),
    bottom = padding.calculateBottomPadding() + 24.dp,
)

@Composable
fun TaskScreen(task: ScanTask, models: ModelsViewModel, onBack: () -> Unit) = AppPage(task.title, onBack) { padding ->
    val states by models.states.collectAsState()
    val pack = models.catalog.packFor(task)
    val ready = pack != null && states[pack.id] == PackState.Installed
    LazyColumn(contentPadding = listPadding(padding), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item { Step(1, "Get the model", done = ready) }
        if (pack != null) {
            item {
                PackCard(
                    pack,
                    states[pack.id] ?: PackState.NotInstalled,
                    onDownload = { models.download(pack) },
                    onCancel = { models.cancel(pack) },
                    onDelete = { models.delete(pack) },
                )
            }
        }
        item { Step(2, "Take a photo", done = false, enabled = ready) }
        item { Step(3, "See the result", done = false, enabled = false) }
    }
}

@Composable
private fun Step(number: Int, label: String, done: Boolean, enabled: Boolean = true) {
    val colors = MaterialTheme.colorScheme
    val badge by animateColorAsState(
        when {
            done -> colors.primary
            enabled -> colors.primaryContainer
            else -> colors.surfaceContainer
        },
        label = "step",
    )
    val text = if (enabled || done) colors.onSurface else colors.onSurfaceVariant.copy(alpha = 0.6f)
    Row(verticalAlignment = Alignment.CenterVertically) {
        Surface(shape = CircleShape, color = badge, modifier = Modifier.size(32.dp)) {
            Box(contentAlignment = Alignment.Center) {
                if (done) {
                    Icon(Icons.Rounded.Check, null, tint = colors.onPrimary, modifier = Modifier.size(18.dp))
                } else {
                    Text("$number", style = MaterialTheme.typography.labelLarge, color = text)
                }
            }
        }
        Spacer(Modifier.width(12.dp))
        Text(label, style = MaterialTheme.typography.titleMedium, color = text)
    }
}

@Composable
fun ModelsScreen(models: ModelsViewModel, onBack: () -> Unit) = AppPage("Models", onBack) { padding ->
    val states by models.states.collectAsState()
    LazyColumn(contentPadding = listPadding(padding), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Text(
                "Models run on your phone, so scans work offline.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        items(models.catalog.packs, key = { it.id }) { pack ->
            PackCard(
                pack,
                states[pack.id] ?: PackState.NotInstalled,
                onDownload = { models.download(pack) },
                onCancel = { models.cancel(pack) },
                onDelete = { models.delete(pack) },
            )
        }
    }
}
