package com.eatscan.app.scan

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.time.LocalDate
import java.time.YearMonth
import java.time.temporal.ChronoUnit

/** Words and limits shared with the web app, from models/rules/expiry.json. */
@Serializable
data class ExpiryRules(
    val expiryWords: List<String>,
    val madeWords: List<String>,
    val labelReach: Int,
    val soonDays: Int,
    val dayFirst: Boolean,
) {
    companion object {
        fun parse(text: String): ExpiryRules = Json.decodeFromString(serializer(), text)
    }
}

enum class ExpiryStatus { GOOD, SOON, EXPIRED, NOT_FOUND }

data class ExpiryResult(
    val expiry: LocalDate?,
    val made: LocalDate?,
    val daysLeft: Long?,
    val status: ExpiryStatus,
    /** How many separate readings on the pack point to the same expiry date. */
    val agree: Int,
    /** Where the dates sit in the read lines, so the UI can point at them. */
    val marks: List<Mark> = emptyList(),
)

/** What a marked span is; the UI colours the strong kinds by the result. */
enum class MarkKind { EXPIRY, MADE, OTHER, ALLERGEN, MAY, VALUE }

/** A date span in one read line. */
data class Mark(val line: Int, val start: Int, val end: Int, val kind: MarkKind)

private enum class Kind { EXPIRY, MADE, NONE }

private data class Found(val date: LocalDate, val kind: Kind, val range: IntRange)

private val MONTHS = listOf("JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC")
private const val MON = "(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\\.?"

private val NUMERIC_DMY = Regex("(?<![0-9])(\\d{1,2})[/.\\-](\\d{1,2})[/.\\-](\\d{4}|\\d{2})(?![0-9])")
private val NUMERIC_YMD = Regex("(?<![0-9])(\\d{4})[/.\\-](\\d{1,2})[/.\\-](\\d{1,2})(?![0-9])")
private val DAY_MON_YEAR = Regex("(?<![0-9])(\\d{1,2})\\s*$MON\\s*(\\d{4}|\\d{2})(?![0-9])")
private val MON_DAY_YEAR = Regex("$MON\\s*(\\d{1,2}),?\\s+(\\d{4})(?![0-9])")
private val MON_YEAR = Regex("(?<![0-9A-Z])$MON\\s*(\\d{4})(?![0-9])")

/** Reads expiry and made dates from OCR lines, then validates them. Same steps as the web app. */
fun readExpiry(lines: List<String>, today: LocalDate, rules: ExpiryRules): ExpiryResult {
    val text = lines.joinToString("\n") { repairDigits(it.uppercase()) }
    val found = mutableListOf<Found>()
    val taken = mutableListOf<IntRange>()

    fun add(range: IntRange, date: LocalDate?) {
        if (date == null || taken.any { it.first <= range.last && range.first <= it.last }) return
        taken += range
        found += Found(date, labelBefore(text, range.first, rules), range)
    }

    NUMERIC_YMD.findAll(text).forEach { m ->
        val (y, mo, d) = m.destructured
        add(m.range, date(y.toInt(), mo.toInt(), d.toInt()))
    }
    NUMERIC_DMY.findAll(text).forEach { m ->
        val (a, b, y) = m.destructured
        val first = a.toInt()
        val second = b.toInt()
        val dayFirst = when {
            first > 12 -> true
            second > 12 -> false
            else -> rules.dayFirst
        }
        add(m.range, if (dayFirst) date(year(y), second, first) else date(year(y), first, second))
    }
    DAY_MON_YEAR.findAll(text).forEach { m ->
        val (d, mon, y) = m.destructured
        add(m.range, date(year(y), MONTHS.indexOf(mon) + 1, d.toInt()))
    }
    MON_DAY_YEAR.findAll(text).forEach { m ->
        val (mon, d, y) = m.destructured
        add(m.range, date(y.toInt(), MONTHS.indexOf(mon) + 1, d.toInt()))
    }
    MON_YEAR.findAll(text).forEach { m ->
        val (mon, y) = m.destructured
        add(m.range, runCatching { YearMonth.of(y.toInt(), MONTHS.indexOf(mon) + 1).atEndOfMonth() }.getOrNull()?.takeIf { y.toInt() in 2000..2099 })
    }

    val labelled = found.filter { it.kind == Kind.EXPIRY }.map { it.date }
    val made = found.filter { it.kind == Kind.MADE }.map { it.date }
    val loose = found.filter { it.kind == Kind.NONE }.map { it.date }.sorted()

    val expiry = labelled.groupingBy { it }.eachCount().maxByOrNull { it.value }?.key
        ?: loose.lastOrNull()
    val madeDate = made.minOrNull() ?: loose.firstOrNull()?.takeIf { loose.size > 1 && it != expiry }
    if (expiry == null) return ExpiryResult(null, madeDate, null, ExpiryStatus.NOT_FOUND, 0)

    val agree = found.count { it.date == expiry && it.kind != Kind.MADE }
    val days = ChronoUnit.DAYS.between(today, expiry)
    val status = when {
        days < 0 -> ExpiryStatus.EXPIRED
        days <= rules.soonDays -> ExpiryStatus.SOON
        else -> ExpiryStatus.GOOD
    }
    val madeOk = madeDate?.takeIf { it < expiry }
    val starts = lines.runningFold(0) { at, l -> at + l.length + 1 }
    val marks = found.map { f ->
        val line = starts.indexOfLast { it <= f.range.first }
        val kind = when (f.date) { expiry -> MarkKind.EXPIRY; madeOk -> MarkKind.MADE; else -> MarkKind.OTHER }
        Mark(line, f.range.first - starts[line], f.range.last + 1 - starts[line], kind)
    }
    return ExpiryResult(expiry, madeOk, days, status, agree, marks)
}

/** In runs that look like dates, letters OCR often confuses with digits become digits. */
private fun repairDigits(line: String): String =
    Regex("[0-9OILSB]{1,4}(?:[/.\\-][0-9OILSB]{1,4}){1,2}").replace(line) { m ->
        if (m.value.count { it.isDigit() } < 2) m.value
        else m.value.map { c ->
            when (c) {
                'O' -> '0'
                'I', 'L' -> '1'
                'S' -> '5'
                'B' -> '8'
                else -> c
            }
        }.joinToString("")
    }

/** Looks back from a date, on this line and the line before, for an expiry or made word. */
private fun labelBefore(text: String, at: Int, rules: ExpiryRules): Kind {
    val window = text.substring(maxOf(0, at - rules.labelReach - 16), at)
    val lastLines = window.split("\n").takeLast(2).joinToString(" ")
    val near = lastLines.takeLast(rules.labelReach + 16)
    fun lastIndex(words: List<String>) = words.maxOf { w -> Regex("(?<![A-Z])${Regex.escape(w)}(?![A-Z])").findAll(near).lastOrNull()?.range?.first ?: -1 }
    val e = lastIndex(rules.expiryWords)
    val m = lastIndex(rules.madeWords)
    return when {
        e < 0 && m < 0 -> Kind.NONE
        e > m -> Kind.EXPIRY
        else -> Kind.MADE
    }
}

private fun year(y: String) = if (y.length == 2) 2000 + y.toInt() else y.toInt()

private fun date(y: Int, m: Int, d: Int): LocalDate? =
    if (y !in 2000..2099) null else runCatching { LocalDate.of(y, m, d) }.getOrNull()
