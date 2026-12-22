package com.eatscan.app.ui.components

import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Modifier

const val MOTION_MS = com.eatscan.app.design.Tokens.MOTION_MS

@OptIn(ExperimentalSharedTransitionApi::class)
val LocalSharedScope = compositionLocalOf<SharedTransitionScope?> { null }
val LocalRouteScope = compositionLocalOf<AnimatedVisibilityScope?> { null }

/** Lets an element glide between screens that use the same key. */
@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
fun Modifier.shared(key: String): Modifier {
    val shared = LocalSharedScope.current ?: return this
    val route = LocalRouteScope.current ?: return this
    return with(shared) { this@shared.sharedElement(rememberSharedContentState(key), route) }
}
