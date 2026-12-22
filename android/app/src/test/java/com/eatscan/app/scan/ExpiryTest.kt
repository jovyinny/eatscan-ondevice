package com.eatscan.app.scan

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File
import java.time.LocalDate

/** Runs the shared cases in models/rules/expiry_cases.json, the same ones the web tests use. */
class ExpiryTest {
    @Serializable
    data class Case(
        val name: String,
        val today: String,
        val lines: List<String>,
        val expiry: String?,
        val made: String?,
        val status: String,
        val daysLeft: Long?,
        val agree: Int,
    )

    private val rules = ExpiryRules.parse(File("../../models/rules/expiry.json").readText())
    private val cases = Json.decodeFromString<List<Case>>(File("../../models/rules/expiry_cases.json").readText())

    @Test fun `shared expiry cases`() {
        for (c in cases) {
            val r = readExpiry(c.lines, LocalDate.parse(c.today), rules)
            assertEquals(c.name, c.expiry, r.expiry?.toString())
            assertEquals(c.name, c.made, r.made?.toString())
            assertEquals(c.name, c.status, r.status.name)
            assertEquals(c.name, c.daysLeft, r.daysLeft)
            assertEquals(c.name, c.agree, r.agree)
        }
    }

    @Test fun `marks point at the dates in each line`() {
        val r = readExpiry(listOf("BEST BEFORE", "12 MAR 2027", "LOT 2318 EXP 12/03/27"), LocalDate.parse("2026-12-22"), rules)
        assertEquals(listOf(Mark(1, 0, 11, MarkKind.EXPIRY), Mark(2, 13, 21, MarkKind.EXPIRY)), r.marks.sortedBy { it.line })
    }
}
