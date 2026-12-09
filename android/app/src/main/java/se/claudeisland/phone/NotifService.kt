package se.claudeisland.phone

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.util.concurrent.Executors

/** Får telefonens notiser (när du har gett appen åtkomst) och skickar dem krypterat till datorn. */
class NotifService : NotificationListenerService() {
    private val worker = Executors.newSingleThreadExecutor()
    private val recent = LinkedHashMap<String, Long>()

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (!Link.paired(this) || sbn.packageName == packageName) return
        val n = sbn.notification ?: return
        // hoppa över sådant som inte är "riktiga" notiser: pågående (musik, nedladdningar), sammanfattningar och tysta
        if (sbn.isOngoing || (n.flags and Notification.FLAG_GROUP_SUMMARY) != 0 || (n.flags and Notification.FLAG_FOREGROUND_SERVICE) != 0) return
        val ex = n.extras ?: return
        val title = ex.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
        val text = (ex.getCharSequence(Notification.EXTRA_BIG_TEXT) ?: ex.getCharSequence(Notification.EXTRA_TEXT))?.toString()?.trim().orEmpty()
        if (title.isEmpty() && text.isEmpty()) return
        // samma notis uppdateras ofta flera gånger: skicka bara en gång per 3 sekunder
        val sig = sbn.packageName + "|" + title + "|" + text
        val now = System.currentTimeMillis()
        synchronized(recent) {
            recent.entries.removeAll { now - it.value > 3000 }
            if (recent.containsKey(sig)) return
            recent[sig] = now
        }
        val app = try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(sbn.packageName, 0)).toString() } catch (e: Exception) { sbn.packageName }
        val showText = Link.sendText(this)
        worker.execute {
            try { Link.send(this, app, sbn.packageName, if (showText) title else "", if (showText) text.take(400) else "Ny notis") } catch (e: Exception) { }
        }
    }

    override fun onDestroy() { worker.shutdown(); super.onDestroy() }
}
