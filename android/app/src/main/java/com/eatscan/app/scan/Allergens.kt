package com.eatscan.app.scan

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/** From models/rules/allergens.json, shared with the web app. */
@Serializable
data class AllergenRules(val listWords: List<String>, val mayWords: List<String>, val allergens: List<Allergen>) {
    companion object {
        private val json = Json { ignoreUnknownKeys = true }
        fun parse(text: String): AllergenRules = json.decodeFromString(serializer(), text)
    }
}

@Serializable
data class Allergen(val id: String, val name: String, val words: List<String>)

enum class AllergenStatus { BAD, WARN, GOOD, NOT_FOUND }

data class AllergenResult(
    val contains: List<Allergen>,
    val may: List<Allergen>,
    val status: AllergenStatus,
    val marks: List<Mark>,
)

/** Finds allergens in read lines; anything after a "may contain" phrase on its line counts as traces only. */
fun readAllergens(lines: List<String>, rules: AllergenRules): AllergenResult {
    val contains = linkedSetOf<String>()
    val may = linkedSetOf<String>()
    val marks = mutableListOf<Mark>()
    var sawList = false
    // A "may contain" phrase runs to the end of its sentence, which can be on a later line.
    var carry = false
    lines.forEachIndexed { n, raw ->
        val line = raw.uppercase()
        if (rules.listWords.any { wholeWords(line, it).any() }) sawList = true
        val mayFrom = if (carry) 0 else rules.mayWords.mapNotNull { w -> line.indexOf(w).takeIf { it >= 0 } }.minOrNull() ?: Int.MAX_VALUE
        val stop = if (mayFrom == Int.MAX_VALUE) -1 else line.indexOf('.', mayFrom)
        val mayTo = if (stop < 0) Int.MAX_VALUE else stop
        carry = mayFrom != Int.MAX_VALUE && stop < 0
        for (a in rules.allergens) for (w in a.words) for (r in wholeWords(line, w)) {
            val traces = r.first in mayFrom..mayTo
            (if (traces) may else contains) += a.id
            marks += Mark(n, r.first, r.last + 1, if (traces) MarkKind.MAY else MarkKind.ALLERGEN)
        }
    }
    may -= contains
    val status = when {
        contains.isNotEmpty() -> AllergenStatus.BAD
        may.isNotEmpty() -> AllergenStatus.WARN
        sawList -> AllergenStatus.GOOD
        else -> AllergenStatus.NOT_FOUND
    }
    return AllergenResult(
        contains = rules.allergens.filter { it.id in contains },
        may = rules.allergens.filter { it.id in may },
        status = status,
        marks = marks.distinct(),
    )
}
