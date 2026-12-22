package com.eatscan.app.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.eatscan.app.design.Tokens

/** Sprout, the EatScan mascot. Each mood matches a state the app can be in. */
enum class Mood { HELLO, SCANNING, SUCCESS, ESTIMATE, ALERT, BLURRY, TOO_DARK, GLARE, OFFLINE, NOT_FOUND }

private val Body = Tokens.Mascot.body
private val BodyShade = Tokens.Mascot.bodyShade
private val Leaf = Tokens.Mascot.leaf
private val LeafLight = Tokens.Mascot.leafLight
private val Ink = Tokens.Mascot.ink
private val Cheek = Tokens.Mascot.cheek
private val Amber = Tokens.Mascot.amber
private val Sky = Tokens.Mascot.sky
private val Alert = Tokens.Mascot.alert

@Composable
fun Mascot(mood: Mood, modifier: Modifier = Modifier, size: Dp = 120.dp) {
    val backdrop = MaterialTheme.colorScheme.surfaceContainerLow
    val motion = rememberInfiniteTransition(label = "mascot")
    val bob by motion.animateFloat(
        -1.5f, 1.5f,
        infiniteRepeatable(tween(1400), RepeatMode.Reverse),
        label = "bob",
    )
    val blink by motion.animateFloat(
        1f, 1f,
        infiniteRepeatable(
            keyframes {
                durationMillis = 3600
                1f at 3300
                0.1f at 3400
                1f at 3500
            },
        ),
        label = "blink",
    )
    val swing by motion.animateFloat(
        -1f, 1f,
        infiniteRepeatable(tween(700), RepeatMode.Reverse),
        label = "swing",
    )
    val spin by motion.animateFloat(
        0f, 360f,
        infiniteRepeatable(tween(1600, easing = LinearEasing)),
        label = "spin",
    )
    Canvas(modifier.size(size)) {
        scale(this.size.minDimension / 100f, pivot = Offset.Zero) {
            translate(top = bob) { drawSprout(mood, blink, swing, spin, backdrop) }
        }
    }
}

private fun DrawScope.drawSprout(mood: Mood, blink: Float, swing: Float, spin: Float, backdrop: Color) {
    drawOval(Color.Black.copy(alpha = 0.08f), Offset(26f, 88f), Size(48f, 7f))
    drawLine(Leaf, Offset(50f, 34f), Offset(50f, 22f), 3f, StrokeCap.Round)
    rotate(-25f + swing * 4f, Offset(50f, 24f)) {
        drawOval(Leaf, Offset(50f, 14f), Size(16f, 9f))
    }
    rotate(25f - swing * 4f, Offset(50f, 24f)) {
        drawOval(LeafLight, Offset(36f, 16f), Size(13f, 8f))
    }
    drawOval(Body, Offset(20f, 30f), Size(60f, 58f))
    drawOval(BodyShade, Offset(30f, 66f), Size(40f, 18f))
    drawCircle(Cheek.copy(alpha = 0.7f), 4.5f, Offset(33f, 65f))
    drawCircle(Cheek.copy(alpha = 0.7f), 4.5f, Offset(67f, 65f))

    val line = Stroke(2.6f, cap = StrokeCap.Round)
    when (mood) {
        Mood.SUCCESS, Mood.HELLO -> {
            arc(Offset(41f, 57f), 5f, 200f, 140f, line)
            arc(Offset(59f, 57f), 5f, 200f, 140f, line)
        }
        Mood.BLURRY -> {
            spiral(Offset(41f, 55f), spin)
            spiral(Offset(59f, 55f), -spin)
        }
        Mood.TOO_DARK -> {
            drawLine(Ink, Offset(36f, 56f), Offset(45f, 56f), 2.6f, StrokeCap.Round)
            drawLine(Ink, Offset(55f, 56f), Offset(64f, 56f), 2.6f, StrokeCap.Round)
        }
        Mood.OFFLINE -> {
            eyes(blink)
            drawLine(Ink, Offset(35f, 49f), Offset(44f, 46f), 2.2f, StrokeCap.Round)
            drawLine(Ink, Offset(65f, 49f), Offset(56f, 46f), 2.2f, StrokeCap.Round)
        }
        Mood.SCANNING -> eyes(blink, look = swing * 2f)
        Mood.ALERT -> {
            drawCircle(Ink, 4.5f, Offset(41f, 55f))
            drawCircle(Ink, 4.5f, Offset(59f, 55f))
            drawCircle(Color.White, 1.6f, Offset(40f, 53.5f))
            drawCircle(Color.White, 1.6f, Offset(58f, 53.5f))
        }
        Mood.GLARE -> {
            val squint = Path().apply {
                moveTo(36f, 52f); lineTo(44f, 55.5f); lineTo(36f, 59f)
                moveTo(64f, 52f); lineTo(56f, 55.5f); lineTo(64f, 59f)
            }
            drawPath(squint, Ink, style = line)
        }
        Mood.ESTIMATE -> {
            eyes(blink, look = 2f)
            drawLine(Ink, Offset(55f, 45f), Offset(64f, 47f), 2.2f, StrokeCap.Round)
        }
        Mood.NOT_FOUND -> {
            eyes(blink)
            drawLine(Ink, Offset(55f, 46f), Offset(64f, 44f), 2.2f, StrokeCap.Round)
        }
    }

    when (mood) {
        Mood.HELLO, Mood.SUCCESS -> arc(Offset(50f, 64f), 7f, 20f, 140f, line)
        Mood.SCANNING -> drawCircle(Ink, 2.6f, Offset(50f, 68f))
        Mood.BLURRY -> wave(Offset(42f, 69f))
        Mood.TOO_DARK -> drawOval(Ink, Offset(46f, 66f), Size(8f, 5f), style = line)
        Mood.OFFLINE -> arc(Offset(50f, 74f), 7f, 210f, 120f, line)
        Mood.NOT_FOUND -> drawLine(Ink, Offset(45f, 69f), Offset(55f, 67f), 2.6f, StrokeCap.Round)
        Mood.ESTIMATE -> arc(Offset(54f, 64f), 5f, 30f, 110f, line)
        Mood.GLARE -> drawLine(Ink, Offset(45f, 68f), Offset(55f, 68f), 2.6f, StrokeCap.Round)
        Mood.ALERT -> drawOval(Ink, Offset(46f, 65f), Size(8f, 7f), style = line)
    }

    when (mood) {
        Mood.HELLO -> rotate(swing * 18f, Offset(78f, 62f)) {
            drawLine(Body, Offset(78f, 62f), Offset(90f, 46f), 8f, StrokeCap.Round)
        }
        Mood.SCANNING -> translate(left = swing * 6f) {
            drawCircle(Color.White.copy(alpha = 0.6f), 9f, Offset(74f, 70f))
            drawCircle(Ink, 9f, Offset(74f, 70f), style = Stroke(3f))
            drawLine(Ink, Offset(80f, 77f), Offset(88f, 86f), 4f, StrokeCap.Round)
        }
        Mood.SUCCESS -> {
            sparkle(Offset(16f, 34f), 5f + swing * 1.5f, Amber)
            sparkle(Offset(84f, 30f), 4f - swing * 1.2f, Leaf)
            sparkle(Offset(88f, 62f), 3f + swing, Amber)
        }
        Mood.BLURRY -> {
            drawLine(Sky, Offset(8f, 50f), Offset(15f, 50f), 2.4f, StrokeCap.Round)
            drawLine(Sky, Offset(6f, 60f), Offset(14f, 60f), 2.4f, StrokeCap.Round)
            drawLine(Sky, Offset(86f, 50f), Offset(93f, 50f), 2.4f, StrokeCap.Round)
            drawLine(Sky, Offset(87f, 60f), Offset(95f, 60f), 2.4f, StrokeCap.Round)
        }
        Mood.TOO_DARK -> {
            drawCircle(Amber, 9f, Offset(82f, 22f))
            drawCircle(backdrop, 8f, Offset(86f, 19f))
            translate(top = swing * 2f) {
                val z = Path().apply { moveTo(68f, 10f); lineTo(75f, 10f); lineTo(68f, 17f); lineTo(75f, 17f) }
                drawPath(z, Sky, style = Stroke(2f, cap = StrokeCap.Round))
            }
        }
        Mood.OFFLINE -> {
            drawCircle(Sky.copy(alpha = 0.25f), 7f, Offset(78f, 20f))
            drawCircle(Sky.copy(alpha = 0.25f), 9f, Offset(86f, 22f))
            drawRoundRect(Sky.copy(alpha = 0.25f), Offset(72f, 21f), Size(22f, 8f))
            drawLine(Alert, Offset(72f, 14f), Offset(94f, 32f), 2.6f, StrokeCap.Round)
        }
        Mood.ALERT -> translate(top = swing * 2f) {
            drawLine(Alert, Offset(84f, 12f), Offset(84f, 28f), 4f, StrokeCap.Round)
            drawCircle(Alert, 2.4f, Offset(84f, 35f))
        }
        Mood.GLARE -> {
            drawCircle(Amber, 7f, Offset(82f, 20f))
            rotate(spin, Offset(82f, 20f)) {
                for (k in 0 until 8) rotate(k * 45f, Offset(82f, 20f)) {
                    drawLine(Amber, Offset(82f, 8f), Offset(82f, 4f), 2.4f, StrokeCap.Round)
                }
            }
        }
        Mood.ESTIMATE -> translate(top = swing * 2f) {
            listOf(17f, 25f).forEach { y ->
                val p = Path().apply {
                    moveTo(74f, y)
                    quadraticTo(78f, y - 4f, 82f, y)
                    quadraticTo(86f, y + 4f, 90f, y)
                }
                drawPath(p, Amber, style = Stroke(3f, cap = StrokeCap.Round))
            }
        }
        Mood.NOT_FOUND -> translate(top = swing * 2f) {
            val q = Path().apply {
                moveTo(76f, 18f)
                cubicTo(76f, 10f, 90f, 10f, 89f, 18f)
                cubicTo(88f, 23f, 82f, 23f, 82f, 29f)
            }
            drawPath(q, Amber, style = Stroke(3f, cap = StrokeCap.Round))
            drawCircle(Amber, 1.8f, Offset(82f, 35f))
        }
    }
}

private fun DrawScope.eyes(blink: Float, look: Float = 0f) {
    listOf(41f, 59f).forEach { x ->
        val h = 9f * blink
        drawOval(Ink, Offset(x - 3.5f + look, 55f - h / 2), Size(7f, h))
        if (blink > 0.5f) drawCircle(Color.White, 1.3f, Offset(x - 1f + look, 53.5f))
    }
}

private fun DrawScope.arc(center: Offset, r: Float, start: Float, sweep: Float, stroke: Stroke) =
    drawArc(Ink, start, sweep, false, Offset(center.x - r, center.y - r), Size(r * 2, r * 2), style = stroke)

private fun DrawScope.spiral(center: Offset, angle: Float) = rotate(angle, center) {
    val p = Path()
    for (i in 0..40) {
        val t = i / 40f * 4f * Math.PI.toFloat()
        val r = 0.9f * t
        val x = center.x + r * kotlin.math.cos(t)
        val y = center.y + r * kotlin.math.sin(t)
        if (i == 0) p.moveTo(x, y) else p.lineTo(x, y)
    }
    drawPath(p, Ink, style = Stroke(1.8f, cap = StrokeCap.Round))
}

private fun DrawScope.wave(start: Offset) {
    val p = Path().apply {
        moveTo(start.x, start.y)
        quadraticTo(start.x + 2f, start.y - 3f, start.x + 4f, start.y)
        quadraticTo(start.x + 6f, start.y + 3f, start.x + 8f, start.y)
        quadraticTo(start.x + 10f, start.y - 3f, start.x + 12f, start.y)
        quadraticTo(start.x + 14f, start.y + 3f, start.x + 16f, start.y)
    }
    drawPath(p, Ink, style = Stroke(2.4f, cap = StrokeCap.Round))
}

private fun DrawScope.sparkle(c: Offset, r: Float, color: Color) {
    val p = Path().apply {
        moveTo(c.x, c.y - r)
        quadraticTo(c.x, c.y, c.x + r, c.y)
        quadraticTo(c.x, c.y, c.x, c.y + r)
        quadraticTo(c.x, c.y, c.x - r, c.y)
        quadraticTo(c.x, c.y, c.x, c.y - r)
        close()
    }
    drawPath(p, color)
}
