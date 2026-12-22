package com.eatscan.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val Light = lightColorScheme(
    primary = Color(0xFF1B6C46),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFA6F2C3),
    onPrimaryContainer = Color(0xFF002111),
    secondaryContainer = Color(0xFFCFE9D8),
    onSecondaryContainer = Color(0xFF0B2016),
    tertiaryContainer = Color(0xFFD6E3FF),
    onTertiaryContainer = Color(0xFF001B3E),
    background = Color(0xFFF7FAF5),
    surface = Color(0xFFF7FAF5),
    surfaceContainerLow = Color(0xFFF0F4EF),
    surfaceContainer = Color(0xFFEAEFE9),
    error = Color(0xFFBA1A1A),
)

private val Dark = darkColorScheme(
    primary = Color(0xFF8AD5A8),
    onPrimary = Color(0xFF003920),
    primaryContainer = Color(0xFF005232),
    onPrimaryContainer = Color(0xFFA6F2C3),
    secondaryContainer = Color(0xFF2F4A3B),
    onSecondaryContainer = Color(0xFFCFE9D8),
    tertiaryContainer = Color(0xFF2E4775),
    onTertiaryContainer = Color(0xFFD6E3FF),
    background = Color(0xFF0F1511),
    surface = Color(0xFF0F1511),
    surfaceContainerLow = Color(0xFF171D19),
    surfaceContainer = Color(0xFF1B211D),
)

private val AppShapes = Shapes(
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(20.dp),
    large = RoundedCornerShape(28.dp),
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
        else -> if (dark) Accent(Color(0xFF5C4200), Color(0xFFFFDDB3)) else Accent(Color(0xFFFFDDB3), Color(0xFF2A1800))
    }
}
