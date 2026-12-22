package com.eatscan.app.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material3.Card
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material.icons.rounded.CenterFocusWeak
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.FilledTonalButton
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.size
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
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import com.eatscan.app.models.CheckedPhoto
import com.eatscan.app.scan.ExpiryStatus
import com.eatscan.app.scan.Mark
import com.eatscan.app.scan.MarkKind
import com.eatscan.app.scan.ScanOutput
import com.eatscan.app.scan.TextLine
import com.eatscan.app.ui.theme.accentFor
import java.time.format.DateTimeFormatter

private val DATE = DateTimeFormatter.ofPattern("d MMM yyyy")

val ExpiryStatus.mood get() = when (this) {
    ExpiryStatus.GOOD -> Mood.SUCCESS
    ExpiryStatus.SOON -> Mood.ESTIMATE
    ExpiryStatus.EXPIRED -> Mood.ALERT
    ExpiryStatus.NOT_FOUND -> Mood.NOT_FOUND
}

private data class Tone(val fill: Color, val ink: Color)

@OptIn(ExperimentalMaterial3Api::class)
/** Photo with what we found boxed, then the answer, then the read text with the dates lit up. */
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
        expiry.daysLeft == 1L -> "1 day left" to ""
        else -> "${expiry.daysLeft} days left" to ""
    }
    val tone = when {
        output == null -> Tone(colors.surfaceContainer, colors.onSurfaceVariant)
        expiry?.status == ExpiryStatus.EXPIRED -> Tone(colors.errorContainer, colors.onErrorContainer)
        expiry?.status == ExpiryStatus.SOON -> accentFor(1).let { Tone(it.container, it.content) }
        expiry?.status == ExpiryStatus.GOOD -> Tone(colors.primaryContainer, colors.onPrimaryContainer)
        else -> Tone(colors.surfaceContainer, colors.onSurface)
    }
    val marks = expiry?.marks.orEmpty()
    // Two colours only: the status colour for what we found, neutral for the rest.
    val neutral = Tone(colors.surfaceContainerHighest, colors.onSurface)
    fun markTone(kind: MarkKind) = if (kind == MarkKind.EXPIRY) tone else neutral
    var sheet by remember { mutableStateOf(false) }
    val lines = output?.lines.orEmpty()

    Card(
        shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(containerColor = colors.surfaceContainerLow),
        modifier = modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(84.dp).clip(RoundedCornerShape(16.dp))) {
                    AnnotatedPhoto(photo, lines, marks, { markTone(it).ink }, dim = output != null, crop = true)
                }
                Spacer(Modifier.weight(1f))
                Mascot(mood, size = 76.dp)
            }
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(tone.fill).padding(horizontal = 18.dp, vertical = 12.dp),
            ) {
                Text(headline, style = MaterialTheme.typography.headlineMedium, color = tone.ink)
                if (output == null) {
                    LinearProgressIndicator(
                        Modifier.fillMaxWidth().padding(top = 10.dp).clip(RoundedCornerShape(2.dp)),
                        color = colors.primary,
                        trackColor = colors.primary.copy(alpha = 0.12f),
                    )
                }
                val detail = buildList {
                    if (sub.isNotEmpty()) add(sub)
                    expiry?.expiry?.let { add(DATE.format(it)) }
                }
                if (detail.isNotEmpty()) Text(detail.joinToString("  ·  "), style = MaterialTheme.typography.bodyMedium, color = tone.ink.copy(alpha = 0.8f))
            }
            FoundList(lines, marks, ::markTone)
            if (lines.isNotEmpty()) {
                FilledTonalButton(onClick = { sheet = true }, modifier = Modifier.fillMaxWidth()) {
                    Icon(Icons.Rounded.CenterFocusWeak, null, Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Details")
                }
            }
        }
    }

    if (sheet) {
        ModalBottomSheet(onDismissRequest = { sheet = false }, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)) {
            Column(
                Modifier.verticalScroll(rememberScrollState()).padding(start = 20.dp, end = 20.dp, bottom = 32.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp))) {
                    AnnotatedPhoto(photo, lines, marks, { markTone(it).ink }, dim = true, crop = false)
                }
                FoundList(lines, marks, ::markTone)
                Text("Text", style = MaterialTheme.typography.titleSmall)
                Column(
                    Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(colors.surfaceContainer).padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    lines.forEachIndexed { i, line -> MarkedLine(line, marks.filter { it.line == i }, ::markTone) }
                }
            }
        }
    }
}

@Composable
private fun FoundList(lines: List<TextLine>, marks: List<Mark>, toneFor: (MarkKind) -> Tone) {
    if (marks.isEmpty()) return
    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(horizontal = 4.dp)) {
        // One row per kind; the strongest reading leads, repeats show as a count.
        marks.groupBy { it.kind }.toSortedMap().forEach { (kind, ms) ->
            val m = ms.maxBy { it.end - it.start }
            FoundRow(lines[m.line].text.substring(m.start, m.end), kind, toneFor(kind), ms.size)
        }
    }
}

/** One detected item: a small kind chip, then the exact text it came from. */
@Composable
private fun FoundRow(text: String, kind: MarkKind, tone: Tone, count: Int) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
            when (kind) { MarkKind.EXPIRY -> "Expiry"; MarkKind.MADE -> "Made"; MarkKind.OTHER -> "Date" },
            style = MaterialTheme.typography.labelMedium,
            color = tone.ink,
            modifier = Modifier.width(64.dp).clip(RoundedCornerShape(8.dp)).background(tone.fill).padding(vertical = 4.dp),
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.width(12.dp))
        Text(text.trim(), style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
        if (count > 1) Text("×$count", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

/** The photo with a box on every read line; found dates get a bold coloured box. */
@Composable
private fun AnnotatedPhoto(photo: CheckedPhoto, lines: List<TextLine>, marks: List<Mark>, strokeFor: (MarkKind) -> Color, dim: Boolean, crop: Boolean) {
    val bmp = photo.bitmap
    val kinds = marks.groupBy { it.line }.mapValues { (_, m) -> m.minOf { it.kind } }
    val colorFor = MarkKind.entries.associateWith { strokeFor(it) }
    val faint = Color.White.copy(alpha = 0.7f)
    val fade by animateFloatAsState(if (dim) 1f else 0f, tween(400), label = "boxes")
    Box(if (crop) Modifier.fillMaxSize() else Modifier.fillMaxWidth().aspectRatio(bmp.width.toFloat() / bmp.height)) {
        Image(bmp.asImageBitmap(), null, contentScale = if (crop) ContentScale.Crop else ContentScale.Fit, modifier = Modifier.fillMaxSize())
        Canvas(Modifier.fillMaxSize()) {
            // Same mapping as the image: fit fills width, crop fills the larger side and centres.
            val s = if (crop) maxOf(size.width / bmp.width, size.height / bmp.height) else size.width / bmp.width
            val dx = (size.width - bmp.width * s) / 2
            val dy = (size.height - bmp.height * s) / 2
            if (fade > 0f) drawRect(Color.Black.copy(alpha = 0.18f * fade))
            lines.forEachIndexed { i, line ->
                val (l, t, r, b) = line.box
                val kind = kinds[i]
                val tl = Offset(dx + l * s, dy + t * s)
                val sz = Size((r - l) * s, (b - t) * s)
                if (kind == null) {
                    drawRoundRect(faint.copy(alpha = 0.6f * fade), tl, sz, CornerRadius(6f), style = Stroke(2f))
                } else {
                    val c = colorFor.getValue(kind)
                    drawRoundRect(c.copy(alpha = 0.22f * fade), tl, sz, CornerRadius(8f))
                    drawRoundRect(c.copy(alpha = fade), tl, sz, CornerRadius(8f), style = Stroke(5f))
                }
            }
        }
    }
}

@Composable
private fun MarkedLine(line: TextLine, marks: List<Mark>, toneFor: (MarkKind) -> Tone) {
    val colors = MaterialTheme.colorScheme
    val styles = marks.map { it to toneFor(it.kind) }
    val text = buildAnnotatedString {
        var at = 0
        for ((m, t) in styles.sortedBy { it.first.start }) {
            if (m.start < at || m.end > line.text.length) continue
            append(line.text.substring(at, m.start))
            withStyle(SpanStyle(background = t.fill, color = t.ink, fontWeight = FontWeight.SemiBold)) { append(line.text.substring(m.start, m.end)) }
            at = m.end
        }
        append(line.text.substring(at))
    }
    Text(
        text,
        style = MaterialTheme.typography.bodyMedium,
        color = colors.onSurfaceVariant,
    )
}
