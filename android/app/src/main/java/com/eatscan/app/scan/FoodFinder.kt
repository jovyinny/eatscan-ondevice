package com.eatscan.app.scan

import ai.onnxruntime.OnnxJavaType
import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import ai.onnxruntime.TensorInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Rect
import android.util.Half
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.roundToInt

/** Runs the YOLO pack in [dir] on a photo. Boxes come back in photo pixels, before any food rule. */
class FoodFinder(dir: File) : AutoCloseable {
    private val env = OrtEnvironment.getEnvironment()
    private val session = env.createSession(dir.listFiles { f -> f.extension == "onnx" }!!.single().path, OrtSession.SessionOptions())
    private val half = (session.inputInfo.values.single().info as TensorInfo).type == OnnxJavaType.FLOAT16

    fun find(photo: Bitmap, minScore: Float, iou: Float, size: Int = 640): List<Detection> {
        // Letterbox: keep the aspect ratio, pad with grey.
        val r = size.toFloat() / maxOf(photo.width, photo.height)
        val w = (photo.width * r).roundToInt()
        val h = (photo.height * r).roundToInt()
        val px = (size - w) / 2
        val py = (size - h) / 2
        val box = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        Canvas(box).apply { drawColor(Color.rgb(114, 114, 114)); drawBitmap(photo, null, Rect(px, py, px + w, py + h), null) }
        val pixels = IntArray(size * size).also { box.getPixels(it, 0, size, 0, 0, size, size) }
        box.recycle()

        val plane = size * size
        val values = FloatArray(3 * plane)
        for (i in 0 until plane) {
            val c = pixels[i]
            values[i] = (c shr 16 and 0xFF) / 255f
            values[plane + i] = (c shr 8 and 0xFF) / 255f
            values[2 * plane + i] = (c and 0xFF) / 255f
        }
        val shape = longArrayOf(1, 3, size.toLong(), size.toLong())
        val input = if (half) {
            val buf = ByteBuffer.allocateDirect(values.size * 2).order(ByteOrder.nativeOrder())
            for (v in values) buf.putShort(Half.toHalf(v))
            buf.rewind()
            OnnxTensor.createTensor(env, buf, shape, OnnxJavaType.FLOAT16)
        } else {
            OnnxTensor.createTensor(env, java.nio.FloatBuffer.wrap(values), shape)
        }
        // Output is [1, 4 + classes, anchors]: centre x, centre y, width, height, then one score per class.
        val out = input.use { t -> session.run(mapOf(session.inputNames.single() to t)).use { res ->
            val o = res[0] as OnnxTensor
            val dims = (o.info as TensorInfo).shape
            Triple(o.floatBuffer.let { b -> FloatArray(b.remaining()).also { b.get(it) } }, dims[1].toInt(), dims[2].toInt())
        } }
        val (data, rows, anchors) = out
        val found = mutableListOf<Detection>()
        for (a in 0 until anchors) {
            var best = -1
            var score = minScore
            for (c in 4 until rows) {
                val s = data[c * anchors + a]
                if (s > score) { score = s; best = c - 4 }
            }
            if (best < 0) continue
            val cx = data[a]; val cy = data[anchors + a]; val bw = data[2 * anchors + a]; val bh = data[3 * anchors + a]
            fun x(v: Float) = ((v - px) / r).roundToInt().coerceIn(0, photo.width)
            fun y(v: Float) = ((v - py) / r).roundToInt().coerceIn(0, photo.height)
            found += Detection(best, score, intArrayOf(x(cx - bw / 2), y(cy - bh / 2), x(cx + bw / 2), y(cy + bh / 2)))
        }
        return nonMaxSuppress(found, iou)
    }

    override fun close() = session.close()
}
