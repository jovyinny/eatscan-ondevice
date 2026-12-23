package com.eatscan.app.models

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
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
    val bitmap = context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) } ?: return null
    return upright(bitmap, context.contentResolver.openInputStream(uri)?.use { ExifInterface(it) })
}

/** Cameras save sideways and record how to turn the photo; apply that so text reads left to right. */
private fun upright(bitmap: Bitmap, exif: ExifInterface?): Bitmap {
    val matrix = Matrix()
    when (exif?.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
        ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
        ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
        ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
        ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
        ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
        ExifInterface.ORIENTATION_TRANSPOSE -> { matrix.postRotate(90f); matrix.postScale(-1f, 1f) }
        ExifInterface.ORIENTATION_TRANSVERSE -> { matrix.postRotate(270f); matrix.postScale(-1f, 1f) }
        else -> return bitmap
    }
    return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
}

private fun luma(bitmap: Bitmap): IntArray {
    val px = IntArray(bitmap.width * bitmap.height)
    bitmap.getPixels(px, 0, bitmap.width, 0, 0, bitmap.width, bitmap.height)
    return IntArray(px.size) { (Color.red(px[it]) * 299 + Color.green(px[it]) * 587 + Color.blue(px[it]) * 114) / 1000 }
}
