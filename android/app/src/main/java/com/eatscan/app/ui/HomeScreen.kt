package com.eatscan.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.material3.CircularProgressIndicator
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
import com.eatscan.app.BuildConfig
import com.eatscan.app.R
import com.eatscan.app.ScanTask
import com.eatscan.app.models.ModelsViewModel
import com.eatscan.app.models.PackState
import com.eatscan.app.ui.components.IconBadge
import com.eatscan.app.ui.components.Mascot
import com.eatscan.app.ui.components.Mood
import com.eatscan.app.ui.components.shared
import com.eatscan.app.ui.theme.accentFor
import com.eatscan.app.ui.components.label
import com.eatscan.app.ui.theme.ThemeMode
import com.eatscan.app.ui.theme.LocalThemeChoice
import androidx.compose.material3.IconButton
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.BrightnessAuto

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    models: ModelsViewModel,
    onTask: (ScanTask) -> Unit,
    onModels: () -> Unit,
    onStates: () -> Unit,
) {
    var shown by rememberSaveable { mutableStateOf(false) }
    LaunchedEffect(Unit) { shown = true }
    val colors = MaterialTheme.colorScheme
    val states by models.states.collectAsState()
    // A model counts as ready when any of its sizes is on the device.
    val families = models.catalog.families
    val ready = families.count { f -> f.any { states[it.id] == PackState.Installed } }
    val busy = states.values.any { it is PackState.Downloading }
    val chosen by models.chosen.collectAsState()
    // Which size each model runs on, so the card says more than a count.
    val sizes = remember(states, chosen) {
        families.mapNotNull { f -> models.inUse(f).takeIf { states[it.id] == PackState.Installed }?.let { "${it.name}: ${it.tier.label}" } }
            .joinToString("  ·  ")
    }
    val scroll = TopAppBarDefaults.pinnedScrollBehavior()

    Scaffold(
        modifier = Modifier.nestedScroll(scroll.nestedScrollConnection),
        topBar = {
            TopAppBar(
                title = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = if (BuildConfig.DEBUG) Modifier.clickable(onClick = onStates) else Modifier,
                    ) {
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
                actions = {
                    // One tap cycles phone, light and dark; the icon shows the current choice.
                    val theme = LocalThemeChoice.current
                    IconButton(onClick = { theme.set(theme.mode.next) }) {
                        Icon(
                            when (theme.mode) {
                                ThemeMode.SYSTEM -> Icons.Rounded.BrightnessAuto
                                ThemeMode.LIGHT -> Icons.Rounded.LightMode
                                ThemeMode.DARK -> Icons.Rounded.DarkMode
                            },
                            contentDescription = when (theme.mode) {
                                ThemeMode.SYSTEM -> "Theme: phone"
                                ThemeMode.LIGHT -> "Theme: light"
                                ThemeMode.DARK -> "Theme: dark"
                            },
                        )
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
                    Row(Modifier.padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("Scan", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.weight(1f))
                        Mascot(Mood.HELLO, size = 84.dp)
                    }
                }
            }
            ScanTask.entries.chunked(2).forEachIndexed { row, pair ->
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        pair.forEach { task ->
                            val (container, onContainer) = accentFor(task.ordinal)
                            Reveal(shown, row + 1, Modifier.weight(1f)) {
                                TaskTile(task, container, onContainer) { onTask(task) }
                            }
                        }
                        if (pair.size == 1) Spacer(Modifier.weight(1f))
                    }
                }
            }
            item {
                Reveal(shown, 4) { OfflineCard(ready, families.size, sizes, busy, onModels) }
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
        Column(Modifier.padding(14.dp)) {
            Row(verticalAlignment = Alignment.Top) {
                IconBadge(task.icon, container, onContainer, size = 40, modifier = Modifier.shared("icon-${task.name}"))
                Spacer(Modifier.weight(1f))
                Image(painterResource(task.illustration), contentDescription = null, modifier = Modifier.height(56.dp))
            }
            Spacer(Modifier.height(10.dp))
            Text(task.title, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(
                task.oneLiner,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun OfflineCard(ready: Int, total: Int, sizes: String, busy: Boolean, onModels: () -> Unit) {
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
                    when {
                        allReady -> "Offline ready"
                        busy -> "Getting models"
                        else -> "No model yet"
                    },
                    style = MaterialTheme.typography.titleSmall,
                )
                Text(if (allReady) sizes else "$ready/$total", style = MaterialTheme.typography.bodySmall, color = colors.onSurfaceVariant)
            }
            if (busy) CircularProgressIndicator(Modifier.size(24.dp), strokeWidth = 3.dp)
            else if (!allReady) FilledTonalButton(onClick = onModels) { Text("Get") }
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
