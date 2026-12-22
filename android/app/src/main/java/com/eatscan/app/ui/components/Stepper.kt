package com.eatscan.app.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

enum class StepState { DONE, CURRENT, LOCKED }

@Composable
fun StepItem(
    number: Int,
    title: String,
    state: StepState,
    isLast: Boolean = false,
    content: @Composable () -> Unit = {},
) {
    val colors = MaterialTheme.colorScheme
    val badge by animateColorAsState(
        when (state) {
            StepState.DONE -> colors.primary
            StepState.CURRENT -> colors.primaryContainer
            StepState.LOCKED -> colors.surfaceContainer
        },
        tween(MOTION_MS),
        label = "badge",
    )
    val line by animateColorAsState(
        if (state == StepState.DONE) colors.primary else colors.surfaceContainer,
        tween(MOTION_MS),
        label = "line",
    )
    val text = if (state == StepState.LOCKED) colors.onSurfaceVariant.copy(alpha = 0.6f) else colors.onSurface
    Row(Modifier.height(IntrinsicSize.Min)) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Surface(shape = CircleShape, color = badge, modifier = Modifier.size(34.dp)) {
                Box(contentAlignment = Alignment.Center) {
                    if (state == StepState.DONE) {
                        Icon(Icons.Rounded.Check, null, tint = colors.onPrimary, modifier = Modifier.size(18.dp))
                    } else {
                        Text("$number", style = MaterialTheme.typography.labelLarge, color = text)
                    }
                }
            }
            if (!isLast) {
                Surface(
                    color = line,
                    shape = RoundedCornerShape(2.dp),
                    modifier = Modifier.width(3.dp).fillMaxHeight().padding(vertical = 6.dp),
                ) {}
            }
        }
        Spacer(Modifier.width(16.dp))
        Column(Modifier.weight(1f).padding(top = 5.dp, bottom = if (isLast) 0.dp else 24.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = text)
            Spacer(Modifier.height(10.dp))
            content()
        }
    }
}
