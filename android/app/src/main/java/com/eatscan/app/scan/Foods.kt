package com.eatscan.app.scan

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/** From models/rules/foods.json: which detector classes are food, with a typical portion and how to keep it. */
@Serializable
data class FoodRules(val minScore: Float, val iou: Float, val crossIou: Float, val maxArea: Float, val foods: List<Food>) {
    companion object {
        fun parse(text: String): FoodRules = Json.decodeFromString(serializer(), text)
    }
}

@Serializable
data class Food(
    val cls: Int, val id: String, val name: String, val portion: String,
    val kcal: Int, val protein: Double, val carbs: Double, val fat: Double,
    val keep: String, val days: Int,
    /** Box and row colour, fixed per food so it reads the same on every screen. */
    val color: String = "#FFFFFF",
)

/** One box from the food finder, in photo pixels: left, top, right, bottom. */
data class Detection(val cls: Int, val score: Float, val box: IntArray = IntArray(4))

enum class FoodStatus { ESTIMATE, NOT_FOUND }

data class FoodItem(val food: Food, val count: Int)

data class FoodResult(val items: List<FoodItem>, val kcal: Int, val protein: Double, val carbs: Double, val fat: Double, val status: FoodStatus)

/** Counts the foods found and adds up a typical portion of each; an estimate, never a measurement. */
fun readFoods(found: List<Detection>, rules: FoodRules): FoodResult {
    val byCls = rules.foods.associateBy { it.cls }
    val counts = found.filter { it.score >= rules.minScore }.mapNotNull { byCls[it.cls] }.groupingBy { it }.eachCount()
    val items = rules.foods.mapNotNull { f -> counts[f]?.let { FoodItem(f, it) } }
    return FoodResult(
        items = items,
        kcal = items.sumOf { it.food.kcal * it.count },
        protein = items.sumOf { it.food.protein * it.count },
        carbs = items.sumOf { it.food.carbs * it.count },
        fat = items.sumOf { it.food.fat * it.count },
        status = if (items.isEmpty()) FoodStatus.NOT_FOUND else FoodStatus.ESTIMATE,
    )
}

/**
 * Cleans raw boxes: one name per item (the surest wins when boxes of different foods mostly overlap),
 * and no box that covers most of the photo unless it is the only food found.
 */
fun cleanFoods(found: List<Detection>, photoW: Int, photoH: Int, rules: FoodRules): List<Detection> {
    val known = rules.foods.map { it.cls }.toSet()
    val kept = mutableListOf<Detection>()
    for (d in found.filter { it.cls in known && it.score >= rules.minScore }.sortedByDescending { it.score }) {
        if (kept.none { overlap(it.box, d.box) > rules.crossIou }) kept += d
    }
    val area = photoW.toFloat() * photoH
    val small = kept.filter { (it.box[2] - it.box[0]).toFloat() * (it.box[3] - it.box[1]) <= rules.maxArea * area }
    return small.ifEmpty { kept }
}

/** Keeps the strongest box among same-class boxes that overlap more than [iou]. */
fun nonMaxSuppress(found: List<Detection>, iou: Float): List<Detection> {
    val kept = mutableListOf<Detection>()
    for (d in found.sortedByDescending { it.score }) {
        if (kept.none { it.cls == d.cls && overlap(it.box, d.box) > iou }) kept += d
    }
    return kept
}

private fun overlap(a: IntArray, b: IntArray): Float {
    val w = (minOf(a[2], b[2]) - maxOf(a[0], b[0])).coerceAtLeast(0)
    val h = (minOf(a[3], b[3]) - maxOf(a[1], b[1])).coerceAtLeast(0)
    val inter = w.toFloat() * h
    val union = (a[2] - a[0]).toFloat() * (a[3] - a[1]) + (b[2] - b[0]).toFloat() * (b[3] - b[1]) - inter
    return if (union <= 0f) 0f else inter / union
}
