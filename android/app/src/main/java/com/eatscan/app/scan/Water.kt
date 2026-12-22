package com.eatscan.app.scan

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/** From models/rules/water.json, shared with the web app. Limits are in mg/L. */
@Serializable
data class WaterRules(val ph: PhRange, val minerals: List<Mineral>) {
    companion object {
        fun parse(text: String): WaterRules = Json.decodeFromString(serializer(), text)
    }
}

@Serializable
data class PhRange(val min: Double, val max: Double)

@Serializable
data class Mineral(val id: String, val name: String, val words: List<String>, val warnAbove: Double? = null, val badAbove: Double? = null)

enum class WaterStatus { GOOD, WARN, BAD, NOT_FOUND }

data class WaterValue(val mineral: Mineral, val value: Double)

data class WaterResult(
    val ph: Double?,
    val values: List<WaterValue>,
    /** Ids of what is out of range: "PH" or a mineral id. */
    val flags: List<String>,
    val status: WaterStatus,
    val marks: List<Mark>,
)

private val NUMBER = Regex("\\d+(?:\\.\\d+)?")
// "pH at 25°C 7.2": the temperature is not the pH.
private val TEMPERATURE = Regex("(?:AT\\s*)?\\d+(?:\\.\\d+)?\\s*°\\s*C")
private val PH = Regex("(?<![A-Z0-9])PH(?![A-Z0-9])[^0-9\\n]{0,20}?(\\d+(?:\\.\\d+)?)")

/** Reads pH and mineral values from a water label, then flags what is outside the rules. */
fun readWater(lines: List<String>, rules: WaterRules): WaterResult {
    var ph: Double? = null
    val values = linkedMapOf<String, WaterValue>()
    val marks = mutableListOf<Mark>()
    // Longest words first so "MG2+" wins over "MG".
    val words = rules.minerals.flatMap { m -> m.words.map { it to m } }.sortedByDescending { it.first.length }
    lines.forEachIndexed { n, raw ->
        // Same length as the read line so marks still point at it.
        val line = raw.uppercase().replace(Regex("(\\d),(\\d)"), "$1.$2")
            .let { l -> TEMPERATURE.replace(l) { " ".repeat(it.value.length) } }
        PH.find(line)?.let { m ->
            val v = m.groupValues[1].toDouble()
            if (ph == null && v in 0.0..14.0) {
                ph = v
                marks += Mark(n, m.range.first, m.range.last + 1, MarkKind.VALUE)
            }
        }
        val taken = mutableListOf<IntRange>()
        for ((word, mineral) in words) {
            for (r in wholeWords(line, word)) {
                if (taken.any { r.first in it }) continue
                val rest = line.substring(r.last + 1)
                val num = Regex("^\\s*[:=]?\\s*(${NUMBER.pattern})").find(rest) ?: continue
                taken += r.first..r.last + num.value.length
                if (mineral.id !in values) {
                    values[mineral.id] = WaterValue(mineral, num.groupValues[1].toDouble())
                    marks += Mark(n, r.first, r.last + 1 + num.value.length, MarkKind.VALUE)
                }
            }
        }
    }
    // Listed in the rules order, whatever order the label was read in.
    val all = rules.minerals.mapNotNull { values[it.id] }
    val bad = all.filter { v -> v.mineral.badAbove?.let { v.value > it } == true }.map { it.mineral.id }
    val warn = all.filter { v -> v.mineral.warnAbove?.let { v.value > it } == true }.map { it.mineral.id } +
        listOfNotNull("PH".takeIf { ph?.let { it < rules.ph.min || it > rules.ph.max } == true })
    val status = when {
        ph == null && values.isEmpty() -> WaterStatus.NOT_FOUND
        bad.isNotEmpty() -> WaterStatus.BAD
        warn.isNotEmpty() -> WaterStatus.WARN
        else -> WaterStatus.GOOD
    }
    val flagged = (bad + warn).toSet()
    return WaterResult(ph, all, (listOf("PH") + rules.minerals.map { it.id }).filter { it in flagged }, status,
        marks)
}
