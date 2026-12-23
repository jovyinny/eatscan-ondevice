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
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.ButtonDefaults
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import com.eatscan.app.models.CheckedPhoto
import com.eatscan.app.scan.rowGroups
import com.eatscan.app.scan.Mark
import com.eatscan.app.scan.MarkKind
import com.eatscan.app.scan.ScanOutput
import com.eatscan.app.scan.Row
import com.eatscan.app.scan.TextLine
import com.eatscan.app.scan.Tone as ResultTone
import androidx.compose.foundation.layout.widthIn
import androidx.compose.ui.text.style.TextOverflow
import com.eatscan.app.ui.theme.accentFor

val ResultTone.mood get() = when (this) {
    ResultTone.GOOD -> Mood.SUCCESS
    ResultTone.WARN, ResultTone.INFO -> Mood.ESTIMATE
    ResultTone.BAD -> Mood.ALERT
    ResultTone.NONE -> Mood.NOT_FOUND
}

/** Kinds that carry the answer; they take the result colour, every other mark stays neutral. */
private val STRONG = setOf(MarkKind.EXPIRY, MarkKind.ALLERGEN, MarkKind.VALUE)

private data class Tone(val fill: Color, val ink: Color)

/** A box to draw on the photo: strong in the result colour, marked in neutral, else a faint outline. */
private data class Outline(val box: IntArray, val strong: Boolean, val marked: Boolean, val cls: Int = -1)


@OptIn(ExperimentalMaterial3Api::class)
/** Photo with what we found boxed, then the answer, then the found items; details open in a sheet. */
@Composable
fun ResultCard(photo: CheckedPhoto, output: ScanOutput?, modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    val verdict = output?.verdict
    val tone = when (verdict?.tone) {
        null -> Tone(colors.surfaceContainer, colors.onSurfaceVariant)
        ResultTone.GOOD -> Tone(colors.primaryContainer, colors.onPrimaryContainer)
        ResultTone.WARN -> accentFor(1).let { Tone(it.container, it.content) }
        ResultTone.BAD -> Tone(colors.errorContainer, colors.onErrorContainer)
        ResultTone.INFO -> Tone(colors.tertiaryContainer, colors.onTertiaryContainer)
        ResultTone.NONE -> Tone(colors.surfaceContainer, colors.onSurface)
    }
    // Two colours only: the result colour for what carries the answer, neutral for the rest.
    val neutral = Tone(colors.surfaceContainerHighest, colors.onSurface)
    // Food boxes sit on busy photos, so they are white; text boxes take the result colour.
    val strokeStrong = if (verdict?.tone == ResultTone.INFO) Color.White else tone.ink
    val lines = output?.lines.orEmpty()
    val marks = output?.marks.orEmpty()
    val outlines = remember(output) {
        lines.mapIndexed { i, l ->
            val kinds = marks.filter { it.line == i }.map { it.kind }
            Outline(l.box, kinds.any { it in STRONG }, kinds.isNotEmpty())
        } + output?.found.orEmpty().map { Outline(it.box, strong = true, marked = true, cls = it.cls) }
    }
    var sheet by remember { mutableStateOf(false) }
    // Each food keeps its own colour from the rules, on its boxes and its row.
    val colorOf: (Int) -> Color? = { cls -> output?.foods?.get(cls)?.let { Color(android.graphics.Color.parseColor(it.color)) } }
    val nameOf: (Int) -> String? = { cls -> output?.foods?.get(cls)?.name }

    Card(
        shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(containerColor = colors.surfaceContainerLow),
        modifier = modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(84.dp).clip(RoundedCornerShape(16.dp))) {
                    AnnotatedPhoto(photo, outlines, strokeStrong, neutral.ink, colorOf, { null }, dim = output != null, crop = true)
                }
                Spacer(Modifier.weight(1f))
                Mascot(verdict?.tone?.mood ?: Mood.SCANNING, size = 76.dp)
            }
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(tone.fill).padding(horizontal = 18.dp, vertical = 12.dp),
            ) {
                Text(verdict?.headline ?: "Reading", style = MaterialTheme.typography.headlineMedium, color = tone.ink)
                if (output == null) {
                    LinearProgressIndicator(
                        Modifier.fillMaxWidth().padding(top = 10.dp).clip(RoundedCornerShape(2.dp)),
                        color = colors.primary,
                        trackColor = colors.primary.copy(alpha = 0.12f),
                    )
                }
                if (!verdict?.detail.isNullOrEmpty()) {
                    Text(verdict!!.detail, style = MaterialTheme.typography.bodyMedium, color = tone.ink.copy(alpha = 0.8f))
                }
            }
            FoundList(verdict?.rows.orEmpty().take(4), tone, neutral)
            Note(verdict?.note.orEmpty())
            if (outlines.isNotEmpty()) {
                // Outlined in the brand colour: a pale fill blends into the pale card.
                OutlinedButton(
                    onClick = { sheet = true },
                    modifier = Modifier.fillMaxWidth(),
                    border = BorderStroke(1.dp, colors.primary.copy(alpha = 0.6f)),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = colors.primary),
                ) {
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
                    AnnotatedPhoto(photo, outlines, strokeStrong, neutral.ink, colorOf, nameOf, dim = true, crop = false)
                }
                FoundList(verdict?.rows.orEmpty(), tone, neutral)
                Note(verdict?.note.orEmpty())
                if (lines.isNotEmpty()) {
                    Text("Text", style = MaterialTheme.typography.titleSmall)
                    Column(
                        Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(colors.surfaceContainer).padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        rowGroups(lines).forEach { row ->
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                row.forEachIndexed { n, i ->
                                    if (n == 1) Spacer(Modifier.weight(1f))
                                    MarkedLine(lines[i], marks.filter { it.line == i }) { if (it in STRONG) tone else neutral }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/** The verdict's short paragraph, quieter than the rows. */
@Composable
private fun Note(text: String) {
    if (text.isNotEmpty()) Text(text, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
}

@Composable
private fun FoundList(rows: List<Row>, tone: Tone, neutral: Tone) {
    if (rows.isEmpty()) return
    Column(verticalArrangement = Arrangement.spacedBy(if (rows.any { it.sub.isNotEmpty() }) 14.dp else 8.dp), modifier = Modifier.padding(horizontal = 4.dp)) {
        rows.forEach { r -> val sw = r.color.takeIf { it.isNotEmpty() }?.let { Color(android.graphics.Color.parseColor(it)) }
            FoundRow(r, sw?.let { Tone(it.copy(alpha = 0.45f), MaterialTheme.colorScheme.onSurface) } ?: if (r.strong) tone else neutral, sw) }
    }
}

/** One found item: a small chip, the text, and a quiet note. */
@Composable
private fun FoundRow(row: Row, tone: Tone, swatch: Color?) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        // Rows with no chip still get the food colour as a dot.
        if (row.chip.isEmpty() && swatch != null) {
            Box(Modifier.size(12.dp).clip(RoundedCornerShape(6.dp)).background(swatch))
            Spacer(Modifier.width(12.dp))
        }
        if (row.chip.isNotEmpty()) Text(
            row.chip,
            style = MaterialTheme.typography.labelMedium,
            color = tone.ink,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.widthIn(min = 64.dp, max = 112.dp).clip(RoundedCornerShape(8.dp)).background(tone.fill)
                .padding(horizontal = 8.dp, vertical = 4.dp),
            textAlign = TextAlign.Center,
        )
        if (row.chip.isNotEmpty()) Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(row.text, style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
            if (row.sub.isNotEmpty()) {
                Text(row.sub, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        if (row.note.isNotEmpty()) {
            Spacer(Modifier.width(8.dp))
            // A row with a second line gets its note as a small pill so it reads as a value, not as text.
            if (row.sub.isNotEmpty()) {
                Text(
                    row.note, style = MaterialTheme.typography.labelLarge, color = tone.ink, maxLines = 1,
                    modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(tone.fill).padding(horizontal = 10.dp, vertical = 4.dp),
                )
            } else {
                Text(row.note, style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
            }
        }
    }
}

/** The photo with every outline drawn over it, mapped the same way the image is scaled. */
@Composable
private fun AnnotatedPhoto(photo: CheckedPhoto, outlines: List<Outline>, strong: Color, marked: Color, colorOf: (Int) -> Color?, nameOf: (Int) -> String?, dim: Boolean, crop: Boolean) {
    val bmp = photo.bitmap
    val measurer = rememberTextMeasurer()
    val labelStyle = MaterialTheme.typography.labelMedium.copy(color = Color(0xFF1E201D), fontWeight = FontWeight.SemiBold)
    val faint = Color.White.copy(alpha = 0.7f)
    val fade by animateFloatAsState(if (dim) 1f else 0f, tween(400), label = "boxes")
    Box(if (crop) Modifier.fillMaxSize() else Modifier.fillMaxWidth().aspectRatio(bmp.width.toFloat() / bmp.height)) {
        Image(bmp.asImageBitmap(), null, contentScale = if (crop) ContentScale.Crop else ContentScale.Fit, modifier = Modifier.fillMaxSize())
        Canvas(Modifier.fillMaxSize()) {
            // Fit fills the width; crop fills the larger side and centres.
            val s = if (crop) maxOf(size.width / bmp.width, size.height / bmp.height) else size.width / bmp.width
            val dx = (size.width - bmp.width * s) / 2
            val dy = (size.height - bmp.height * s) / 2
            if (fade > 0f) drawRect(Color.Black.copy(alpha = 0.18f * fade))
            // Big boxes first, so smaller boxes stay on top.
            val ordered = outlines.sortedByDescending { (it.box[2] - it.box[0]).toLong() * (it.box[3] - it.box[1]) }
            for (o in ordered) {
                val (l, t, r, b) = o.box
                val tl = Offset(dx + l * s, dy + t * s)
                val sz = Size((r - l) * s, (b - t) * s)
                if (!o.marked) {
                    drawRoundRect(faint.copy(alpha = 0.6f * fade), tl, sz, CornerRadius(6f), style = Stroke(2f))
                } else {
                    val food = colorOf(o.cls)
                    val c = food ?: if (o.strong) strong else marked
                    if (food == null) drawRoundRect(c.copy(alpha = 0.22f * fade), tl, sz, CornerRadius(8f))
                    // Food boxes are outlines only, with a dark edge so they read on any photo.
                    else drawRoundRect(Color.Black.copy(alpha = 0.35f * fade), tl, sz, CornerRadius(8f), style = Stroke(8f))
                    drawRoundRect(c.copy(alpha = fade), tl, sz, CornerRadius(8f), style = Stroke(5f))
                }
            }
            // Name tags go last so no box covers them.
            for (o in ordered) {
                val (l, t) = o.box
                val tl = Offset(dx + l * s, dy + t * s)
                val food = colorOf(o.cls)
                val name = nameOf(o.cls)
                if (name != null && food != null) {
                    val text = measurer.measure(name, labelStyle)
                    val pad = 6.dp.toPx()
                    val w = text.size.width + pad * 2
                    val h = text.size.height + pad / 2
                    val at = Offset(tl.x.coerceIn(0f, (size.width - w).coerceAtLeast(0f)), tl.y.coerceIn(0f, (size.height - h).coerceAtLeast(0f)))
                    drawRoundRect(food.copy(alpha = fade), at, Size(w, h), CornerRadius(6.dp.toPx()))
                    drawText(text, topLeft = at + Offset(pad, pad / 4), alpha = fade)
                }
            }
        }
    }
}

@Composable
private fun MarkedLine(line: TextLine, marks: List<Mark>, toneFor: (MarkKind) -> Tone) {
    val text = buildAnnotatedString {
        var at = 0
        for (m in marks.sortedBy { it.start }) {
            if (m.start < at || m.end > line.text.length) continue
            val t = toneFor(m.kind)
            append(line.text.substring(at, m.start))
            withStyle(SpanStyle(background = t.fill, color = t.ink, fontWeight = FontWeight.SemiBold)) { append(line.text.substring(m.start, m.end)) }
            at = m.end
        }
        append(line.text.substring(at))
    }
    Text(text, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
}
