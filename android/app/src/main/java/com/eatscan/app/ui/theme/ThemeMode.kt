package com.eatscan.app.ui.theme

import android.content.Context
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf

/** The user's theme choice; SYSTEM follows the phone. */
enum class ThemeMode {
    SYSTEM, LIGHT, DARK;

    val next get() = entries[(ordinal + 1) % entries.size]

    companion object {
        private const val KEY = "theme"
        fun load(context: Context) = runCatching {
            valueOf(context.getSharedPreferences("eatscan", Context.MODE_PRIVATE).getString(KEY, null) ?: "SYSTEM")
        }.getOrDefault(SYSTEM)
        fun save(context: Context, mode: ThemeMode) =
            context.getSharedPreferences("eatscan", Context.MODE_PRIVATE).edit().putString(KEY, mode.name).apply()
    }
}

/** The current choice and how to change it, for the switch on the home bar. */
data class ThemeChoice(val mode: ThemeMode, val set: (ThemeMode) -> Unit)

val LocalThemeChoice = compositionLocalOf { ThemeChoice(ThemeMode.SYSTEM) {} }

/** True when the app draws dark, from the choice or else the phone. */
@Composable
fun isDark(): Boolean = when (LocalThemeChoice.current.mode) {
    ThemeMode.SYSTEM -> isSystemInDarkTheme()
    ThemeMode.LIGHT -> false
    ThemeMode.DARK -> true
}
