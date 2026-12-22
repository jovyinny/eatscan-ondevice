package com.eatscan.app.models

import com.eatscan.app.ScanTask
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.security.MessageDigest

class ModelStoreTest {
    @get:Rule val tmp = TemporaryFolder()

    private fun source(name: String, body: String): File = tmp.newFile(name).apply { writeText(body) }

    private fun sha(text: String) =
        MessageDigest.getInstance("SHA-256").digest(text.toByteArray()).joinToString("") { "%02x".format(it) }

    private fun pack(vararg files: ModelFile) = ModelPack("p", "P", "s", "MIT", listOf(ScanTask.EXPIRY), files.toList())

    @Test
    fun downloadsVerifiesAndDeletes() = runTest {
        val a = source("a.bin", "hello")
        val b = source("b.bin", "world!")
        val p = pack(
            ModelFile("a", a.toURI().toString(), sha("hello"), 5),
            ModelFile("b", b.toURI().toString(), sha("world!"), 6),
        )
        val store = ModelStore(tmp.newFolder("models"))
        val progress = mutableListOf<Float>()

        store.download(p) { progress += it }

        assertTrue(store.isInstalled(p))
        assertEquals(1f, progress.last())
        assertTrue(progress.zipWithNext().all { (x, y) -> y >= x })
        store.delete(p)
        assertFalse(store.isInstalled(p))
    }

    @Test
    fun rejectsChecksumMismatchAndLeavesNothing() = runTest {
        val a = source("a.bin", "hello")
        val p = pack(ModelFile("a", a.toURI().toString(), sha("other"), 5))
        val store = ModelStore(tmp.newFolder("models"))
        try {
            store.download(p) {}
            fail("expected a checksum failure")
        } catch (e: DownloadException) {
            assertEquals(DownloadError.CHECK_FAILED, e.error)
        }
        assertFalse(store.isInstalled(p))
        assertTrue(store.dir(p).listFiles().orEmpty().isEmpty())
    }

    @Test
    fun missingSourceIsNetworkError() = runTest {
        val p = pack(ModelFile("a", File(tmp.root, "nope").toURI().toString(), sha("x"), 1))
        try {
            ModelStore(tmp.newFolder("models")).download(p) {}
            fail("expected a network failure")
        } catch (e: DownloadException) {
            assertEquals(DownloadError.NETWORK, e.error)
        }
    }

    @Test
    fun bundledCatalogMapsEveryTaskToAPack() {
        val catalog = Catalog.parse(File("../../models/catalog/catalog.json").readText())
        ScanTask.entries.forEach { assertTrue(catalog.packFor(it) != null) }
        catalog.packs.flatMap { it.files }.forEach {
            assertTrue(it.url.startsWith("https://"))
            assertEquals(64, it.sha256.length)
        }
    }
}
