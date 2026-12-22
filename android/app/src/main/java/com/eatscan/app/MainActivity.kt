package com.eatscan.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.MaterialTheme
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.eatscan.app.ui.HomeScreen
import com.eatscan.app.ui.ModelsScreen
import com.eatscan.app.ui.TaskScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                val nav = rememberNavController()
                NavHost(nav, startDestination = "home") {
                    composable("home") {
                        HomeScreen(
                            onTask = { nav.navigate("task/${it.name}") },
                            onModels = { nav.navigate("models") },
                        )
                    }
                    composable("task/{id}") { entry ->
                        val task = ScanTask.valueOf(entry.arguments?.getString("id") ?: ScanTask.EXPIRY.name)
                        TaskScreen(task, onBack = { nav.popBackStack() })
                    }
                    composable("models") { ModelsScreen(onBack = { nav.popBackStack() }) }
                }
            }
        }
    }
}
