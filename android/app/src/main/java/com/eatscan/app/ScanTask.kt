package com.eatscan.app

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.ui.graphics.vector.ImageVector

enum class ScanTask(val title: String, val oneLiner: String, val icon: ImageVector) {
    EXPIRY("Expiry date", "Read the date on a package", Icons.Rounded.EventAvailable),
    INGREDIENTS("Ingredients", "Check a label for allergens", Icons.Rounded.ReceiptLong),
}
