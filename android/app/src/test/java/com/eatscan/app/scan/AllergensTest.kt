package com.eatscan.app.scan

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File

/** Runs models/rules/allergens_cases.json, the same cases the web tests use. */
class AllergensTest {
    @Serializable
    data class Case(val name: String, val lines: List<String>, val contains: List<String>, val may: List<String>, val status: String)

    private val rules = AllergenRules.parse(File("../../models/rules/allergens.json").readText())
    private val cases = Json.decodeFromString<List<Case>>(File("../../models/rules/allergens_cases.json").readText())

    @Test fun `shared allergen cases`() {
        for (c in cases) {
            val r = readAllergens(c.lines, rules)
            assertEquals(c.name, c.contains.sorted(), r.contains.map { it.id }.sorted())
            assertEquals(c.name, c.may.sorted(), r.may.map { it.id }.sorted())
            assertEquals(c.name, c.status, r.status.name)
        }
    }

    @Test fun `marks point at the words`() {
        val r = readAllergens(listOf("Contains: wheat.", "May contain sesame"), rules)
        assertEquals(listOf(Mark(0, 10, 15, MarkKind.ALLERGEN), Mark(1, 12, 18, MarkKind.MAY)), r.marks)
    }
}
