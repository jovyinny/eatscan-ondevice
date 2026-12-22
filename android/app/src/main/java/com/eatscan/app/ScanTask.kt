package com.eatscan.app

import androidx.annotation.DrawableRes
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.ui.graphics.vector.ImageVector

enum class ScanTask(
    val title: String,
    val oneLiner: String,
    val icon: ImageVector,
    @DrawableRes val illustration: Int,
) {
    EXPIRY(
        "Expiry date",
        "Best before, use by",
        Icons.Rounded.EventAvailable,
        R.drawable.ill_expiry,
    ),
    INGREDIENTS(
        "Ingredients",
        "Allergens",
        Icons.Rounded.ReceiptLong,
        R.drawable.ill_ingredients,
    ),
}
