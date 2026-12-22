package com.eatscan.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionLayout
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DocumentScanner
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.rounded.DocumentScanner
import androidx.compose.material.icons.rounded.Memory
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.eatscan.app.models.ModelsViewModel
import com.eatscan.app.ui.HomeScreen
import com.eatscan.app.ui.ModelsScreen
import com.eatscan.app.ui.StatesScreen
import com.eatscan.app.ui.TaskScreen
import com.eatscan.app.ui.components.LocalRouteScope
import com.eatscan.app.ui.components.LocalSharedScope
import com.eatscan.app.ui.components.MOTION_MS
import com.eatscan.app.ui.theme.EatScanTheme
import com.eatscan.app.ui.theme.isDark
import com.eatscan.app.ui.theme.LocalThemeChoice
import com.eatscan.app.ui.theme.ThemeChoice
import com.eatscan.app.ui.theme.ThemeMode
import androidx.activity.SystemBarStyle
import androidx.compose.runtime.setValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.LaunchedEffect

private enum class Tab(val route: String, val label: String, val selected: ImageVector, val idle: ImageVector) {
    SCAN("home", "Scan", Icons.Rounded.DocumentScanner, Icons.Outlined.DocumentScanner),
    MODELS("models", "Models", Icons.Rounded.Memory, Icons.Outlined.Memory),
}

private fun NavHostController.openTab(route: String) = navigate(route) {
    popUpTo(graph.findStartDestination().id) { saveState = true }
    launchSingleTop = true
    restoreState = true
}

class MainActivity : ComponentActivity() {
    @OptIn(ExperimentalSharedTransitionApi::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen().setOnExitAnimationListener { splash ->
            splash.view.animate()
                .alpha(0f).scaleX(1.08f).scaleY(1.08f)
                .setDuration(MOTION_MS.toLong())
                .withEndAction { splash.remove() }
                .start()
        }
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            var themeMode by remember { mutableStateOf(ThemeMode.load(this)) }
            CompositionLocalProvider(LocalThemeChoice provides ThemeChoice(themeMode) { themeMode = it; ThemeMode.save(this, it) }) {
            val dark = isDark()
            // Status and nav bar icons follow the chosen theme, not only the phone's.
            LaunchedEffect(dark) {
                val bars = if (dark) SystemBarStyle.dark(android.graphics.Color.TRANSPARENT)
                else SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT)
                enableEdgeToEdge(bars, bars)
            }
            EatScanTheme {
                val nav = rememberNavController()
                val models: ModelsViewModel = viewModel()
                val entry by nav.currentBackStackEntryAsState()
                val route = entry?.destination?.route
                Scaffold(
                    contentWindowInsets = WindowInsets(0, 0, 0, 0),
                    bottomBar = {
                        AnimatedVisibility(
                            visible = Tab.entries.any { it.route == route },
                            enter = slideInVertically(tween(MOTION_MS)) { it } + fadeIn(),
                            exit = slideOutVertically(tween(MOTION_MS)) { it } + fadeOut(),
                        ) {
                            NavigationBar {
                                Tab.entries.forEach { tab ->
                                    val selected = route == tab.route
                                    NavigationBarItem(
                                        selected = selected,
                                        onClick = { nav.openTab(tab.route) },
                                        icon = { Icon(if (selected) tab.selected else tab.idle, null) },
                                        label = { Text(tab.label) },
                                    )
                                }
                            }
                        }
                    },
                ) { inner ->
                    SharedTransitionLayout(
                        Modifier.padding(bottom = inner.calculateBottomPadding()).consumeWindowInsets(inner),
                    ) {
                        CompositionLocalProvider(LocalSharedScope provides this) {
                            NavHost(
                                nav,
                                startDestination = Tab.SCAN.route,
                                enterTransition = { slideInHorizontally(tween(MOTION_MS)) { it / 4 } + fadeIn(tween(MOTION_MS)) },
                                exitTransition = { slideOutHorizontally(tween(MOTION_MS)) { -it / 8 } + fadeOut(tween(MOTION_MS / 2)) },
                                popEnterTransition = { slideInHorizontally(tween(MOTION_MS)) { -it / 8 } + fadeIn(tween(MOTION_MS)) },
                                popExitTransition = { slideOutHorizontally(tween(MOTION_MS)) { it / 4 } + fadeOut(tween(MOTION_MS / 2)) },
                            ) {
                                composable(Tab.SCAN.route) {
                                    CompositionLocalProvider(LocalRouteScope provides this) {
                                        HomeScreen(
                                            models,
                                            onTask = { nav.navigate("task/${it.name}") },
                                            onModels = { nav.openTab(Tab.MODELS.route) },
                                            onStates = { nav.navigate("states") },
                                        )
                                    }
                                }
                                composable("task/{id}") { entry ->
                                    val task = ScanTask.valueOf(entry.arguments?.getString("id") ?: ScanTask.EXPIRY.name)
                                    CompositionLocalProvider(LocalRouteScope provides this) {
                                        TaskScreen(task, models, onBack = { nav.popBackStack() })
                                    }
                                }
                                composable(Tab.MODELS.route) { ModelsScreen(models) }
                                if (BuildConfig.DEBUG) {
                                    composable("states") { StatesScreen(onBack = { nav.popBackStack() }) }
                                }
                            }
                        }
                    }
                }
            }
            }
        }
    }
}
