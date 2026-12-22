package com.eatscan.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CloudDownload
import androidx.compose.material.icons.rounded.OfflineBolt
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.res.colorResource
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.eatscan.app.R
import com.eatscan.app.ScanTask
import com.eatscan.app.models.ModelsViewModel
import com.eatscan.app.models.PackState
import com.eatscan.app.ui.components.IconBadge
import com.eatscan.app.ui.components.shared
import com.eatscan.app.ui.theme.accentFor

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(models: ModelsViewModel, onTask: (ScanTask) -> Unit, onModels: () -> Unit) {
    var shown by rememberSaveable { mutableStateOf(false) }
    LaunchedEffect(Unit) { shown = true }
    val colors = MaterialTheme.colorScheme
    val states by models.states.collectAsState()
    val ready = states.values.count { it == PackState.Installed }
    val scroll = TopAppBarDefaults.pinnedScrollBehavior()

    Scaffold(
        modifier = Modifier.nestedScroll(scroll.nestedScrollConnection),
        topBar = {
            TopAppBar(
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Image(
                            painterResource(R.drawable.ic_logo),
                            contentDescription = null,
                            modifier = Modifier
                                .size(34.dp)
                                .clip(MaterialTheme.shapes.small)
                                .background(colorResource(R.color.brand)),
                        )
                        Spacer(Modifier.width(10.dp))
                        Text("EatScan", style = MaterialTheme.typography.titleLarge)
                    }
                },
                scrollBehavior = scroll,
            )
        },
    ) { padding ->
        LazyColumn(
            contentPadding = PaddingValues(
                start = 16.dp, end = 16.dp,
                top = padding.calculateTopPadding() + 8.dp,
                bottom = padding.calculateBottomPadding() + 24.dp,
            ),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item {
                Reveal(shown, 0) {
                    Column(Modifier.padding(horizontal = 4.dp)) {
                        Text("What are we scanning?", style = MaterialTheme.typography.headlineSmall)
                        Spacer(Modifier.height(4.dp))
                        Text(
                            "Point your camera at a label. Everything runs on your phone.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = colors.onSurfaceVariant,
                        )
                    }
                }
            }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    ScanTask.entries.forEachIndexed { index, task ->
                        val (container, onContainer) = accentFor(index)
                        Reveal(shown, index + 1, Modifier.weight(1f)) {
                            TaskTile(task, container, onContainer) { onTask(task) }
                        }
                    }
                }
            }
            item {
                Reveal(shown, 3) { OfflineCard(ready, models.catalog.packs.size, onModels) }
            }
        }
    }
}

@Composable
private fun TaskTile(task: ScanTask, container: Color, onContainer: Color, onClick: () -> Unit) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.96f else 1f, spring(), label = "press")
    Card(
        onClick = onClick,
        interactionSource = interaction,
        shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(containerColor = container.copy(alpha = 0.45f)),
        modifier = Modifier.fillMaxWidth().graphicsLayer { scaleX = scale; scaleY = scale },
    ) {
        Column(Modifier.padding(16.dp)) {
            IconBadge(task.icon, container, onContainer, size = 44, modifier = Modifier.shared("icon-${task.name}"))
            Image(
                painterResource(task.illustration),
                contentDescription = null,
                modifier = Modifier.fillMaxWidth().height(96.dp).padding(vertical = 8.dp),
            )
            Text(task.title, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(
                task.oneLiner,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 2,
                minLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun OfflineCard(ready: Int, total: Int, onModels: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val allReady = ready == total && total > 0
    Card(
        shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(containerColor = colors.surfaceContainerLow),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            IconBadge(
                if (allReady) Icons.Rounded.OfflineBolt else Icons.Rounded.CloudDownload,
                colors.tertiaryContainer, colors.onTertiaryContainer, size = 44,
            )
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text(
                    if (allReady) "Ready to scan offline" else "Get a model to start",
                    style = MaterialTheme.typography.titleSmall,
                )
                Text(
                    "$ready of $total downloaded",
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.onSurfaceVariant,
                )
            }
            if (!allReady) FilledTonalButton(onClick = onModels) { Text("Get") }
        }
    }
}

@Composable
private fun Reveal(visible: Boolean, index: Int, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    AnimatedVisibility(
        visible = visible,
        modifier = modifier,
        enter = fadeIn(tween(300, delayMillis = 60 * index)) +
            slideInVertically(tween(300, delayMillis = 60 * index)) { it / 5 },
    ) { content() }
}
