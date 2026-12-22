package com.eatscan.app.models

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class QualityTest {
    private val rules = QualityRules.parse(File("../../models/rules/quality.json").readText())
    private val side = 64

    private fun checker(a: Int, b: Int) = IntArray(side * side) { i -> if ((i % side / 4 + i / side / 4) % 2 == 0) a else b }
    private fun check(p: IntArray) = checkQuality(p, side, side, rules)

    @Test fun `sharp and well lit needs nothing`() {
        val q = check(checker(60, 200))
        assertNull(q.retake)
        assertTrue(q.fixes.isEmpty())
    }

    @Test fun `dark but with detail gets its light fixed, no retake`() {
        val q = check(checker(5, 35))
        assertNull(q.retake)
        assertEquals(setOf(Fix.LIGHT), q.fixes)
    }

    @Test fun `almost black asks for a retake`() = assertEquals(Problem.TOO_DARK, check(checker(2, 8)).retake)

    @Test fun `flat image asks for a retake`() = assertEquals(Problem.BLURRY, check(IntArray(side * side) { 128 }).retake)

    @Test fun `some glare is reduced, mostly glare asks for a retake`() {
        val some = checker(60, 200).also { for (i in 0 until it.size / 4) it[i] = 255 }
        assertNull(check(some).retake)
        assertTrue(Fix.GLARE in check(some).fixes)
        val most = checker(60, 200).also { for (i in 0 until it.size * 2 / 3) it[i] = 255 }
        assertEquals(Problem.GLARE, check(most).retake)
    }

    @Test fun `light fix stretches a dark range to full and lifts the mean`() {
        val stats = Stats(mean = 20.0, low = 5, high = 35, glare = 0.0, sharpness = 4000.0)
        val t = toneTable(stats, setOf(Fix.LIGHT))
        assertEquals(0, t[5])
        assertEquals(255, t[35])
        assertTrue(t[20] in 110..145)
    }

    @Test fun `sharpen raises edge contrast`() {
        val edge = IntArray(16) { if (it % 4 < 2) 80 else 160 }
        val s = sharpen(edge, 4, 4)
        assertTrue(s[5] < 80 && s[6] > 160)
    }
}
