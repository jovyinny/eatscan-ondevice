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
    val photoHint: String,
    val resultHint: String,
) {
    EXPIRY(
        "Expiry date",
        "Read the date on a package",
        Icons.Rounded.EventAvailable,
        R.drawable.ill_expiry,
        "Point at the printed date. We fix dim light and warn you if it's blurry.",
        "You'll see the date and how many days are left.",
    ),
    INGREDIENTS(
        "Ingredients",
        "Check a label for allergens",
        Icons.Rounded.ReceiptLong,
        R.drawable.ill_ingredients,
        "Fit the ingredient list in the frame. Flat and well lit works best.",
        "You'll see any allergens we found, highlighted.",
    ),
}
