package com.eatscan.app.models

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.isActive
import kotlinx.coroutines.withContext
import java.io.File
import java.net.URL
import java.security.MessageDigest
import kotlin.coroutines.coroutineContext

enum class DownloadError { NETWORK, CHECK_FAILED, NO_SPACE }

class DownloadException(val error: DownloadError) : Exception(error.name)

/** Keeps each pack in its own folder; a pack counts as installed only when every file is present. */
class ModelStore(private val root: File) {
    fun dir(pack: ModelPack) = File(root, pack.id)

    fun isInstalled(pack: ModelPack): Boolean =
        pack.files.all { File(dir(pack), it.name).length() == it.size }

    fun delete(pack: ModelPack) {
        dir(pack).deleteRecursively()
    }

    suspend fun download(pack: ModelPack, onProgress: (Float) -> Unit) = withContext(Dispatchers.IO) {
        val folder = dir(pack).apply { mkdirs() }
        if (root.usableSpace < pack.size) throw DownloadException(DownloadError.NO_SPACE)
        var done = 0L
        for (file in pack.files) {
            val target = File(folder, file.name)
            if (target.length() == file.size) {
                done += file.size
                continue
            }
            val part = File(folder, "${file.name}.part")
            val digest = MessageDigest.getInstance("SHA-256")
            try {
                URL(file.url).openStream().use { input ->
                    part.outputStream().use { output ->
                        val buffer = ByteArray(64 * 1024)
                        while (true) {
                            coroutineContext.ensureActive()
                            val read = input.read(buffer)
                            if (read < 0) break
                            output.write(buffer, 0, read)
                            digest.update(buffer, 0, read)
                            done += read
                            onProgress(done.toFloat() / pack.size)
                        }
                    }
                }
            } catch (e: java.io.IOException) {
                part.delete()
                throw DownloadException(DownloadError.NETWORK)
            } finally {
                if (!coroutineContext.isActive) part.delete()
            }
            if (digest.digest().toHex() != file.sha256) {
                part.delete()
                throw DownloadException(DownloadError.CHECK_FAILED)
            }
            if (!part.renameTo(target)) {
                part.delete()
                throw DownloadException(DownloadError.NO_SPACE)
            }
        }
        onProgress(1f)
    }
}

private fun ByteArray.toHex() = joinToString("") { "%02x".format(it) }
