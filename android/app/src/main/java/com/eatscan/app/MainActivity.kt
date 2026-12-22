package com.eatscan.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.eatscan.app.models.ModelsViewModel
import com.eatscan.app.ui.HomeScreen
import com.eatscan.app.ui.ModelsScreen
import com.eatscan.app.ui.TaskScreen
import com.eatscan.app.ui.theme.EatScanTheme

private const val MOTION_MS = 320

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContent {
            EatScanTheme {
                val nav = rememberNavController()
                val models: ModelsViewModel = viewModel()
                NavHost(
                    nav,
                    startDestination = "home",
                    enterTransition = { slideInHorizontally(tween(MOTION_MS)) { it / 4 } + fadeIn(tween(MOTION_MS)) },
                    exitTransition = { slideOutHorizontally(tween(MOTION_MS)) { -it / 8 } + fadeOut(tween(MOTION_MS / 2)) },
                    popEnterTransition = { slideInHorizontally(tween(MOTION_MS)) { -it / 8 } + fadeIn(tween(MOTION_MS)) },
                    popExitTransition = { slideOutHorizontally(tween(MOTION_MS)) { it / 4 } + fadeOut(tween(MOTION_MS / 2)) },
                ) {
                    composable("home") {
                        HomeScreen(
                            onTask = { nav.navigate("task/${it.name}") },
                            onModels = { nav.navigate("models") },
                        )
                    }
                    composable("task/{id}") { entry ->
                        val task = ScanTask.valueOf(entry.arguments?.getString("id") ?: ScanTask.EXPIRY.name)
                        TaskScreen(task, models, onBack = { nav.popBackStack() })
                    }
                    composable("models") { ModelsScreen(models, onBack = { nav.popBackStack() }) }
                }
            }
        }
    }
}
