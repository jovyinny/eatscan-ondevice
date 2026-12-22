package com.eatscan.app.scan

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File

/** Runs models/rules/foods_cases.json, the same cases the web tests use. */
class FoodsTest {
    @Serializable
    data class Found(val cls: Int, val score: Float)

    @Serializable
    data class Case(val name: String, val detections: List<Found>, val items: Map<String, Int>, val kcal: Int, val status: String)

    private val rules = FoodRules.parse(File("../../models/rules/foods.json").readText())
    private val cases = Json.decodeFromString<List<Case>>(File("../../models/rules/foods_cases.json").readText())

    @Test fun `shared food cases`() {
        for (c in cases) {
            val r = readFoods(c.detections.map { Detection(it.cls, it.score) }, rules)
            assertEquals(c.name, c.items, r.items.associate { it.food.id to it.count })
            assertEquals(c.name, c.kcal, r.kcal)
            assertEquals(c.name, c.status, r.status.name)
        }
    }

    @Test fun `one name per item and no whole-photo boxes`() {
        val orange = Detection(49, 0.8f, intArrayOf(0, 0, 100, 100))
        val sameAsApple = Detection(47, 0.5f, intArrayOf(5, 5, 100, 100))
        val wholeBowl = Detection(46, 0.6f, intArrayOf(0, 0, 1000, 1000))
        val apple = Detection(47, 0.7f, intArrayOf(500, 500, 600, 600))
        assertEquals(listOf(orange, apple), cleanFoods(listOf(sameAsApple, wholeBowl, orange, apple), 1000, 1000, rules))
        assertEquals(listOf(wholeBowl), cleanFoods(listOf(wholeBowl), 1000, 1000, rules))
    }

    @Test fun `overlapping boxes of one food count once`() {
        val a = Detection(47, 0.9f, intArrayOf(0, 0, 100, 100))
        val b = Detection(47, 0.6f, intArrayOf(5, 5, 100, 100))
        val c = Detection(49, 0.5f, intArrayOf(5, 5, 100, 100))
        assertEquals(listOf(a, c), nonMaxSuppress(listOf(b, c, a), 0.45f))
    }
}
