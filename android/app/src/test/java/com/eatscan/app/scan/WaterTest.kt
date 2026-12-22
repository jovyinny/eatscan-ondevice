package com.eatscan.app.scan

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File

/** Runs models/rules/water_cases.json, the same cases the web tests use. */
class WaterTest {
    @Serializable
    data class Case(val name: String, val lines: List<String>, val ph: Double?, val values: Map<String, Double>, val flags: List<String>, val status: String)

    private val rules = WaterRules.parse(File("../../models/rules/water.json").readText())
    private val cases = Json.decodeFromString<List<Case>>(File("../../models/rules/water_cases.json").readText())

    @Test fun `shared water cases`() {
        for (c in cases) {
            val r = readWater(c.lines, rules)
            assertEquals(c.name, c.ph, r.ph)
            assertEquals(c.name, c.values, r.values.associate { it.mineral.id to it.value })
            assertEquals(c.name, c.flags, r.flags)
            assertEquals(c.name, c.status, r.status.name)
        }
    }

    @Test fun `lists values in the rules order`() {
        assertEquals(listOf("CALCIUM", "MAGNESIUM", "SODIUM"), readWater(listOf("Sodium 6 Magnesium 9 Calcium 32"), rules).values.map { it.mineral.id })
    }
}
