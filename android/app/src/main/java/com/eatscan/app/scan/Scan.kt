package com.eatscan.app.scan

import android.graphics.Bitmap
import com.eatscan.app.ScanTask
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.time.LocalDate

/** What a finished scan found: the text read, and the task's rule result when it has one. */
data class ScanOutput(val lines: List<TextLine>, val expiry: ExpiryResult?)

/** Tasks whose reading runs on device today. */
val ScanTask.reads get() = this == ScanTask.EXPIRY || this == ScanTask.INGREDIENTS || this == ScanTask.WATER

suspend fun runScan(task: ScanTask, packDir: File, photo: Bitmap, expiryRules: ExpiryRules): ScanOutput =
    withContext(Dispatchers.Default) {
        val lines = TextReader(packDir).use { it.read(photo) }
        val expiry = if (task == ScanTask.EXPIRY) readExpiry(lines.map { it.text }, LocalDate.now(), expiryRules) else null
        ScanOutput(lines, expiry)
    }
