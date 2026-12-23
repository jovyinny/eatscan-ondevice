package com.eatscan.app.scan

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlin.math.abs
import kotlin.math.min
import kotlin.math.roundToInt

/** From models/rules/nutrition.json, shared with the web app. */
@Serializable
data class NutritionRules(val lowDv: Double, val highDv: Double, val advice: String = "", val nutrients: List<Nutrient>) {
    companion object {
        fun parse(text: String): NutritionRules = Json.decodeFromString(serializer(), text)
    }
}

/** [dv] is the daily amount behind "% Daily Value"; the 100g limits are the UK traffic light. */
@Serializable
data class Nutrient(
    val id: String,
    val name: String,
    val words: List<String>,
    val unit: String,
    val dv: Double? = null,
    val high100g: Double? = null,
    val low100g: Double? = null,
    /** Any amount over this is high, whatever the serving; trans fat uses 0. */
    val highAbove: Double? = null,
    val good: Boolean = false,
    val highTip: String = "",
    val lowTip: String = "",
)

enum class Level { LOW, MODERATE, HIGH }

enum class NutritionStatus { GOOD, WARN, NOT_FOUND }

data class NutrientValue(val nutrient: Nutrient, val amount: Double, val dv: Int?, val level: Level?)

data class NutritionResult(
    val energy: Int?,
    val serving: String?,
    val per100: Boolean,
    val values: List<NutrientValue>,
    val status: NutritionStatus,
    val advice: String = "",
) {
    /** Nutrients that are high and better kept low: the ones worth a tip. */
    val highs get() = values.filter { it.level == Level.HIGH && !it.nutrient.good }
}

/** Groups read pieces that sit at the same height into table rows, each read left to right. */
fun rowsOf(lines: List<TextLine>): List<String> =
    rowGroups(lines).map { r -> r.joinToString(" ") { lines[it].text.trim() } }

/** Indexes of read pieces that sit at the same height, top to bottom, each row left to right. */
fun rowGroups(lines: List<TextLine>): List<List<Int>> {
    fun mid(i: Int) = (lines[i].box[1] + lines[i].box[3]) / 2f
    class Row(var mid: Float, var height: Float, val items: MutableList<Int>)
    val rows = mutableListOf<Row>()
    for (i in lines.indices.sortedBy(::mid)) {
        val height = (lines[i].box[3] - lines[i].box[1]).toFloat()
        val row = rows.firstOrNull { abs(it.mid - mid(i)) <= min(it.height, height) / 2 }
        if (row == null) rows += Row(mid(i), height, mutableListOf(i))
        else {
            row.items += i
            row.mid = row.items.map(::mid).average().toFloat()
        }
    }
    return rows.sortedBy { it.mid }.map { r -> r.items.sortedBy { lines[it].box[0] } }
}

private const val NUM = "\\d+(?:\\.\\d+)?"
// A number followed by % is a daily value, never the amount.
private val AFTER = Regex("^[\\s:.\\-]*<?\\s*($NUM)(?![\\d.])(?!\\s*%)\\s*(KCAL|KJ|MCG|MG|G)?(?![A-Z])")
private val BEFORE = Regex("($NUM)\\s*(MCG|MG|G)\\s*$")
private val PERCENT = Regex("($NUM)\\s*%")
private val KCAL = Regex("($NUM)\\s*KCAL")
private val KJ = Regex("($NUM)\\s*KJ")
private val PER_100 = Regex("(?:PER|POUR|PAR|KWA)\\s*100\\s*(?:G|ML)")
private val SERVING = Regex("SERVING|PORTION")
private val GRAMS = Regex("($NUM)\\s*(G|ML)(?![A-Z])")

/** Reads a nutrition table row by row, then rates each nutrient low, moderate or high. */
fun readNutrition(rows: List<String>, rules: NutritionRules): NutritionResult {
    val lines = rows.map { clean(it) }
    val per100 = lines.any { PER_100.containsMatchIn(it) }
    val serving = lines.filter { SERVING.containsMatchIn(it) }
        .firstNotNullOfOrNull { GRAMS.findAll(it).lastOrNull() }
        ?.let { "${num(it.groupValues[1].toDouble())} ${it.groupValues[2].lowercase()}" }
    var energy: Int? = null
    val found = linkedMapOf<String, NutrientValue>()
    val words = rules.nutrients.flatMap { n -> n.words.map { it to n } }.sortedByDescending { it.first.length }
    for (line in lines) {
        val taken = mutableListOf<IntRange>()
        for ((word, nutrient) in words) {
            for (r in wholeWords(line, word)) {
                if (taken.any { r.first in it }) continue
                taken += r
                if (nutrient.id in found || (nutrient.id == "ENERGY" && energy != null)) continue
                val rest = line.substring(r.last + 1)
                if (nutrient.id == "ENERGY") {
                    energy = KCAL.find(line)?.groupValues?.get(1)?.toDouble()?.roundToInt()
                        ?: KJ.find(line)?.groupValues?.get(1)?.toDouble()?.let { (it / 4.184).roundToInt() }
                        ?: AFTER.find(rest)?.groupValues?.get(1)?.toDouble()?.roundToInt()
                    continue
                }
                // "Includes 7g Added Sugars": the amount can come before the name.
                val amount = (AFTER.find(rest) ?: BEFORE.find(line.substring(0, r.first)))?.groupValues?.get(1)?.toDouble() ?: continue
                val printed = PERCENT.find(rest)?.groupValues?.get(1)?.toDouble()
                val dv = printed ?: nutrient.dv?.takeIf { !per100 && it > 0 }?.let { amount / it * 100 }
                found[nutrient.id] = NutrientValue(nutrient, amount, dv?.roundToInt(), levelOf(nutrient, amount, dv, per100, rules))
            }
        }
    }
    val values = rules.nutrients.mapNotNull { found[it.id] }
    val status = when {
        values.isEmpty() && energy == null -> NutritionStatus.NOT_FOUND
        values.any { it.level == Level.HIGH && !it.nutrient.good } -> NutritionStatus.WARN
        else -> NutritionStatus.GOOD
    }
    return NutritionResult(energy, serving, per100, values, status, rules.advice)
}

private fun levelOf(n: Nutrient, amount: Double, dv: Double?, per100: Boolean, rules: NutritionRules): Level? = when {
    n.highAbove != null -> if (amount > n.highAbove) Level.HIGH else Level.LOW
    dv != null -> when {
        dv >= rules.highDv -> Level.HIGH
        dv <= rules.lowDv -> Level.LOW
        else -> Level.MODERATE
    }
    per100 && n.high100g != null && n.low100g != null -> when {
        amount > n.high100g -> Level.HIGH
        amount <= n.low100g -> Level.LOW
        else -> Level.MODERATE
    }
    else -> null
}

/** Upper case, comma decimals as points, and a read "O" before a unit taken as zero ("Og" is 0g). */
private fun clean(row: String) = row.uppercase()
    .replace(Regex("(\\d),(\\d)"), "$1.$2")
    .replace(Regex("(?<![A-Z0-9])O(?=\\s*(?:MG|G)(?![A-Z]))"), "0")

private fun num(v: Double) = if (v == v.roundToInt().toDouble()) v.roundToInt().toString() else v.toString()
