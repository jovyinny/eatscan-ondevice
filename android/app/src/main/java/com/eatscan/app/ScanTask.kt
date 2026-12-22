package com.eatscan.app

import androidx.annotation.DrawableRes
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.Kitchen
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.WaterDrop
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
    NUTRITION(
        "Nutrition",
        "Meal estimate",
        Icons.Rounded.Restaurant,
        R.drawable.ill_nutrition,
    ),
    STORAGE(
        "Storage",
        "Keep it fresh",
        Icons.Rounded.Kitchen,
        R.drawable.ill_storage,
    ),
    WATER(
        "Water",
        "pH, minerals",
        Icons.Rounded.WaterDrop,
        R.drawable.ill_water,
    ),
}
