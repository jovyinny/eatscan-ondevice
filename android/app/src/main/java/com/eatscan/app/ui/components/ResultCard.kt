package com.eatscan.app.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.eatscan.app.models.CheckedPhoto
import com.eatscan.app.scan.ExpiryStatus
import com.eatscan.app.scan.ScanOutput
import com.eatscan.app.ui.theme.accentFor
import java.time.format.DateTimeFormatter

private val DATE = DateTimeFormatter.ofPattern("d MMM yyyy")

val ExpiryStatus.mood get() = when (this) {
    ExpiryStatus.GOOD -> Mood.SUCCESS
    ExpiryStatus.SOON -> Mood.ESTIMATE
    ExpiryStatus.EXPIRED -> Mood.ALERT
    ExpiryStatus.NOT_FOUND -> Mood.NOT_FOUND
}

/** The answer, big and first, then the evidence: date lines, agreement, and the text read. */
@Composable
fun ResultCard(photo: CheckedPhoto, output: ScanOutput?, modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    val expiry = output?.expiry
    val mood = when {
        output == null -> Mood.SCANNING
        expiry != null -> expiry.status.mood
        output.lines.isEmpty() -> Mood.NOT_FOUND
        else -> Mood.SUCCESS
    }
    val (headline, sub) = when {
        output == null -> "Reading" to ""
        expiry == null -> if (output.lines.isEmpty()) "Nothing found" to "Move closer" else "Text read" to "${output.lines.size} lines"
        expiry.status == ExpiryStatus.NOT_FOUND -> "No date found" to "Move closer"
        expiry.status == ExpiryStatus.EXPIRED -> "Expired" to "${-expiry.daysLeft!!} days ago"
        expiry.daysLeft == 0L -> "Use today" to ""
        else -> "${expiry.daysLeft} days left" to ""
    }
    val tone = when (expiry?.status) {
        ExpiryStatus.EXPIRED -> colors.errorContainer to colors.onErrorContainer
        ExpiryStatus.SOON -> accentFor(1).container to accentFor(1).content
        ExpiryStatus.GOOD -> colors.primaryContainer to colors.onPrimaryContainer
        else -> colors.surfaceContainer to colors.onSurface
    }
    var showText by remember { mutableStateOf(false) }

    Card(
        shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(containerColor = colors.surfaceContainerLow),
        modifier = modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Image(
                    photo.bitmap.asImageBitmap(), null, contentScale = ContentScale.Crop,
                    modifier = Modifier.size(64.dp).clip(MaterialTheme.shapes.medium),
                )
                Spacer(Modifier.weight(1f))
                Mascot(mood, size = 88.dp)
            }
            Box(Modifier.clip(RoundedCornerShape(20.dp)).background(tone.first).padding(horizontal = 18.dp, vertical = 14.dp).fillMaxWidth()) {
                Column {
                    Text(headline, style = MaterialTheme.typography.headlineMedium, color = tone.second)
                    if (sub.isNotEmpty()) Text(sub, style = MaterialTheme.typography.bodyLarge, color = tone.second.copy(alpha = 0.8f))
                }
            }
            if (expiry?.expiry != null) {
                Fact("Best before", DATE.format(expiry.expiry))
                expiry.made?.let { Fact("Made", DATE.format(it)) }
                if (expiry.agree > 1) Fact("Found", "${expiry.agree}×")
            }
            if (output != null && output.lines.isNotEmpty()) {
                val turn by animateFloatAsState(if (showText) 180f else 0f, tween(220), label = "chevron")
                Row(
                    Modifier.fillMaxWidth().clip(MaterialTheme.shapes.small).clickable { showText = !showText }.padding(vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Text", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                    Icon(Icons.Rounded.ExpandMore, null, Modifier.rotate(turn))
                }
                AnimatedVisibility(showText || expiry == null, Modifier.weight(1f, fill = false)) {
                    Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        output.lines.forEach { line ->
                            Text(
                                line.text,
                                style = MaterialTheme.typography.bodyMedium,
                                color = if (line.confidence < 0.8f) colors.onSurfaceVariant else colors.onSurface,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun Fact(label: String, value: String) {
    Row(Modifier.fillMaxWidth()) {
        Text(label, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.weight(1f))
        Text(value, style = MaterialTheme.typography.titleMedium)
    }
}
