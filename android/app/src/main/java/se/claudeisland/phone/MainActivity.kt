package se.claudeisland.phone

import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import androidx.activity.result.contract.ActivityResultContracts
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.widget.SwitchCompat
import androidx.core.app.NotificationManagerCompat
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {
    companion object { const val UPD = "se.claudeisland.phone.UPD_RESULT" }

    private val bg = Executors.newSingleThreadExecutor()
    private lateinit var status: TextView
    private lateinit var access: Button
    private lateinit var scan: Button
    private lateinit var test: Button
    private lateinit var unpair: Button
    private lateinit var textSw: SwitchCompat
    private lateinit var toPc: LinearLayout
    private lateinit var btTest: Button
    private lateinit var upd: Button
    private var updInfo: Updater.Info? = null
    private val pickFiles = registerForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        if (uris.isNotEmpty()) { Toast.makeText(this, "Skickar till datorn…", Toast.LENGTH_SHORT).show(); Sender.send(applicationContext, null, uris) }
    }

    private val scanner = registerForActivityResult(ScanContract()) { r ->
        val qr = r.contents ?: return@registerForActivityResult
        status.text = "Kopplar…"
        bg.execute {
            val msg = try { "Kopplad till " + Link.pair(this, qr).ifEmpty { "datorn" } + " ✓" } catch (e: Exception) { "⚠ " + (e.message ?: "Gick inte") }
            runOnUiThread { Toast.makeText(this, msg, Toast.LENGTH_LONG).show(); refresh() }
        }
    }

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()
    private fun btn(t: String, primary: Boolean, click: () -> Unit) = Button(this).apply {
        text = t; isAllCaps = false; textSize = 15f
        setTextColor(if (primary) Color.BLACK else Color.WHITE)
        background = GradientDrawable().apply { cornerRadius = dp(14).toFloat(); setColor(if (primary) Color.WHITE else Color.parseColor("#1E1E28")) }
        layoutParams = LinearLayout.LayoutParams(-1, dp(52)).apply { topMargin = dp(10) }
        setOnClickListener { click() }
    }
    private fun label(t: String, size: Float, color: String, bold: Boolean = false) = TextView(this).apply {
        text = t; textSize = size; setTextColor(Color.parseColor(color)); if (bold) typeface = Typeface.DEFAULT_BOLD
        layoutParams = LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(8) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(22), dp(36), dp(22), dp(28)) }
        col.addView(label("Claude Island", 26f, "#FFFFFF", true))
        col.addView(label("Telefonens notiser i ön på datorn. Krypterat hela vägen, direkt över ditt wifi. Ingen server, inget konto.", 14f, "#9A9AA6"))
        status = label("", 15f, "#FFFFFF").apply {
            background = GradientDrawable().apply { cornerRadius = dp(14).toFloat(); setColor(Color.parseColor("#15151D")) }
            setPadding(dp(16), dp(14), dp(16), dp(14)); (layoutParams as LinearLayout.LayoutParams).topMargin = dp(20)
        }
        col.addView(status)
        upd = btn("", true) { doUpdate() }.apply { visibility = View.GONE; setBackgroundColor(Color.TRANSPARENT); background = GradientDrawable().apply { cornerRadius = dp(14).toFloat(); setColor(Color.parseColor("#D4733A")) }; setTextColor(Color.WHITE) }
        col.addView(upd)
        access = btn("1. Ge åtkomst till notiser", false) { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
        scan = btn("2. Skanna QR-kod från datorn", true) {
            scanner.launch(ScanOptions().setDesiredBarcodeFormats(ScanOptions.QR_CODE).setPrompt("Ön → Inställningar → Telefon → Visa QR-kod").setBeepEnabled(false).setOrientationLocked(false))
        }
        test = btn("Skicka en testnotis", false) {
            bg.execute { val ok = Link.send(this, "Claude Island", packageName, "Test", "Hej från telefonen! 👋"); runOnUiThread { Toast.makeText(this, if (ok) "Skickad ✓" else Link.lastError(this), Toast.LENGTH_LONG).show(); refresh() } }
        }
        textSw = SwitchCompat(this).apply {
            text = "Skicka notisens text (av = bara appens namn)"; setTextColor(Color.WHITE); textSize = 14f
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(18) }
            setOnCheckedChangeListener { _, on -> Link.setSendText(this@MainActivity, on) }
        }
        // skicka till datorn
        toPc = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; layoutParams = LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(18) } }
        toPc.addView(label("Skicka till datorn", 16f, "#FFFFFF", true))
        val input = EditText(this).apply {
            hint = "Text eller länk…"; setTextColor(Color.WHITE); setHintTextColor(Color.parseColor("#6E6E7A")); textSize = 15f
            background = GradientDrawable().apply { cornerRadius = dp(12).toFloat(); setColor(Color.parseColor("#15151D")) }
            setPadding(dp(14), dp(12), dp(14), dp(12)); layoutParams = LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(8) }
        }
        toPc.addView(input)
        toPc.addView(btn("Skicka texten (hamnar i datorns urklipp)", true) {
            val t = input.text.toString(); if (t.isBlank()) return@btn
            input.setText(""); Sender.send(applicationContext, t, emptyList())
        })
        toPc.addView(btn("Välj filer att skicka…", false) { pickFiles.launch(arrayOf("*/*")) })
        toPc.addView(btn("🔒 Lås datorn", false) {
            bg.execute { val ok = Link.lockPc(this); runOnUiThread { Toast.makeText(this, if (ok) "Datorn är låst 🔒" else "Nådde inte datorn: " + Link.lastError(this), Toast.LENGTH_LONG).show() } }
        })
        toPc.addView(label("Tips: i andra appar kan du trycka Dela → Datorn (Claude Island). Filer hamnar i Hämtade filer\\Claude Island på datorn.", 12f, "#6E6E7A"))
        btTest = btn("Testa Bluetooth", false) {
            Toast.makeText(this, "Testar Bluetooth…", Toast.LENGTH_SHORT).show()
            bg.execute { val r = BtLink.diagnose(this); runOnUiThread { android.app.AlertDialog.Builder(this).setTitle("Bluetooth").setMessage(r).setPositiveButton("OK", null).show() } }
        }
        unpair = btn("Koppla bort från datorn", false) { Link.forget(this); refresh() }
        listOf(access, scan, toPc, test, btTest, textSw, unpair).forEach { col.addView(it) }
        col.addView(label("Bara notiser skickas, till den dator du har kopplat. Pågående notiser (musik, nedladdningar) hoppas över.", 12f, "#6E6E7A"))
        col.addView(label("Version " + Updater.installedName(this), 12f, "#4E4E5A").apply { setOnClickListener { checkUpdate(true) } })
        setContentView(ScrollView(this).apply { addView(col) })
    }

    // svar från Androids installation (självuppdatering)
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.action != UPD) return
        when (intent.getIntExtra(android.content.pm.PackageInstaller.EXTRA_STATUS, -999)) {
            android.content.pm.PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION") val confirm = if (android.os.Build.VERSION.SDK_INT >= 33) intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java) else intent.getParcelableExtra(Intent.EXTRA_INTENT)
                confirm?.let { startActivity(it) }
            }
            android.content.pm.PackageInstaller.STATUS_SUCCESS -> Toast.makeText(this, "Uppdaterad ✓", Toast.LENGTH_SHORT).show()
            else -> { upd.isEnabled = true; upd.text = "Försök igen"; Toast.makeText(this, "Uppdateringen gick inte: " + (intent.getStringExtra(android.content.pm.PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "okänt fel"), Toast.LENGTH_LONG).show() }
        }
    }

    override fun onResume() {
        super.onResume(); refresh(); Ringer.stop(applicationContext); checkUpdate(false)
        // Android 13+: fråga om lov att visa notiser (för text och filer från datorn)
        // Android 13+: lov att visa notiser (text och filer från datorn). Android 12+: lov att använda Bluetooth till datorn.
        val want = ArrayList<String>()
        if (android.os.Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) want.add(android.Manifest.permission.POST_NOTIFICATIONS)
        if (android.os.Build.VERSION.SDK_INT >= 31 && checkSelfPermission(android.Manifest.permission.BLUETOOTH_CONNECT) != android.content.pm.PackageManager.PERMISSION_GRANTED) want.add(android.Manifest.permission.BLUETOOTH_CONNECT)
        if (Link.paired(this) && want.isNotEmpty() && !asked) { asked = true; requestPermissions(want.toTypedArray(), 1) }
    }
    private var asked = false

    // ---- uppdatera appen ----
    private fun checkUpdate(force: Boolean) = bg.execute {
        val i = Updater.check(this, force)
        runOnUiThread {
            updInfo = i
            if (i != null) { upd.text = "Ny version ${i.name} finns: Uppdatera"; upd.visibility = View.VISIBLE }
            else { upd.visibility = View.GONE; if (force) Toast.makeText(this, "Du har senaste versionen ✓", Toast.LENGTH_SHORT).show() }
        }
    }
    private fun doUpdate() {
        val i = updInfo ?: return
        if (!Updater.canInstall(this)) { Toast.makeText(this, "Tillåt Claude Island Telefon att installera appar, gå sedan tillbaka", Toast.LENGTH_LONG).show(); Updater.askInstallPermission(this); return }
        upd.isEnabled = false; upd.text = "Laddar ner…"
        bg.execute {
            val err = Updater.download(this, i) { pct -> runOnUiThread { upd.text = "Laddar ner… $pct %" } }
            runOnUiThread { upd.isEnabled = true; if (err != null) { upd.text = "Försök igen"; Toast.makeText(this, err, Toast.LENGTH_LONG).show() } else upd.text = "Installerar…" }
        }
    }

    private fun refresh() {
        val has = NotificationManagerCompat.getEnabledListenerPackages(this).contains(packageName)
        val paired = Link.paired(this)
        val err = Link.lastError(this)
        status.text = when {
            !has -> "Steg 1: tryck på knappen nedan och slå på Claude Island Telefon."
            !paired -> "Steg 2: öppna ön på datorn → Inställningar → Telefon → Visa QR-kod, och skanna den."
            err.isNotEmpty() -> "⚠ $err"
            else -> "✓ Kopplad till " + Link.pcName(this).ifEmpty { "datorn" } + ". Notiser skickas till ön." + when (Link.lastVia) { "wifi" -> "\nJust nu via wifi."; "bt" -> "\nJust nu via Bluetooth."; "net" -> "\nJust nu via internet."; else -> "" } + (if (!BtLink.allowed(this)) "\nBluetooth: ge appen lov i Inställningar → Appar." else "")
        }
        access.text = if (has) "✓ Åtkomst till notiser är på" else "1. Ge åtkomst till notiser"
        scan.text = if (paired) "Koppla till en annan dator" else "2. Skanna QR-kod från datorn"
        test.visibility = if (paired) View.VISIBLE else View.GONE
        unpair.visibility = if (paired) View.VISIBLE else View.GONE
        toPc.visibility = if (paired) View.VISIBLE else View.GONE
        textSw.visibility = if (paired) View.VISIBLE else View.GONE
        textSw.isChecked = Link.sendText(this)
        status.gravity = Gravity.START
    }
}
