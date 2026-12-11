package se.claudeisland.phone

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.provider.Settings
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/**
 * Uppdaterar appen själv från GitHub (samma ställe som du laddade ner den ifrån).
 * Android installerar bara en ny version om den är signerad med samma nyckel som den du har, och frågar alltid dig först.
 * Filen kontrolleras också mot sin sha256 innan den installeras.
 */
object Updater {
    private const val BASE = "https://github.com/Lillkillen46/on/releases/download/telefon/"
    data class Info(val code: Long, val name: String, val sha256: String)

    fun installedCode(c: Context): Long {
        val pi = c.packageManager.getPackageInfo(c.packageName, 0)
        @Suppress("DEPRECATION") return if (Build.VERSION.SDK_INT >= 28) pi.longVersionCode else pi.versionCode.toLong()
    }
    fun installedName(c: Context): String = c.packageManager.getPackageInfo(c.packageName, 0).versionName ?: "?"

    private fun get(url: String, readMs: Int = 15000): HttpURLConnection {
        var u = url
        repeat(5) {
            val con = URL(u).openConnection() as HttpURLConnection
            con.instanceFollowRedirects = false; con.connectTimeout = 8000; con.readTimeout = readMs
            con.setRequestProperty("user-agent", "ClaudeIslandTelefon")
            val code = con.responseCode
            if (code in 300..399) { u = con.getHeaderField("Location") ?: throw Exception("ingen omdirigering"); con.disconnect(); if (!u.startsWith("https://")) throw Exception("osäker länk"); return@repeat }
            if (code != 200) { con.disconnect(); throw Exception("GitHub svarade $code") }
            return con
        }
        throw Exception("för många omdirigeringar")
    }

    /** Senaste versionen på GitHub, eller null om den inte går att nå. Körs i bakgrunden. */
    fun latest(): Info? = try {
        val con = get(BASE + "version.json")
        val j = JSONObject(con.inputStream.bufferedReader().use { it.readText() }); con.disconnect()
        Info(j.getLong("versionCode"), j.optString("versionName"), j.getString("sha256").lowercase())
    } catch (e: Exception) { null }

    /** Finns det en nyare version? Sparar svaret så att appen inte frågar GitHub hela tiden. */
    fun check(c: Context, force: Boolean = false): Info? {
        val p = c.getSharedPreferences("upd", Context.MODE_PRIVATE)
        if (!force && System.currentTimeMillis() - p.getLong("at", 0) < 6 * 3600e3) {
            val code = p.getLong("code", 0)
            return if (code > installedCode(c)) Info(code, p.getString("name", "") ?: "", p.getString("sha", "") ?: "") else null
        }
        val i = latest() ?: return null
        p.edit().putLong("at", System.currentTimeMillis()).putLong("code", i.code).putString("name", i.name).putString("sha", i.sha256).apply()
        return if (i.code > installedCode(c)) i else null
    }

    fun canInstall(c: Context) = Build.VERSION.SDK_INT < 26 || c.packageManager.canRequestPackageInstalls()
    fun askInstallPermission(a: Activity) = a.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.packageName)))

    /** Laddar ner, kontrollerar och lämnar över till Androids installation (som frågar dig). Körs i bakgrunden. */
    fun download(c: Context, info: Info, progress: (Int) -> Unit): String? {
        return try {
            val dir = File(c.cacheDir, "upd").apply { mkdirs(); listFiles()?.forEach { it.delete() } }
            val f = File(dir, "app.apk")
            val con = get(BASE + "ClaudeIsland-Telefon.apk", 60000)
            val total = con.contentLengthLong
            val md = MessageDigest.getInstance("SHA-256")
            con.inputStream.use { inp -> f.outputStream().use { out ->
                val buf = ByteArray(65536); var n: Int; var done = 0L; var lastPct = -1
                while (inp.read(buf).also { n = it } > 0) { out.write(buf, 0, n); md.update(buf, 0, n); done += n
                    if (total > 0) { val pct = (done * 100 / total).toInt(); if (pct != lastPct) { lastPct = pct; progress(pct) } } }
            } }
            con.disconnect()
            val sha = md.digest().joinToString("") { "%02x".format(it) }
            if (sha != info.sha256) { f.delete(); return "Filen stämde inte (fel kontrollsumma). Försök igen." }
            install(c, f); null
        } catch (e: Exception) { "Kunde inte ladda ner: ${e.message}" }
    }

    private fun install(c: Context, f: File) {
        val pi = c.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply { setAppPackageName(c.packageName) }
        val id = pi.createSession(params)
        pi.openSession(id).use { s ->
            s.openWrite("app.apk", 0, f.length()).use { out -> f.inputStream().use { it.copyTo(out) }; s.fsync(out) }
            // svaret går till appens eget fönster (som syns), annars stoppar Android 14+ rutan "Vill du uppdatera?"
            val cb = PendingIntent.getActivity(c, id, Intent(c, MainActivity::class.java).setAction(MainActivity.UPD).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP), PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            s.commit(cb.intentSender)
        }
    }

    /** Påminnelse i notisfältet (från bakgrunden) när en ny version finns. */
    fun notifyNew(c: Context, info: Info) {
        val p = c.getSharedPreferences("upd", Context.MODE_PRIVATE)
        if (p.getLong("notified", 0) == info.code) return
        p.edit().putLong("notified", info.code).apply()
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("upd", "Uppdateringar", NotificationManager.IMPORTANCE_DEFAULT))
        val open = PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE)
        try { nm.notify(4712, Notification.Builder(c, "upd").setSmallIcon(android.R.drawable.stat_sys_download_done).setContentTitle("Ny version av Claude Island Telefon")
            .setContentText("Version ${info.name} finns. Tryck för att uppdatera.").setContentIntent(open).setAutoCancel(true).build()) } catch (e: SecurityException) { }
    }
}

/** Svar från Androids installation: visar "Vill du uppdatera?"-rutan, eller säger hur det gick. */
class InstallResult : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, -999)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION") val confirm = if (Build.VERSION.SDK_INT >= 33) i.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java) else i.getParcelableExtra(Intent.EXTRA_INTENT)
                confirm?.let { c.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            }
            PackageInstaller.STATUS_SUCCESS -> { }
            else -> android.widget.Toast.makeText(c, "Uppdateringen gick inte: " + (i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "okänt fel"), android.widget.Toast.LENGTH_LONG).show()
        }
    }
}
