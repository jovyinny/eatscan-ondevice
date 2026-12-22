package com.eatscan.app.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** Words shown with each mood, kept short and plain. */
data class StateCopy(val title: String, val body: String)

val Mood.copy: StateCopy
    get() = when (this) {
        Mood.HELLO -> StateCopy("Hi!", "")
        Mood.SCANNING -> StateCopy("Reading…", "")
        Mood.SUCCESS -> StateCopy("Done", "")
        Mood.ESTIMATE -> StateCopy("Estimate", "")
        Mood.BLURRY -> StateCopy("Blurry", "Hold steady")
        Mood.TOO_DARK -> StateCopy("Too dark", "More light")
        Mood.GLARE -> StateCopy("Glare", "Tilt a little")
        Mood.ALERT -> StateCopy("Expired", "")
        Mood.OFFLINE -> StateCopy("Offline", "")
        Mood.NOT_FOUND -> StateCopy("Nothing found", "Move closer")
    }

@Composable
fun StateView(
    mood: Mood,
    modifier: Modifier = Modifier,
    mascotSize: Dp = 140.dp,
    action: String? = null,
    onAction: () -> Unit = {},
) {
    Column(
        modifier.fillMaxWidth().padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Mascot(mood, size = mascotSize)
        Text(mood.copy.title, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center)
        if (mood.copy.body.isNotEmpty()) Text(
            mood.copy.body,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
        )
        if (action != null) {
            Spacer(Modifier.height(8.dp))
            Button(onClick = onAction) { Text(action) }
        }
    }
}
