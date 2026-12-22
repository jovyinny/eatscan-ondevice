package com.eatscan.app.ui.components

import androidx.annotation.DrawableRes
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp

@Composable
fun Hero(@DrawableRes illustration: Int, tint: Color, modifier: Modifier = Modifier) {
    val surface = MaterialTheme.colorScheme.surfaceContainerLow
    Box(
        modifier
            .fillMaxWidth()
            .height(180.dp)
            .clip(MaterialTheme.shapes.large)
            .background(Brush.verticalGradient(listOf(tint.copy(alpha = 0.55f), surface))),
        contentAlignment = Alignment.Center,
    ) {
        Image(painterResource(illustration), contentDescription = null, modifier = Modifier.padding(12.dp))
    }
}
