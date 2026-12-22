package com.eatscan.app.models

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.max

/** A picked photo after the check, improved where it could be. */
data class CheckedPhoto(val bitmap: Bitmap, val quality: Quality)

suspend fun checkPhoto(context: Context, uri: Uri, rules: QualityRules): CheckedPhoto? = withContext(Dispatchers.Default) {
    val photo = decodeScaled(context, uri, 1600) ?: return@withContext null
    val small = Bitmap.createScaledBitmap(photo, rules.analyzeSide, rules.analyzeSide * photo.height / photo.width, true)
    val quality = checkQuality(luma(small), small.width, small.height, rules)
    val improved = if (quality.usable && quality.fixes.isNotEmpty()) improve(photo, quality) else photo
    CheckedPhoto(improved, quality)
}

/** Applies the planned fixes on the full photo: tone table first, then sharpening. */
private fun improve(bitmap: Bitmap, quality: Quality): Bitmap {
    val w = bitmap.width
    val h = bitmap.height
    val px = IntArray(w * h)
    bitmap.getPixels(px, 0, w, 0, 0, w, h)
    val table = toneTable(quality.stats, quality.fixes)
    var r = IntArray(px.size)
    var g = IntArray(px.size)
    var b = IntArray(px.size)
    // Tone-map brightness only and scale RGB by the same factor, so colours keep their hue.
    for (i in px.indices) {
        val c = px[i]
        val l = (Color.red(c) * 299 + Color.green(c) * 587 + Color.blue(c) * 114) / 1000
        val k = table[l] / max(l, 1).toDouble()
        r[i] = (Color.red(c) * k).toInt().coerceIn(0, 255)
        g[i] = (Color.green(c) * k).toInt().coerceIn(0, 255)
        b[i] = (Color.blue(c) * k).toInt().coerceIn(0, 255)
    }
    if (Fix.SHARPEN in quality.fixes) {
        r = sharpen(r, w, h)
        g = sharpen(g, w, h)
        b = sharpen(b, w, h)
    }
    for (i in px.indices) px[i] = Color.rgb(r[i], g[i], b[i])
    return Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)
}

private fun decodeScaled(context: Context, uri: Uri, maxSide: Int): Bitmap? {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
    if (bounds.outWidth <= 0) return null
    var sample = 1
    while (max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
    val options = BitmapFactory.Options().apply { inSampleSize = sample }
    return context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) }
}

private fun luma(bitmap: Bitmap): IntArray {
    val px = IntArray(bitmap.width * bitmap.height)
    bitmap.getPixels(px, 0, bitmap.width, 0, 0, bitmap.width, bitmap.height)
    return IntArray(px.size) { (Color.red(px[it]) * 299 + Color.green(px[it]) * 587 + Color.blue(px[it]) * 114) / 1000 }
}
