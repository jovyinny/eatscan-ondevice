package com.eatscan.app.scan

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.graphics.Bitmap
import android.graphics.Color
import java.io.File
import java.nio.FloatBuffer
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** One read line; box is left, top, right, bottom in photo pixels. */
data class TextLine(val text: String, val confidence: Float, val box: IntArray = IntArray(4))

/**
 * PaddleOCR on device: the detector finds text boxes, the recogniser reads each one.
 * Same steps as the web app and the Python prototype used to pin the model's inputs.
 */
class TextReader(dir: File) : AutoCloseable {
    private val env = OrtEnvironment.getEnvironment()
    private val det = env.createSession(File(dir, "det.onnx").path, OrtSession.SessionOptions())
    private val rec = env.createSession(File(dir, "rec.onnx").path, OrtSession.SessionOptions())
    // Each pack ships one character list; index 0 is the CTC blank and the last class is a space.
    private val chars = listOf("") + dir.listFiles { f -> f.name.endsWith(".txt") }!!.single().readLines() + " "

    fun read(photo: Bitmap): List<TextLine> = detect(photo).mapNotNull { box ->
        val (x1, y1, x2, y2) = box
        val crop = Bitmap.createBitmap(photo, x1, y1, x2 - x1, y2 - y1)
        recognise(levelled(crop)).copy(box = box).takeIf { it.text.isNotBlank() }
    }

    private fun detect(img: Bitmap, maxSide: Int = 960, thresh: Float = 0.3f, boxThresh: Float = 0.5f, unclip: Float = 1.6f): List<IntArray> {
        val s = min(1f, maxSide.toFloat() / max(img.width, img.height))
        val rw = max(32, (img.width * s / 32).roundToInt() * 32)
        val rh = max(32, (img.height * s / 32).roundToInt() * 32)
        val input = chw(Bitmap.createScaledBitmap(img, rw, rh, true), floatArrayOf(0.485f, 0.456f, 0.406f), floatArrayOf(0.229f, 0.224f, 0.225f))
        val prob = OnnxTensor.createTensor(env, FloatBuffer.wrap(input), longArrayOf(1, 3, rh.toLong(), rw.toLong())).use { t ->
            det.run(mapOf("x" to t)).use { out -> (out[0] as OnnxTensor).floatBuffer.let { b -> FloatArray(b.remaining()).also(b::get) } }
        }
        val seen = BooleanArray(prob.size)
        val boxes = mutableListOf<IntArray>()
        val stack = IntArray(prob.size)
        for (start in prob.indices) {
            if (prob[start] <= thresh || seen[start]) continue
            var top = 0
            stack[top++] = start
            seen[start] = true
            var minX = rw; var minY = rh; var maxX = 0; var maxY = 0
            var sum = 0f; var n = 0
            while (top > 0) {
                val i = stack[--top]
                val x = i % rw; val y = i / rw
                minX = min(minX, x); maxX = max(maxX, x); minY = min(minY, y); maxY = max(maxY, y)
                sum += prob[i]; n++
                for (j in intArrayOf(i - rw, i + rw, if (x > 0) i - 1 else -1, if (x < rw - 1) i + 1 else -1)) {
                    if (j in prob.indices && !seen[j] && prob[j] > thresh) { seen[j] = true; stack[top++] = j }
                }
            }
            val bw = maxX + 1 - minX; val bh = maxY + 1 - minY
            if (min(bw, bh) < 3 || sum / n < boxThresh) continue
            val d = bw * bh * unclip / (2 * (bw + bh))
            val sx = img.width.toFloat() / rw; val sy = img.height.toFloat() / rh
            boxes += intArrayOf(
                ((minX - d) * sx).toInt().coerceIn(0, img.width - 1),
                ((minY - d) * sy).toInt().coerceIn(0, img.height - 1),
                ((maxX + 1 + d) * sx).toInt().coerceIn(1, img.width),
                ((maxY + 1 + d) * sy).toInt().coerceIn(1, img.height),
            )
        }
        // Reading order: rows top to bottom, then left to right.
        return boxes.sortedWith(compareBy({ (it[1] / 20f).roundToInt() }, { it[0] }))
    }

    /** A line much taller than wide is sideways text: turn it to read left to right, as PaddleOCR does. */
    private fun levelled(crop: Bitmap): Bitmap =
        if (crop.height < crop.width * 1.5f) crop
        else Bitmap.createBitmap(crop, 0, 0, crop.width, crop.height, android.graphics.Matrix().apply { postRotate(90f) }, true)

    private fun recognise(crop: Bitmap): TextLine {
        val w = ceil(48f * crop.width / crop.height).toInt().coerceIn(16, 1600)
        val input = chw(Bitmap.createScaledBitmap(crop, w, 48, true), floatArrayOf(0.5f, 0.5f, 0.5f), floatArrayOf(0.5f, 0.5f, 0.5f))
        val (steps, classes, scores) = OnnxTensor.createTensor(env, FloatBuffer.wrap(input), longArrayOf(1, 3, 48, w.toLong())).use { t ->
            rec.run(mapOf("x" to t)).use { out ->
                val tensor = out[0] as OnnxTensor
                val shape = tensor.info.shape
                Triple(shape[1].toInt(), shape[2].toInt(), tensor.floatBuffer.let { b -> FloatArray(b.remaining()).also(b::get) })
            }
        }
        // CTC greedy decode: best class per step, drop blanks and repeats.
        val text = StringBuilder()
        var confSum = 0f; var count = 0; var prev = 0
        for (t in 0 until steps) {
            var best = 0; var bestScore = -1f
            for (c in 0 until classes) {
                val v = scores[t * classes + c]
                if (v > bestScore) { bestScore = v; best = c }
            }
            if (best != 0 && best != prev && best < chars.size) { text.append(chars[best]); confSum += bestScore; count++ }
            prev = best
        }
        return TextLine(text.toString(), if (count == 0) 0f else confSum / count)
    }

    /** BGR planes, scaled to 0..1 then normalised, as PaddleOCR expects. */
    private fun chw(b: Bitmap, mean: FloatArray, std: FloatArray): FloatArray {
        val n = b.width * b.height
        val px = IntArray(n).also { b.getPixels(it, 0, b.width, 0, 0, b.width, b.height) }
        val out = FloatArray(3 * n)
        for (i in 0 until n) {
            val c = px[i]
            out[i] = (Color.blue(c) / 255f - mean[0]) / std[0]
            out[n + i] = (Color.green(c) / 255f - mean[1]) / std[1]
            out[2 * n + i] = (Color.red(c) / 255f - mean[2]) / std[2]
        }
        return out
    }

    override fun close() {
        det.close()
        rec.close()
    }
}
