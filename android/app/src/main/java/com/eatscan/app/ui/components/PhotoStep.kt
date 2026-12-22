package com.eatscan.app.ui.components

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material.icons.rounded.PhotoLibrary
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import com.eatscan.app.models.CheckedPhoto
import com.eatscan.app.models.QualityRules
import com.eatscan.app.models.Fix
import com.eatscan.app.models.Problem
import com.eatscan.app.models.checkPhoto
import kotlinx.coroutines.launch
import java.io.File

/** What the photo check is doing right now. */
sealed interface PhotoState {
    data object Empty : PhotoState
    data object Checking : PhotoState
    data class Checked(val photo: CheckedPhoto) : PhotoState
}

val Problem.mood get() = when (this) {
    Problem.TOO_DARK -> Mood.TOO_DARK
    Problem.GLARE -> Mood.GLARE
    Problem.BLURRY -> Mood.BLURRY
}

private val Fix.label get() = when (this) {
    Fix.LIGHT -> "Light"
    Fix.GLARE -> "Glare"
    Fix.SHARPEN -> "Sharpness"
}

/** Camera or gallery, then a check that fixes what it can and asks for a retake only when it must. */
@Composable
fun PhotoStep(enabled: Boolean, state: PhotoState, onState: (PhotoState) -> Unit, showCard: Boolean = true) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val rules = remember { QualityRules.parse(context.assets.open("quality.json").bufferedReader().readText()) }
    var shot by remember { mutableStateOf<Uri?>(null) }

    fun check(uri: Uri) {
        onState(PhotoState.Checking)
        scope.launch {
            val photo = checkPhoto(context, uri, rules)
            onState(if (photo == null) PhotoState.Empty else PhotoState.Checked(photo))
        }
    }

    val camera = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok -> if (ok) shot?.let(::check) }
    val gallery = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri -> uri?.let(::check) }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (showCard) AnimatedContent(
            targetState = state,
            contentKey = { if (it is PhotoState.Checked) it.photo else it::class },
            transitionSpec = { (fadeIn(tween(240)) + scaleIn(tween(240), 0.94f)) togetherWith fadeOut(tween(120)) },
            label = "photo",
        ) { current ->
            when (current) {
                PhotoState.Empty -> Spacer(Modifier.height(0.dp))
                PhotoState.Checking -> CheckCard(null, Mood.SCANNING, "Checking", "")
                is PhotoState.Checked -> {
                    val q = current.photo.quality
                    when {
                        q.retake != null -> CheckCard(current.photo, q.retake.mood, q.retake.mood.copy.title, q.retake.mood.copy.body)
                        q.fixes.isEmpty() -> CheckCard(current.photo, Mood.SUCCESS, "Clear", "")
                        else -> CheckCard(current.photo, Mood.SUCCESS, "Improved", q.fixes.joinToString(" · ") { it.label })
                    }
                }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Button(
                onClick = {
                    val file = File(context.cacheDir, "photos/shot.jpg").apply { parentFile?.mkdirs() }
                    shot = FileProvider.getUriForFile(context, "${context.packageName}.photos", file)
                    camera.launch(shot!!)
                },
                enabled = enabled,
                modifier = Modifier.weight(1f),
            ) {
                Icon(Icons.Rounded.CameraAlt, null, Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("Camera")
            }
            FilledTonalButton(
                onClick = { gallery.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) },
                enabled = enabled,
                modifier = Modifier.weight(1f),
            ) {
                Icon(Icons.Rounded.PhotoLibrary, null, Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("Gallery")
            }
        }
    }
}

@Composable
private fun CheckCard(photo: CheckedPhoto?, mood: Mood, title: String, body: String) {
    val colors = MaterialTheme.colorScheme
    Card(
        shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(containerColor = colors.surfaceContainerLow),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(84.dp).clip(MaterialTheme.shapes.medium), Alignment.Center) {
                if (photo != null) {
                    Image(photo.bitmap.asImageBitmap(), null, contentScale = ContentScale.Crop, modifier = Modifier.size(84.dp))
                }
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleMedium)
                if (body.isNotEmpty()) Text(body, style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant)
            }
            Mascot(mood, size = 64.dp)
        }
    }
}
