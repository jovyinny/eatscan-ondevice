package com.eatscan.app.scan

import android.content.res.AssetManager
import android.graphics.Bitmap
import com.eatscan.app.BuildConfig
import com.eatscan.app.ScanTask
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.time.LocalDate

/** Every rule file from models/rules, read once from the app assets. */
class Rules(
    val expiry: ExpiryRules,
    val allergens: AllergenRules,
    val water: WaterRules,
    val foods: FoodRules,
    val nutrition: NutritionRules,
) {
    companion object {
        fun load(assets: AssetManager): Rules {
            fun text(name: String) = assets.open(name).bufferedReader().use { it.readText() }
            return Rules(
                ExpiryRules.parse(text("expiry.json")),
                AllergenRules.parse(text("allergens.json")),
                WaterRules.parse(text("water.json")),
                FoodRules.parse(text("foods.json")),
                NutritionRules.parse(text("nutrition.json")),
            )
        }
    }
}

/** What a finished scan found: read text or food boxes, the spans to light up, and the answer. */
data class ScanOutput(
    val lines: List<TextLine> = emptyList(),
    val found: List<Detection> = emptyList(),
    /** The foods the rules know, by detector class: name and colour for the boxes. */
    val foods: Map<Int, Food> = emptyMap(),
    val marks: List<Mark> = emptyList(),
    val verdict: Verdict = Verdict(Tone.NONE, "Nothing found", "Move closer", emptyList()),
)

val ScanTask.findsFood get() = this == ScanTask.NUTRITION || this == ScanTask.STORAGE

suspend fun runScan(task: ScanTask, packDir: File, photo: Bitmap, rules: Rules): ScanOutput =
    withContext(Dispatchers.Default) {
        val start = System.nanoTime()
        val out = if (task.findsFood) {
            val raw = FoodFinder(packDir).use { it.find(photo, rules.foods.minScore, rules.foods.iou) }
            val found = cleanFoods(raw, photo.width, photo.height, rules.foods)
            ScanOutput(found = found, foods = rules.foods.foods.associateBy { it.cls }, verdict = verdictOf(readFoods(found, rules.foods), storage = task == ScanTask.STORAGE))
        } else {
            val lines = TextReader(packDir).use { it.read(photo) }
            val text = lines.map { it.text }
            when (task) {
                ScanTask.INGREDIENTS -> readAllergens(text, rules.allergens).let {
                    val nutrition = readNutrition(rowsOf(lines), rules.nutrition)
                    ScanOutput(lines, marks = it.marks, verdict = verdictOf(it, nutrition, lines.size))
                }
                ScanTask.WATER -> readWater(text, rules.water).let { ScanOutput(lines, marks = it.marks, verdict = verdictOf(it)) }
                else -> readExpiry(text, LocalDate.now(), rules.expiry).let { ScanOutput(lines, marks = it.marks, verdict = verdictOf(it, lines)) }
            }
        }
        if (BuildConfig.DEBUG) {
            android.util.Log.d("EatScan", "${packDir.name} ${task.name} in ${(System.nanoTime() - start) / 1_000_000} ms")
        }
        out
    }
