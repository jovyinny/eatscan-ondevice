package com.eatscan.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import com.eatscan.app.design.Tokens

private val Light = with(Tokens.Light) {
    lightColorScheme(
        primary = primary, onPrimary = onPrimary,
        primaryContainer = primaryContainer, onPrimaryContainer = onPrimaryContainer,
        secondaryContainer = secondaryContainer, onSecondaryContainer = onSecondaryContainer,
        tertiaryContainer = tertiaryContainer, onTertiaryContainer = onTertiaryContainer,
        background = background, surface = surface,
        surfaceContainerLow = surfaceContainerLow, surfaceContainer = surfaceContainer,
        onSurface = onSurface, onSurfaceVariant = onSurfaceVariant, error = error,
    )
}

private val Dark = with(Tokens.Dark) {
    darkColorScheme(
        primary = primary, onPrimary = onPrimary,
        primaryContainer = primaryContainer, onPrimaryContainer = onPrimaryContainer,
        secondaryContainer = secondaryContainer, onSecondaryContainer = onSecondaryContainer,
        tertiaryContainer = tertiaryContainer, onTertiaryContainer = onTertiaryContainer,
        background = background, surface = surface,
        surfaceContainerLow = surfaceContainerLow, surfaceContainer = surfaceContainer,
        onSurface = onSurface, onSurfaceVariant = onSurfaceVariant, error = error,
    )
}

private val AppShapes = Shapes(
    small = RoundedCornerShape(Tokens.radiusSmall),
    medium = RoundedCornerShape(Tokens.radiusMedium),
    large = RoundedCornerShape(Tokens.radiusLarge),
)

@Composable
fun EatScanTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (isSystemInDarkTheme()) Dark else Light,
        shapes = AppShapes,
        content = content,
    )
}

/** Container and content colours for a task accent, so each scan keeps its own tint. */
data class Accent(val container: Color, val content: Color)

@Composable
fun accentFor(index: Int): Accent {
    val dark = isSystemInDarkTheme()
    return when (index % 2) {
        0 -> Accent(MaterialTheme.colorScheme.primaryContainer, MaterialTheme.colorScheme.onPrimaryContainer)
        else -> if (dark) {
            Accent(Tokens.AmberDark.container, Tokens.AmberDark.content)
        } else {
            Accent(Tokens.AmberLight.container, Tokens.AmberLight.content)
        }
    }
}
