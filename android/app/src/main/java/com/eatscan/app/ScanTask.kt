package com.eatscan.app

enum class ScanTask(val title: String, val oneLiner: String) {
    EXPIRY("Expiry date", "Read the date on a package"),
    INGREDIENTS("Ingredients", "Check a label for allergens"),
}
