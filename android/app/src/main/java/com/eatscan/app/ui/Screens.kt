package com.eatscan.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.eatscan.app.ScanTask

@Composable
private fun Page(title: String, onBack: () -> Unit, content: @Composable () -> Unit) {
    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        TextButton(onClick = onBack) { Text("Back") }
        Text(title, style = MaterialTheme.typography.headlineSmall)
        content()
    }
}

@Composable
fun TaskScreen(task: ScanTask, onBack: () -> Unit) = Page(task.title, onBack) {
    listOf("1  Get model", "2  Take photo", "3  See result").forEach { Text(it) }
}

@Composable
fun ModelsScreen(onBack: () -> Unit) = Page("Models", onBack) {
    Text("No models downloaded yet.")
}
