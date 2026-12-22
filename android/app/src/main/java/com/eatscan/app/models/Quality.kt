package com.eatscan.app.models

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.pow

/** Thresholds shared with the web app, from models/rules/quality.json. */
@Serializable
data class QualityRules(
    val analyzeSide: Int,
    val fixLightBelowMean: Double,
    val retakeDarkBelowRange: Int,
    val glareLevel: Int,
    val reduceGlareAbove: Double,
    val retakeGlareAbove: Double,
    val sharpenBelow: Double,
    val retakeBlurBelow: Double,
) {
    companion object {
        fun parse(text: String): QualityRules = Json.decodeFromString(serializer(), text)
    }
}

/** What we improve before reading. */
enum class Fix { LIGHT, GLARE, SHARPEN }

/** What we cannot recover, so we ask for a retake. */
enum class Problem { TOO_DARK, GLARE, BLURRY }

/** Brightness, 1st and 99th percentile, glare share, and blur score normalised by contrast. */
data class Stats(val mean: Double, val low: Int, val high: Int, val glare: Double, val sharpness: Double)

data class Quality(val stats: Stats, val fixes: Set<Fix>, val retake: Problem?) {
    val usable get() = retake == null
}

fun measure(luma: IntArray, width: Int, height: Int, rules: QualityRules): Stats {
    val hist = IntArray(256)
    luma.forEach { hist[it.coerceIn(0, 255)]++ }
    val low = percentile(hist, luma.size, 0.01)
    val high = percentile(hist, luma.size, 0.99)
    val glare = (rules.glareLevel..255).sumOf { hist[it] }.toDouble() / luma.size
    val range = max(high - low, 1).toDouble()
    val sharpness = laplacianVariance(luma, width, height) * (255.0 / range).pow(2)
    return Stats(luma.average(), low, high, glare, sharpness)
}

/** Decides what to fix, and asks for a retake only when the photo cannot be recovered. */
fun assess(stats: Stats, rules: QualityRules): Quality {
    val dark = stats.mean < rules.fixLightBelowMean
    val retake = when {
        dark && stats.high - stats.low < rules.retakeDarkBelowRange -> Problem.TOO_DARK
        stats.glare > rules.retakeGlareAbove -> Problem.GLARE
        stats.sharpness < rules.retakeBlurBelow -> Problem.BLURRY
        else -> null
    }
    val fixes = buildSet {
        if (dark) add(Fix.LIGHT)
        if (stats.glare > rules.reduceGlareAbove) add(Fix.GLARE)
        if (stats.sharpness < rules.sharpenBelow) add(Fix.SHARPEN)
    }
    return Quality(stats, fixes, retake)
}

fun checkQuality(luma: IntArray, width: Int, height: Int, rules: QualityRules) = assess(measure(luma, width, height, rules), rules)

/** One lookup table per pixel value: contrast stretch and gamma for light, highlight roll-off for glare. */
fun toneTable(stats: Stats, fixes: Set<Fix>): IntArray {
    val table = IntArray(256) { it }
    if (Fix.LIGHT in fixes) {
        val range = max(stats.high - stats.low, 1).toDouble()
        val stretchedMean = ((stats.mean - stats.low) / range * 255.0).coerceIn(1.0, 254.0)
        val gamma = gammaFor(stretchedMean)
        for (v in 0..255) {
            val s = ((v - stats.low) / range).coerceIn(0.0, 1.0)
            table[v] = (255.0 * s.pow(gamma)).toInt()
        }
    }
    if (Fix.GLARE in fixes) {
        for (v in 0..255) if (table[v] > 200) table[v] = 200 + (table[v] - 200) / 2
    }
    return table
}

/** Gamma that moves a mean brightness to mid-grey. */
fun gammaFor(mean: Double): Double = ln(0.5) / ln((mean / 255.0).coerceIn(0.01, 0.99))

/** Unsharp mask on one channel: value plus the difference from its 3x3 box blur. */
fun sharpen(channel: IntArray, width: Int, height: Int, amount: Double = 1.0): IntArray {
    val out = channel.copyOf()
    for (y in 1 until height - 1) for (x in 1 until width - 1) {
        val i = y * width + x
        var sum = 0
        for (dy in -1..1) for (dx in -1..1) sum += channel[i + dy * width + dx]
        out[i] = (channel[i] + amount * (channel[i] - sum / 9.0)).toInt().coerceIn(0, 255)
    }
    return out
}

private fun percentile(hist: IntArray, total: Int, q: Double): Int {
    val target = total * q
    var seen = 0
    for (v in 0..255) {
        seen += hist[v]
        if (seen >= target) return v
    }
    return 255
}

private fun laplacianVariance(p: IntArray, w: Int, h: Int): Double {
    if (w < 3 || h < 3) return 0.0
    var sum = 0.0
    var sumSq = 0.0
    var n = 0
    for (y in 1 until h - 1) for (x in 1 until w - 1) {
        val i = y * w + x
        val v = (p[i - w] + p[i + w] + p[i - 1] + p[i + 1] - 4 * p[i]).toDouble()
        sum += v
        sumSq += v * v
        n++
    }
    val m = sum / n
    return sumSq / n - m * m
}
