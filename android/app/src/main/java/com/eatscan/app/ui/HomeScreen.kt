package com.eatscan.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.eatscan.app.ScanTask

@Composable
fun HomeScreen(onTask: (ScanTask) -> Unit, onModels: () -> Unit) {
    Column(
        Modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text("What do you want to scan?", style = MaterialTheme.typography.headlineSmall)
        ScanTask.entries.forEach { task ->
            Card(onClick = { onTask(task) }, modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(20.dp)) {
                    Text(task.title, style = MaterialTheme.typography.titleLarge)
                    Text(task.oneLiner, style = MaterialTheme.typography.bodyMedium)
                }
            }
        }
        TextButton(onClick = onModels) { Text("Manage downloaded models") }
    }
}
