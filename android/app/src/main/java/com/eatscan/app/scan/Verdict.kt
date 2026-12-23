package com.eatscan.app.scan

import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.roundToInt

/** How a result reads at a glance; the UI maps each to one colour and one mood. */
enum class Tone { GOOD, WARN, BAD, INFO, NONE }

/** One found item: a short chip, the text, and a quiet note such as a count or a unit. */
/** [sub] is a quieter second line under the text; an empty [chip] leaves the chip out. */
data class Row(val chip: String, val text: String, val note: String = "", val strong: Boolean = true, val sub: String = "", val color: String = "")

/** [note] is a short paragraph under the rows, a sentence or two at most. */
data class Verdict(val tone: Tone, val headline: String, val detail: String, val rows: List<Row>, val note: String = "")

private val DATE = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH)

private fun days(n: Int) = if (n == 1) "1 day" else "$n days"

private fun num(v: Double) = if (v == v.roundToInt().toDouble()) v.roundToInt().toString() else v.toString()

fun verdictOf(r: ExpiryResult, lines: List<TextLine>): Verdict {
    val tone = when (r.status) {
        ExpiryStatus.GOOD -> Tone.GOOD
        ExpiryStatus.SOON -> Tone.WARN
        ExpiryStatus.EXPIRED -> Tone.BAD
        ExpiryStatus.NOT_FOUND -> Tone.NONE
    }
    val days = r.daysLeft ?: 0
    val (headline, sub) = when {
        r.status == ExpiryStatus.NOT_FOUND -> "No date found" to "Move closer"
        r.status == ExpiryStatus.EXPIRED -> "Expired" to "${-days} days ago"
        days == 0L -> "Use today" to ""
        days == 1L -> "1 day left" to ""
        else -> "$days days left" to ""
    }
    // One row per kind; the longest reading leads, repeats show as a count.
    val rows = r.marks.groupBy { it.kind }.toSortedMap().map { (kind, ms) ->
        val m = ms.maxBy { it.end - it.start }
        Row(
            when (kind) { MarkKind.EXPIRY -> "Expiry"; MarkKind.MADE -> "Made"; else -> "Date" },
            lines[m.line].text.substring(m.start, m.end).trim(),
            if (ms.size > 1) "×${ms.size}" else "",
            strong = kind == MarkKind.EXPIRY,
        )
    }
    return Verdict(tone, headline, listOfNotNull(sub.ifEmpty { null }, r.expiry?.let { DATE.format(it) }).joinToString("  ·  "), rows)
}

/** Ingredients: allergens lead; a nutrition table adds energy, a row per nutrient and its level. */
fun verdictOf(r: AllergenResult, n: NutritionResult, lineCount: Int): Verdict {
    val contains = r.contains.map { it.name }
    val may = r.may.map { it.name }
    val kcal = n.energy?.let { "$it kcal" + if (n.per100) " per 100 g" else n.serving?.let { s -> " per $s" } ?: "" }.orEmpty()
    val highs = n.highs.map { it.nutrient.name.lowercase() }
    val (tone, headline, detail) = when {
        r.status == AllergenStatus.BAD -> Triple(Tone.BAD, if (contains.size == 1) "Contains ${contains[0]}" else "${contains.size} allergens", kcal)
        r.status == AllergenStatus.WARN -> Triple(Tone.WARN, if (may.size == 1) "May contain ${may[0]}" else "May contain ${may.size}", kcal)
        r.status == AllergenStatus.GOOD -> Triple(Tone.GOOD, "No allergens found", kcal)
        n.status != NutritionStatus.NOT_FOUND -> Triple(
            if (highs.isEmpty()) Tone.INFO else Tone.WARN,
            if (highs.isEmpty()) n.energy?.let { "$it kcal" } ?: "Nutrition facts" else "High in ${highs.joinToString(", ")}",
            if (highs.isEmpty()) basisOf(n) else kcal,
        )
        // Plenty of text but no list: the camera is close enough, it is pointed at the wrong side.
        lineCount >= 8 -> Triple(Tone.NONE, "No list found", "Show the ingredients side")
        else -> Triple(Tone.NONE, "No list found", "Move closer")
    }
    val rows = contains.map { Row("Contains", it) } + may.map { Row("May", it, strong = false) } +
        n.values.sortedBy { if (it.level == Level.HIGH && !it.nutrient.good) 0 else 1 }.map(::nutrientRow)
    return Verdict(tone, headline, detail, rows, noteOf(n))
}

/** At most two tips for what is high, then the advice; with nothing high, one tip on what stands out. */
private fun noteOf(n: NutritionResult): String {
    val highs = n.highs.map { it.nutrient.highTip }.filter { it.isNotEmpty() }.distinct().take(2)
    if (highs.isNotEmpty()) return (highs + n.advice).filter { it.isNotEmpty() }.joinToString(" ")
    return n.values.firstNotNullOfOrNull { v ->
        when {
            v.level == Level.HIGH && v.nutrient.good -> v.nutrient.highTip
            v.level == Level.LOW && v.nutrient.good -> v.nutrient.lowTip
            else -> null
        }?.takeIf { it.isNotEmpty() }
    }.orEmpty()
}

private fun basisOf(n: NutritionResult) = when {
    n.per100 -> "Per 100 g"
    n.serving != null -> "Per serving · ${n.serving}"
    else -> ""
}

private val LEVEL = mapOf(Level.LOW to "Low", Level.MODERATE to "Moderate", Level.HIGH to "High")

/** Red when it is high and better low, green when it is in a good place, amber in between. */
private fun nutrientRow(v: NutrientValue): Row {
    val good = v.level == Level.HIGH && v.nutrient.good || v.level == Level.LOW && !v.nutrient.good
    val color = when {
        v.level == null -> ""
        good -> "#5FBF77"
        v.level == Level.MODERATE || v.level == Level.LOW -> "#F2C744"
        else -> "#EF6F6C"
    }
    val amount = "${num(v.amount)} ${v.nutrient.unit}" + (v.dv?.let { " · $it%" } ?: "")
    return Row(v.level?.let { LEVEL[it] }.orEmpty(), v.nutrient.name, amount, strong = v.level == Level.HIGH && !v.nutrient.good, color = color)
}

fun verdictOf(r: WaterResult): Verdict {
    val flagged = r.flags.toSet()
    val ph = r.ph
    val tone = when (r.status) {
        WaterStatus.GOOD -> Tone.GOOD
        WaterStatus.WARN -> Tone.WARN
        WaterStatus.BAD -> Tone.BAD
        WaterStatus.NOT_FOUND -> Tone.NONE
    }
    val phWord = when {
        ph == null -> ""
        "PH" !in flagged -> "Normal"
        ph < 7 -> "Acidic"
        else -> "Alkaline"
    }
    val high = r.values.filter { it.mineral.id in flagged }.map { it.mineral.name }
    val headline = when {
        r.status == WaterStatus.NOT_FOUND -> "No values found"
        high.isNotEmpty() -> "${high[0]} high"
        ph != null -> "pH ${num(ph)}"
        else -> "${r.values.size} values"
    }
    val detail = when {
        r.status == WaterStatus.NOT_FOUND -> "Move closer"
        high.isNotEmpty() && ph != null -> "pH ${num(ph)}  ·  $phWord"
        else -> phWord
    }
    // pH gets a row only when the headline is about something else.
    val rows = listOfNotNull(ph?.takeIf { high.isNotEmpty() }?.let { Row("pH", num(it), phWord, strong = "PH" in flagged) }) +
        r.values.map { Row(it.mineral.name, num(it.value), "mg/L", strong = it.mineral.id in flagged) }
    return Verdict(tone, headline, detail, rows)
}

fun verdictOf(r: FoodResult, storage: Boolean): Verdict {
    if (r.status == FoodStatus.NOT_FOUND) return Verdict(Tone.NONE, "No food found", "Move closer", emptyList())
    return if (storage) {
        val soonest = r.items.minOf { it.food.days }
        Verdict(
            Tone.INFO,
            if (r.items.size == 1) r.items[0].food.name else "${r.items.size} foods",
            if (soonest == 1) "Use within a day" else "Use within $soonest days",
            r.items.sortedBy { it.food.days }.map { Row("", it.food.name, days(it.food.days), strong = false, sub = it.food.keep, color = it.food.color) },
        )
    } else {
        Verdict(
            Tone.INFO,
            "≈ ${r.kcal} kcal",
            "Protein ${r.protein.roundToInt()} g  ·  Carbs ${r.carbs.roundToInt()} g  ·  Fat ${r.fat.roundToInt()} g",
            r.items.map { Row(if (it.count > 1) "×${it.count}" else "×1", it.food.name, "${it.food.kcal * it.count} kcal", strong = false, color = it.food.color) },
        )
    }
}
