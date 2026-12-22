package com.eatscan.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.eatscan.app.ScanTask
import com.eatscan.app.ui.components.ActionCard
import com.eatscan.app.ui.components.AppPage

@Composable
fun HomeScreen(onTask: (ScanTask) -> Unit, onModels: () -> Unit) {
    var shown by rememberSaveable { mutableStateOf(false) }
    LaunchedEffect(Unit) { shown = true }
    val colors = MaterialTheme.colorScheme
    val accents = listOf(
        colors.primaryContainer to colors.onPrimaryContainer,
        colors.secondaryContainer to colors.onSecondaryContainer,
    )
    AppPage("EatScan") { padding ->
        LazyColumn(
            contentPadding = PaddingValues(
                start = 20.dp, end = 20.dp,
                top = padding.calculateTopPadding(),
                bottom = padding.calculateBottomPadding() + 24.dp,
            ),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                Text(
                    "What do you want to scan?",
                    style = MaterialTheme.typography.titleMedium,
                    color = colors.onSurfaceVariant,
                )
                Spacer(Modifier.height(4.dp))
            }
            itemsIndexed(ScanTask.entries) { index, task ->
                val (container, onContainer) = accents[index % accents.size]
                Reveal(shown, index) {
                    ActionCard(task.title, task.oneLiner, task.icon, container, onContainer) { onTask(task) }
                }
            }
            item {
                Reveal(shown, ScanTask.entries.size) {
                    ActionCard(
                        "Models",
                        "Download or remove what runs on your phone",
                        Icons.Rounded.Download,
                        colors.tertiaryContainer,
                        colors.onTertiaryContainer,
                        onModels,
                    )
                }
            }
        }
    }
}

@Composable
private fun Reveal(visible: Boolean, index: Int, content: @Composable () -> Unit) {
    AnimatedVisibility(
        visible = visible,
        enter = fadeIn(tween(300, delayMillis = 60 * index)) +
            slideInVertically(tween(300, delayMillis = 60 * index)) { it / 4 },
    ) { content() }
}
