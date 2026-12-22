package com.eatscan.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.eatscan.app.ScanTask
import com.eatscan.app.ui.components.AppPage

@Composable
fun TaskScreen(task: ScanTask, onBack: () -> Unit) = AppPage(task.title, onBack) { padding ->
    Column(Modifier.padding(padding).padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        listOf("1  Get model", "2  Take photo", "3  See result").forEach { Text(it) }
    }
}

@Composable
fun ModelsScreen(onBack: () -> Unit) = AppPage("Models", onBack) { padding ->
    Text("No models downloaded yet.", Modifier.padding(padding).padding(horizontal = 20.dp))
}
