package com.eatscan.app.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.TextFields
import androidx.compose.material.icons.rounded.CenterFocusWeak
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.eatscan.app.models.DownloadError
import com.eatscan.app.models.ModelPack
import com.eatscan.app.models.PackKind
import com.eatscan.app.models.PackState
import com.eatscan.app.models.formatSize
import com.eatscan.app.ui.theme.accentFor

internal fun DownloadError.message() = when (this) {
    DownloadError.NETWORK -> "No connection"
    DownloadError.CHECK_FAILED -> "Bad file"
    DownloadError.NO_SPACE -> "No space"
}

private val PackKind.icon get() = when (this) {
    PackKind.TEXT -> Icons.Rounded.TextFields
    PackKind.FOOD -> Icons.Rounded.CenterFocusWeak
}

/** One model in the Models list: what it is, which tasks use it, and one control for its state. */
@Composable
fun ModelRow(
    pack: ModelPack,
    state: PackState,
    isDefault: Boolean,
    onDownload: () -> Unit,
    onCancel: () -> Unit,
    onDelete: () -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    Column {
        Row(Modifier.padding(start = 16.dp, end = 8.dp, top = 14.dp, bottom = 14.dp), verticalAlignment = Alignment.CenterVertically) {
            IconBadge(pack.kind.icon, colors.tertiaryContainer, colors.onTertiaryContainer, 44)
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        pack.name,
                        style = MaterialTheme.typography.titleMedium,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false),
                    )
                    if (isDefault) {
                        Spacer(Modifier.width(8.dp))
                        Text(
                            "Default",
                            style = MaterialTheme.typography.labelSmall,
                            color = colors.onSecondaryContainer,
                            modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(colors.secondaryContainer)
                                .padding(horizontal = 6.dp, vertical = 2.dp),
                        )
                    }
                }
                val failed = state as? PackState.Failed
                Text(
                    failed?.error?.message() ?: "${formatSize(pack.size)} · ${pack.license}",
                    style = MaterialTheme.typography.bodySmall,
                    color = if (failed != null) colors.error else colors.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    pack.tasks.forEach { task ->
                        val accent = accentFor(task.ordinal)
                        Box(Modifier.size(22.dp).clip(CircleShape).background(accent.container), Alignment.Center) {
                            Icon(task.icon, task.title, Modifier.size(13.dp), tint = accent.content)
                        }
                    }
                }
            }
            AnimatedContent(
                targetState = state,
                contentKey = { it::class },
                transitionSpec = { (fadeIn(tween(200)) + scaleIn(tween(200), 0.8f)) togetherWith (fadeOut(tween(120)) + scaleOut(tween(120), 0.8f)) },
                contentAlignment = Alignment.Center,
                label = "model-control",
            ) { current ->
                when (current) {
                    PackState.NotInstalled -> FilledTonalIconButton(onClick = onDownload) {
                        Icon(Icons.Rounded.Download, "Download")
                    }
                    is PackState.Downloading -> {
                        val progress by animateFloatAsState(current.progress, tween(250), label = "ring")
                        IconButton(onClick = onCancel) {
                            CircularProgressIndicator(progress = { progress }, Modifier.size(34.dp), strokeWidth = 3.dp)
                            Icon(Icons.Rounded.Close, "Cancel", Modifier.size(16.dp))
                        }
                    }
                    PackState.Installed -> Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.CheckCircle, "Ready", tint = colors.primary)
                        IconButton(onClick = onDelete) {
                            Icon(Icons.Rounded.DeleteOutline, "Remove", tint = colors.onSurfaceVariant)
                        }
                    }
                    is PackState.Failed -> FilledTonalIconButton(onClick = onDownload) {
                        Icon(Icons.Rounded.Refresh, "Retry")
                    }
                }
            }
        }
        val downloading = state as? PackState.Downloading
        AnimatedVisibility(downloading != null) {
            val progress by animateFloatAsState(downloading?.progress ?: 1f, tween(250), label = "bar")
            LinearProgressIndicator(progress = { progress }, Modifier.fillMaxWidth().height(3.dp))
        }
    }
}
