package com.eatscan.app.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.rounded.CenterFocusWeak
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.TextFields
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.eatscan.app.models.DownloadError
import com.eatscan.app.models.ModelPack
import com.eatscan.app.models.PackKind
import com.eatscan.app.models.PackState
import com.eatscan.app.models.Tier
import com.eatscan.app.models.formatSize

internal fun DownloadError.message() = when (this) {
    DownloadError.NETWORK -> "No connection"
    DownloadError.CHECK_FAILED -> "Bad file"
    DownloadError.NO_SPACE -> "No space"
}

private val PackKind.icon get() = when (this) {
    PackKind.TEXT -> Icons.Rounded.TextFields
    PackKind.FOOD -> Icons.Rounded.CenterFocusWeak
}

private val Tier.label get() = when (this) {
    Tier.SMALL -> "Small"
    Tier.MEDIUM -> "Medium"
}

/** One model family: name and tasks on top, then each size with what it offers and its own control. */
@Composable
fun ModelCard(
    sizes: List<ModelPack>,
    inUse: ModelPack,
    states: Map<String, PackState>,
    onPick: (ModelPack) -> Unit,
    onCancel: (ModelPack) -> Unit,
    onDelete: (ModelPack) -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    var open by rememberSaveable(inUse.family) { mutableStateOf(false) }
    val turn by animateFloatAsState(if (open) 180f else 0f, tween(220), label = "chevron")
    Column {
        Row(
            Modifier.fillMaxWidth().clickable { open = !open }.padding(start = 16.dp, end = 12.dp, top = 16.dp, bottom = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconBadge(inUse.kind.icon, colors.tertiaryContainer, colors.onTertiaryContainer, 44)
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(inUse.name, style = MaterialTheme.typography.titleMedium)
                Text(
                    inUse.tasks.joinToString(" · ") { it.title },
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            Icon(Icons.Rounded.ExpandMore, if (open) "Less" else "More", Modifier.rotate(turn), tint = colors.onSurfaceVariant)
        }
        AnimatedVisibility(open, enter = fadeIn() + expandVertically(), exit = fadeOut() + shrinkVertically()) {
            ModelDetails(inUse)
        }
        Column(Modifier.padding(start = 8.dp, end = 8.dp, bottom = 8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            sizes.forEach { pack ->
                SizeOption(
                    pack,
                    states[pack.id] ?: PackState.NotInstalled,
                    inUse = pack.id == inUse.id,
                    onPick = { onPick(pack) },
                    onCancel = { onCancel(pack) },
                    onDelete = { onDelete(pack) },
                )
            }
        }
    }
}

/** One size: a radio dot for in use, its size and perk, and a control for download, cancel, remove or retry. */
@Composable
private fun SizeOption(
    pack: ModelPack,
    state: PackState,
    inUse: Boolean,
    onPick: () -> Unit,
    onCancel: () -> Unit,
    onDelete: () -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    val fill by animateColorAsState(if (inUse) colors.secondaryContainer else colors.surfaceContainerLow, tween(250), label = "option")
    Column(Modifier.clip(RoundedCornerShape(18.dp)).background(fill).clickable(onClick = onPick)) {
        Row(Modifier.padding(start = 14.dp, end = 4.dp, top = 8.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(20.dp).clip(CircleShape)
                    .border(2.dp, if (inUse) colors.primary else colors.outline, CircleShape),
                Alignment.Center,
            ) {
                if (inUse) Box(Modifier.size(10.dp).clip(CircleShape).background(colors.primary))
            }
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("${pack.tier.label} · ${formatSize(pack.size)}", style = MaterialTheme.typography.titleSmall)
                    if (inUse) {
                        Spacer(Modifier.width(8.dp))
                        Text(
                            "In use",
                            style = MaterialTheme.typography.labelSmall,
                            color = colors.onPrimary,
                            modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(colors.primary).padding(horizontal = 6.dp, vertical = 2.dp),
                        )
                    }
                }
                val failed = state as? PackState.Failed
                Text(
                    failed?.error?.message() ?: pack.perk,
                    style = MaterialTheme.typography.bodySmall,
                    color = if (failed != null) colors.error else colors.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            // The size in use has no remove button: its tag already says what it is.
            if (!(inUse && state == PackState.Installed)) PackControl(state, onDownload = onPick, onCancel = onCancel, onDelete = onDelete)
            else Spacer(Modifier.size(48.dp))
        }
        val downloading = state as? PackState.Downloading
        AnimatedVisibility(downloading != null) {
            val progress by animateFloatAsState(downloading?.progress ?: 1f, tween(250), label = "bar")
            LinearProgressIndicator(progress = { progress }, Modifier.fillMaxWidth().height(3.dp))
        }
    }
}

@Composable
private fun PackControl(state: PackState, onDownload: () -> Unit, onCancel: () -> Unit, onDelete: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    AnimatedContent(
        targetState = state,
        contentKey = { it::class },
        transitionSpec = { (fadeIn(tween(200)) + scaleIn(tween(200), 0.8f)) togetherWith (fadeOut(tween(120)) + scaleOut(tween(120), 0.8f)) },
        contentAlignment = Alignment.Center,
        label = "model-control",
    ) { current ->
        when (current) {
            PackState.NotInstalled -> FilledTonalIconButton(onClick = onDownload) { Icon(Icons.Rounded.Download, "Download") }
            is PackState.Downloading -> {
                val progress by animateFloatAsState(current.progress, tween(250), label = "ring")
                IconButton(onClick = onCancel) {
                    CircularProgressIndicator(progress = { progress }, Modifier.size(34.dp), strokeWidth = 3.dp)
                    Icon(Icons.Rounded.Close, "Cancel", Modifier.size(16.dp))
                }
            }
            PackState.Installed -> IconButton(onClick = onDelete) { Icon(Icons.Rounded.DeleteOutline, "Remove", tint = colors.onSurfaceVariant) }
            is PackState.Failed -> FilledTonalIconButton(onClick = onDownload) { Icon(Icons.Rounded.Refresh, "Retry") }
        }
    }
}

/** Where it runs and its license, for those who want them. */
@Composable
private fun ModelDetails(pack: ModelPack) {
    Column(
        Modifier.padding(start = 16.dp, end = 16.dp, bottom = 12.dp).fillMaxWidth()
            .clip(RoundedCornerShape(14.dp)).background(MaterialTheme.colorScheme.surfaceContainer).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Fact("Runs", "On device, offline")
        Fact("License", pack.license)
    }
}

@Composable
private fun Fact(label: String, value: String) {
    Row {
        Text(label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.width(64.dp))
        Text(value, style = MaterialTheme.typography.bodySmall)
    }
}
