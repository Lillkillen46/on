package se.claudeisland.phone

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.OpenableColumns
import android.widget.Toast
import java.util.concurrent.Executors

/** "Dela → Claude Island": skickar text, länkar och filer krypterat till datorn. Visar inget eget fönster. */
class ShareActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (!Link.paired(this)) { Toast.makeText(this, "Koppla telefonen till ön först", Toast.LENGTH_LONG).show(); finish(); return }
        val text = intent.getStringExtra(Intent.EXTRA_TEXT)
        val uris = ArrayList<Uri>()
        @Suppress("DEPRECATION")
        when (intent.action) {
            Intent.ACTION_SEND -> (if (Build.VERSION.SDK_INT >= 33) intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java) else intent.getParcelableExtra(Intent.EXTRA_STREAM))?.let { uris.add(it) }
            Intent.ACTION_SEND_MULTIPLE -> (if (Build.VERSION.SDK_INT >= 33) intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java) else intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM))?.let { uris.addAll(it) }
        }
        Toast.makeText(this, "Skickar till datorn…", Toast.LENGTH_SHORT).show()
        Sender.send(applicationContext, if (uris.isEmpty()) text else null, uris)
        finish()
    }
}

/** Gemensam för Dela-menyn och knapparna i appen. */
object Sender {
    private val bg = Executors.newSingleThreadExecutor()

    fun send(c: Context, text: String?, uris: List<Uri>) = bg.execute {
        val res = mutableListOf<String>()
        if (!text.isNullOrBlank()) res.add(if (Link.sendTextToPc(c, text)) "Texten skickad ✓" else "Texten gick inte fram: " + Link.lastError(c))
        for (u in uris) {
            val name = nameOf(c, u)
            val err = try {
                val data = c.contentResolver.openInputStream(u)?.use { it.readBytes() } ?: throw Exception("kunde inte läsa filen")
                Link.sendFileToPc(c, name, data)
            } catch (e: OutOfMemoryError) { "filen är för stor" } catch (e: Exception) { e.message ?: "fel" }
            res.add(if (err == null) "$name skickad ✓" else "$name: $err")
        }
        val msg = res.joinToString("\n").ifEmpty { "Inget att skicka" }
        android.os.Handler(c.mainLooper).post { Toast.makeText(c, msg, Toast.LENGTH_LONG).show() }
    }

    private fun nameOf(c: Context, u: Uri): String = try {
        c.contentResolver.query(u, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null }
    } catch (e: Exception) { null } ?: (u.lastPathSegment ?: "fil")
}
