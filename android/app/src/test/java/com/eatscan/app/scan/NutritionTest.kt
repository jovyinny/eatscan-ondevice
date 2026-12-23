package com.eatscan.app.scan

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File

/** Runs models/rules/nutrition_cases.json, the same cases the web tests use. */
class NutritionTest {
    @Serializable data class Piece(val text: String, val box: List<Int>)
    @Serializable data class RowCase(val name: String, val boxes: List<Piece>, val rows: List<String>)
    @Serializable data class LabelCase(
        val name: String, val rows: List<String>, val energy: Int?, val serving: String?, val per100: Boolean,
        val values: Map<String, Double>, val levels: Map<String, String>, val status: String,
    )
    @Serializable data class Cases(val rows: List<RowCase>, val labels: List<LabelCase>)

    private val rules = NutritionRules.parse(File("../../models/rules/nutrition.json").readText())
    private val cases = Json.decodeFromString<Cases>(File("../../models/rules/nutrition_cases.json").readText())

    @Test fun `shared row cases`() {
        for (c in cases.rows) {
            assertEquals(c.name, c.rows, rowsOf(c.boxes.map { TextLine(it.text, 1f, it.box.toIntArray()) }))
        }
    }

    @Test fun `shared label cases`() {
        for (c in cases.labels) {
            val r = readNutrition(c.rows, rules)
            assertEquals(c.name, c.energy, r.energy)
            assertEquals(c.name, c.serving, r.serving)
            assertEquals(c.name, c.per100, r.per100)
            assertEquals(c.name, c.values, r.values.associate { it.nutrient.id to it.amount })
            assertEquals(c.name, c.levels, r.values.filter { it.level != null }.associate { it.nutrient.id to it.level!!.name })
            assertEquals(c.name, c.status, r.status.name)
        }
    }
}
