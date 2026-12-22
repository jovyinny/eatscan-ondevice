package com.eatscan.app.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutLinearInEasing
import androidx.compose.animation.core.LinearOutSlowInEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.DocumentScanner
import androidx.compose.material.icons.rounded.FactCheck
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.PhotoCamera
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.eatscan.app.ui.theme.accentFor
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private data class Stage(val icon: ImageVector, val label: String, val mood: Mood, val linger: Long)

/** Photo, Check (light and blur), Scan (model), Rules (our validation), Tips. */
private val STAGES = listOf(
    Stage(Icons.Rounded.PhotoCamera, "Photo", Mood.HELLO, 300),
    Stage(Icons.Rounded.Tune, "Check", Mood.SCANNING, 350),
    Stage(Icons.Rounded.DocumentScanner, "Scan", Mood.SCANNING, 350),
    Stage(Icons.Rounded.FactCheck, "Rules", Mood.ESTIMATE, 750),
    Stage(Icons.Rounded.Lightbulb, "Tips", Mood.SUCCESS, 2000),
)
private const val RULES = 3

/** Where the real scan is: a stage index (0 Photo .. 4 Tips) and how Sprout feels there. */
data class FlowLive(val stage: Int, val mood: Mood)

const val STAGE_CHECK = 1
const val STAGE_SCAN = 2

/**
 * Sprout hops through the scan flow: arcs between stages, squashes on landing.
 * With no [live] state it plays the demo loop; with one it follows the real work.
 */
@Composable
fun FlowStrip(modifier: Modifier = Modifier, live: FlowLive? = null) {
    val colors = MaterialTheme.colorScheme
    val amber = accentFor(1)
    val pos = remember { Animatable(0f) }
    val lift = remember { Animatable(0f) }
    val squash = remember { Animatable(1f) }
    var reached by remember { mutableIntStateOf(0) }
    var mood by remember { mutableStateOf(Mood.HELLO) }

    suspend fun hopTo(target: Int) = coroutineScope {
        // Anticipation: crouch before jumping.
        squash.animateTo(0.86f, tween(90))
        launch { squash.animateTo(1.08f, tween(140)) }
        launch { pos.animateTo(target.toFloat(), tween(440, easing = LinearOutSlowInEasing)) }
        lift.animateTo(1f, tween(220, easing = LinearOutSlowInEasing))
        lift.animateTo(0f, tween(220, easing = FastOutLinearInEasing))
        reached = target
        squash.snapTo(0.8f)
        launch { squash.animateTo(1f, spring(dampingRatio = 0.3f, stiffness = Spring.StiffnessMediumLow)) }
    }

    LaunchedEffect(live) {
        if (live != null) {
            // Follow the real scan: hop stage by stage to where the work is, then hold its mood.
            while (reached != live.stage) {
                hopTo(reached + if (live.stage > reached) 1 else -1)
            }
            mood = live.mood
            return@LaunchedEffect
        }
        while (true) {
            reached = 0
            mood = Mood.HELLO
            pos.snapTo(0f)
            delay(900)
            for (i in 1 until STAGES.size) {
                hopTo(i)
                mood = STAGES[i].mood
                delay(STAGES[i].linger)
            }
        }
    }

    BoxWithConstraints(modifier.fillMaxWidth().padding(horizontal = 8.dp)) {
        val node = 40.dp
        val step = (maxWidth - node) / (STAGES.size - 1)
        val mascot = 40.dp
        Column {
            Box(Modifier.fillMaxWidth().height(mascot + 14.dp)) {
                Box(
                    Modifier
                        // Read animated values only in layout and draw, so frames skip recomposition.
                        .offset {
                            IntOffset(
                                (step * pos.value + (node - mascot) / 2).roundToPx(),
                                (14.dp - 22.dp * lift.value).roundToPx(),
                            )
                        }
                        .graphicsLayer {
                            scaleY = squash.value
                            scaleX = 2f - squash.value
                            transformOrigin = TransformOrigin(0.5f, 1f)
                        },
                ) { Mascot(mood, size = mascot) }
            }
            Box(Modifier.fillMaxWidth().height(node)) {
                Canvas(Modifier.fillMaxWidth().height(node)) {
                    val y = size.height / 2
                    val start = node.toPx() / 2
                    val end = size.width - node.toPx() / 2
                    drawLine(colors.surfaceContainerHigh, Offset(start, y), Offset(end, y), 6f, StrokeCap.Round)
                    val filled = start + (end - start) * pos.value / (STAGES.size - 1)
                    drawLine(colors.primary, Offset(start, y), Offset(filled, y), 6f, StrokeCap.Round)
                }
                STAGES.forEachIndexed { i, stage ->
                    val on = i <= reached
                    val accent = if (i == RULES) amber.container to amber.content else colors.primaryContainer to colors.onPrimaryContainer
                    val bg by animateColorAsState(if (on) accent.first else colors.surfaceContainerHigh, tween(200), label = "bg")
                    val fg by animateColorAsState(if (on) accent.second else colors.onSurfaceVariant, tween(200), label = "fg")
                    val scale by animateFloatAsState(
                        if (i == reached) 1.18f else 1f,
                        spring(dampingRatio = 0.35f, stiffness = Spring.StiffnessMedium),
                        label = "pop",
                    )
                    Box(
                        Modifier.offset(x = step * i).size(node)
                            .graphicsLayer { scaleX = scale; scaleY = scale }
                            .clip(CircleShape).background(bg),
                        Alignment.Center,
                    ) { Icon(stage.icon, null, Modifier.size(20.dp), tint = fg) }
                }
            }
            Box(Modifier.fillMaxWidth().padding(top = 6.dp)) {
                STAGES.forEachIndexed { i, stage ->
                    Text(
                        stage.label,
                        style = MaterialTheme.typography.labelSmall,
                        color = if (i <= reached) colors.onSurface else colors.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.offset(x = step * i - 12.dp).width(node + 24.dp),
                    )
                }
            }
        }
    }
}
