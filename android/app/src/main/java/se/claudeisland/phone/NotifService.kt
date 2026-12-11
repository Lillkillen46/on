package se.claudeisland.phone

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.RemoteInput
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.webkit.MimeTypeMap
import org.json.JSONObject
import java.io.File
import java.security.MessageDigest
import java.util.concurrent.Executors

/**
 * Körs i bakgrunden så länge appen har åtkomst till notiser:
 *  - skickar telefonens notiser krypterat till ön (med "svara"-id om notisen går att svara på)
 *  - skickar batterinivån när den ändras
 *  - hämtar svar, text och filer som ön skickar hit
 */
class NotifService : NotificationListenerService() {
    private val worker = Executors.newSingleThreadExecutor()
    private val recent = LinkedHashMap<String, Long>()
    private val replies = object : LinkedHashMap<String, Notification.Action>(64, 0.75f, true) {
        override fun removeEldestEntry(e: MutableMap.MutableEntry<String, Notification.Action>?) = size > 60
    }
    @Volatile private var running = false
    private var poller: Thread? = null
    private var btServer: Thread? = null
    private var batRx: BroadcastReceiver? = null
    private var lastBat = -1; private var lastPlug: Boolean? = null; private var lastBatAt = 0L
    @Volatile private var batSent = false
    private var updAt = 0L

    // ---------- notiser till datorn ----------
    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (!Link.paired(this) || sbn.packageName == packageName) return
        val n = sbn.notification ?: return
        // hoppa över sådant som inte är "riktiga" notiser: pågående (musik, nedladdningar), sammanfattningar
        if (sbn.isOngoing || (n.flags and Notification.FLAG_GROUP_SUMMARY) != 0 || (n.flags and Notification.FLAG_FOREGROUND_SERVICE) != 0) return
        val ex = n.extras ?: return
        val title = ex.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
        val text = (ex.getCharSequence(Notification.EXTRA_BIG_TEXT) ?: ex.getCharSequence(Notification.EXTRA_TEXT))?.toString()?.trim().orEmpty()
        if (title.isEmpty() && text.isEmpty()) return
        val sig = sbn.packageName + "|" + title + "|" + text
        val now = System.currentTimeMillis()
        synchronized(recent) {
            recent.entries.removeAll { now - it.value > 3000 }
            if (recent.containsKey(sig)) return
            recent[sig] = now
        }
        // går notisen att svara på? (Messenger, SMS, WhatsApp m.fl. har ett "Svara"-fält)
        var rk: String? = null
        val act = n.actions?.firstOrNull { a -> a.remoteInputs?.any { it.allowFreeFormInput } == true && (Build.VERSION.SDK_INT < 28 || a.semanticAction == Notification.Action.SEMANTIC_ACTION_REPLY || a.semanticAction == Notification.Action.SEMANTIC_ACTION_NONE) }
        if (act != null) {
            rk = MessageDigest.getInstance("SHA-1").digest((sbn.key + "|" + sbn.postTime).toByteArray()).joinToString("") { "%02x".format(it) }.take(20)
            synchronized(replies) { replies[rk] = act }
        }
        val app = try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(sbn.packageName, 0)).toString() } catch (e: Exception) { sbn.packageName }
        val showText = Link.sendText(this)
        worker.execute {
            try { Link.send(this, app, sbn.packageName, if (showText) title else "", if (showText) text.take(400) else "Ny notis", rk) } catch (e: Exception) { }
        }
    }

    // ---------- start/stopp ----------
    override fun onListenerConnected() {
        running = true
        if (poller?.isAlive != true) poller = Thread({ pollLoop() }, "island-poll").apply { isDaemon = true; start() }
        if (btServer?.isAlive != true) btServer = Thread({ BtLink.serve(applicationContext) { running } }, "island-bt-srv").apply { isDaemon = true; start() } // datorn kan ringa upp telefonen via Bluetooth
        if (batRx == null) {
            batRx = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) = onBattery(i) }
            androidx.core.content.ContextCompat.registerReceiver(this, batRx!!, IntentFilter(Intent.ACTION_BATTERY_CHANGED), androidx.core.content.ContextCompat.RECEIVER_NOT_EXPORTED)
        }
    }
    override fun onListenerDisconnected() { stopAll() }
    override fun onDestroy() { stopAll(); worker.shutdown(); super.onDestroy() }
    private fun stopAll() {
        running = false; poller?.interrupt(); poller = null; btServer?.interrupt(); btServer = null
        batRx?.let { try { unregisterReceiver(it) } catch (e: Exception) { } }; batRx = null
    }

    // ---------- batteri ----------
    private fun sendBatteryNow() {
        val i = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED)) ?: return
        lastPlug = null; lastBatAt = 0; onBattery(i)
    }
    private fun onBattery(i: Intent) {
        if (!Link.paired(this)) return
        val lvl = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1); val scale = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
        if (lvl < 0 || scale <= 0) return
        val pct = lvl * 100 / scale
        val plugged = i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0
        val now = System.currentTimeMillis()
        // skicka när laddaren kopplas i/ur direkt, annars högst en gång per minut när procenten ändras
        if (plugged == lastPlug && (pct == lastBat || now - lastBatAt < 60000)) return
        lastBat = pct; lastPlug = plugged; lastBatAt = now
        worker.execute { try { Link.battery(this, pct, plugged) } catch (e: Exception) { } }
    }

    // ---------- saker från datorn ----------
    private fun pollLoop() {
        var wait = 3000L
        while (running) {
            if (!Link.paired(this)) { sleep(10000); continue }
            val items = try { Link.poll(this) } catch (e: Exception) { null }
            if (items == null) { sleep(wait); wait = minOf(wait * 2, 60000); continue }
            wait = 3000L
            if (System.currentTimeMillis() - updAt > 12 * 3600e3) { updAt = System.currentTimeMillis(); worker.execute { try { Updater.check(this)?.let { Updater.notifyNew(this, it) } } catch (e: Exception) { } } } // ny version? säg till i notisfältet
            if (!batSent) { batSent = true; sendBatteryNow() } // direkt efter koppling (eller omstart): skicka batteriet utan att vänta på en ändring
            if (lastBat >= 0 && System.currentTimeMillis() - lastBatAt > 15 * 60000) { lastBatAt = System.currentTimeMillis(); worker.execute { try { Link.battery(this, lastBat, lastPlug == true) } catch (e: Exception) { } } }
            for (m in items) try { handle(m) } catch (e: Exception) { }
            if (Link.lastVia == "net") sleep(20000) // via internet: fråga var 20:e sekund i stället för att vänta kvar
        }
    }
    private fun sleep(ms: Long) = try { Thread.sleep(ms) } catch (e: InterruptedException) { }

    private fun handle(m: JSONObject) {
        when (m.optString("t")) {
            "cfg" -> { if (m.has("relay")) Link.setRelay(this, m.optBoolean("relay")); if (m.has("btch")) getSharedPreferences("link", MODE_PRIVATE).edit().putInt("btch", m.optInt("btch")).apply() }
            "ring" -> { Ringer.start(applicationContext); Link.ack(this, "ring", true) }
            "ringstop" -> Ringer.stop(applicationContext)
            "clearall" -> { try { cancelAllNotifications(); Link.ack(this, "clear", true) } catch (e: Exception) { Link.ack(this, "clear", false, e.message ?: "") } }
            "reply" -> {
                val act = synchronized(replies) { replies[m.optString("rk")] }
                if (act == null) { Link.ack(this, "reply", false, "notisen finns inte kvar på telefonen"); return }
                val intent = Intent(); val res = Bundle()
                for (ri in act.remoteInputs ?: emptyArray()) res.putCharSequence(ri.resultKey, m.optString("text"))
                RemoteInput.addResultsToIntent(act.remoteInputs, intent, res)
                try { act.actionIntent.send(this, 0, intent); Link.ack(this, "reply", true) } catch (e: Exception) { Link.ack(this, "reply", false, e.message ?: "") }
            }
            "text" -> {
                val t = m.optString("text")
                android.os.Handler(mainLooper).post {
                    try { (getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("Från datorn", t)) } catch (e: Exception) { }
                }
                notify("Från datorn (kopierad)", t, null)
                Link.ack(this, "text", true)
            }
            "file" -> {
                val name = m.optString("name").replace(Regex("[\\\\/:*?\"<>|]"), "_").ifEmpty { "fil" }
                val data = Link.fetch(this, m.optString("fid"))
                if (data == null) { Link.ack(this, "file", false, "kunde inte hämta filen"); return }
                val uri = save(name, data)
                notify("Fil från datorn", name, uri)
                Link.ack(this, "file", uri != null, if (uri == null) "kunde inte spara" else "")
            }
        }
    }

    private fun save(name: String, data: ByteArray): Uri? = try {
        val mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase()) ?: "application/octet-stream"
        if (Build.VERSION.SDK_INT >= 29) {
            val v = ContentValues().apply { put(MediaStore.Downloads.DISPLAY_NAME, name); put(MediaStore.Downloads.MIME_TYPE, mime); put(MediaStore.Downloads.IS_PENDING, 1) }
            val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v)!!
            contentResolver.openOutputStream(uri)!!.use { it.write(data) }
            contentResolver.update(uri, ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }, null, null)
            uri
        } else {
            val f = File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), name); f.writeBytes(data)
            Uri.fromFile(f)
        }
    } catch (e: Exception) { null }

    private fun notify(title: String, text: String, uri: Uri?) {
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("fromPc", "Från datorn", NotificationManager.IMPORTANCE_DEFAULT))
        val b = Notification.Builder(this, "fromPc").setSmallIcon(android.R.drawable.stat_sys_download_done).setContentTitle(title).setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
        if (uri != null && Build.VERSION.SDK_INT >= 29) {
            val open = Intent(Intent.ACTION_VIEW).setDataAndType(uri, contentResolver.getType(uri)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            b.setContentIntent(PendingIntent.getActivity(this, uri.hashCode(), Intent.createChooser(open, "Öppna").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE))
        }
        try { nm.notify((System.currentTimeMillis() % Int.MAX_VALUE).toInt(), b.build()) } catch (e: SecurityException) { }
    }
}
