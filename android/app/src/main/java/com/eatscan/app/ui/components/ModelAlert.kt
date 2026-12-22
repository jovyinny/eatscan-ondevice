package com.eatscan.app.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.eatscan.app.models.PackState
import com.eatscan.app.ui.theme.accentFor

/** Shown in a task when its model isn't ready: missing, downloading or failed. */
@Composable
fun ModelAlert(state: PackState, onGet: () -> Unit) {
    val amber = accentFor(1)
    Card(
        shape = MaterialTheme.shapes.medium,
        colors = CardDefaults.cardColors(containerColor = amber.container.copy(alpha = 0.5f)),
        modifier = Modifier.fillMaxWidth(),
    ) {
        AnimatedContent(
            targetState = state,
            contentKey = { it::class },
            transitionSpec = { fadeIn(tween(MOTION_MS)) togetherWith fadeOut(tween(MOTION_MS / 2)) },
            label = "model-alert",
        ) { current ->
            Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                when (current) {
                    is PackState.Downloading -> {
                        val progress by animateFloatAsState(current.progress, tween(250), label = "progress")
                        Column(Modifier.weight(1f).padding(horizontal = 4.dp)) {
                            Text("Getting model · ${(progress * 100).toInt()}%", style = MaterialTheme.typography.titleSmall)
                            Spacer(Modifier.height(8.dp))
                            LinearProgressIndicator(progress = { progress }, modifier = Modifier.fillMaxWidth())
                        }
                    }
                    is PackState.Failed -> {
                        Mascot(Mood.OFFLINE, size = 44.dp)
                        Spacer(Modifier.width(8.dp))
                        Text(current.error.message(), style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                        FilledTonalButton(onClick = onGet) { Text("Retry") }
                    }
                    else -> {
                        IconBadge(Icons.Rounded.WarningAmber, amber.container, amber.content, size = 40)
                        Spacer(Modifier.width(12.dp))
                        Text("No model", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                        FilledTonalButton(onClick = onGet) { Text("Get") }
                    }
                }
            }
        }
    }
}
