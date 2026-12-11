package se.claudeisland.phone

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import java.io.DataInputStream
import java.io.DataOutputStream
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

/**
 * Bluetooth till datorn (när wifi inte når den). Datorn måste vara ihopparad med telefonen i Bluetooth-inställningarna.
 * Innehållet är redan krypterat av Link; här skickas det bara som ramar över en RFCOMM-anslutning.
 * Ram till datorn: [längd 4][id 4][väglängd 1][väg][innehåll]. Svar: [längd 4][id 4][kod 2][innehåll].
 */
object BtLink {
    val SERVICE: UUID = UUID.fromString("6b1f3a2e-9c4d-4e21-8f0a-3c1d2e7b5a90")
    private class Slot { val done = CountDownLatch(1); var code = 0; var body = ByteArray(0) }
    private val lock = Any()
    private var sock: BluetoothSocket? = null
    private var out: DataOutputStream? = null
    private val pending = ConcurrentHashMap<Int, Slot>()
    private val ids = AtomicInteger(1)
    private var lastTry = 0L
    @Volatile private var lastErr: String? = null

    fun allowed(c: Context) = Build.VERSION.SDK_INT < 31 || c.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED

    /** Ansluter till datorn. Provar säker anslutning (krypterad Bluetooth-länk, som Windows ofta kräver), sedan osäker, sedan direkt på öns kanal.
     *  Kastar ett fel som beskriver alla försök om inget går. (Innehållet är ändå alltid krypterat av appen.) */
    @SuppressLint("MissingPermission")
    private fun open(c: Context, d: android.bluetooth.BluetoothDevice): BluetoothSocket {
        val errs = ArrayList<String>()
        val tries = listOf<Pair<String, () -> BluetoothSocket>>(
            "osäker" to { d.createInsecureRfcommSocketToServiceRecord(SERVICE) },
            "säker" to { d.createRfcommSocketToServiceRecord(SERVICE) },
            "osäker igen" to { d.createInsecureRfcommSocketToServiceRecord(SERVICE) })
        for ((n, mk) in tries) {
            var s: BluetoothSocket? = null
            try { s = mk(); s.connect(); return s } catch (e: Exception) { errs.add("$n: ${e.message}"); try { s?.close() } catch (x: Exception) { } }
            Thread.sleep(600) // Android behöver en stund innan nästa försök, annars misslyckas det direkt
        }
        val ch = c.getSharedPreferences("link", Context.MODE_PRIVATE).getInt("btch", 0)
        if (ch in 1..30) {
            for (name in listOf("createRfcommSocket", "createInsecureRfcommSocket")) {
                try { val s = d.javaClass.getMethod(name, Int::class.javaPrimitiveType).invoke(d, ch) as BluetoothSocket; s.connect(); return s }
                catch (e: Exception) { errs.add("kanal $ch: ${(e.cause ?: e).javaClass.simpleName} ${(e.cause ?: e).message ?: ""}") }
            }
        }
        throw Exception(errs.joinToString("\n"))
    }

    @SuppressLint("MissingPermission")
    private fun connect(c: Context, force: Boolean = false): Boolean {
        if (sock?.isConnected == true) return true
        if (!allowed(c)) return false
        if (!force && System.currentTimeMillis() - lastTry < 4000) return false // försök inte hela tiden om datorn inte finns i närheten
        lastTry = System.currentTimeMillis()
        val ad = (c.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter ?: return false
        if (!ad.isEnabled) return false
        val p = c.getSharedPreferences("link", Context.MODE_PRIVATE)
        val saved = p.getString("btmac", null)
        val devs = ad.bondedDevices.orEmpty().sortedByDescending { if (it.address == saved) 2 else if (it.bluetoothClass?.majorDeviceClass == BluetoothClass.Device.Major.COMPUTER) 1 else 0 }
            .filter { it.address == saved || it.bluetoothClass?.majorDeviceClass == BluetoothClass.Device.Major.COMPUTER }
        try { ad.cancelDiscovery() } catch (e: Exception) { }
        for (d in devs) {
            try {
                val s = open(c, d)
                sock = s; out = DataOutputStream(s.outputStream)
                p.edit().putString("btmac", d.address).apply()
                Thread({ readLoop(s) }, "island-bt").apply { isDaemon = true; start() }
                return true
            } catch (e: Exception) { lastErr = d.name + ": " + e.message }
        }
        return false
    }

    private fun readLoop(s: BluetoothSocket) {
        try {
            val inp = DataInputStream(s.inputStream)
            while (true) {
                val len = inp.readInt(); if (len < 6 || len > 60 * 1024 * 1024) break
                val rid = inp.readInt(); val code = inp.readUnsignedShort()
                val body = ByteArray(len - 6); inp.readFully(body)
                pending.remove(rid)?.let { it.code = code; it.body = body; it.done.countDown() }
            }
        } catch (e: Exception) { }
        close(s)
    }

    private fun close(s: BluetoothSocket) {
        synchronized(lock) { if (sock === s) { sock = null; out = null } }
        try { s.close() } catch (e: Exception) { }
        for ((_, v) in pending) v.done.countDown()
        pending.clear()
    }

    /** Datorn ringde upp telefonen (se BtServer): använd den anslutningen. */
    fun adopt(s: BluetoothSocket) {
        synchronized(lock) { sock?.let { try { it.close() } catch (e: Exception) { } }; sock = s; out = DataOutputStream(s.outputStream) }
        lastErr = null
        Thread({ readLoop(s) }, "island-bt-in").apply { isDaemon = true; start() }
    }
    fun connected() = sock?.isConnected == true

    /** Lyssnar efter att datorn ringer upp. Körs i bakgrundstjänsten så länge appen har Bluetooth-lov. */
    @SuppressLint("MissingPermission")
    fun serve(c: Context, alive: () -> Boolean) {
        while (alive()) {
            try {
                if (!allowed(c)) { Thread.sleep(30000); continue }
                val ad = (c.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter
                if (ad == null || !ad.isEnabled) { Thread.sleep(30000); continue }
                ad.listenUsingInsecureRfcommWithServiceRecord("Claude Island", SERVICE).use { srv ->
                    while (alive()) { val s = srv.accept(); adopt(s) }
                }
            } catch (e: Exception) { try { Thread.sleep(10000) } catch (x: InterruptedException) { return } }
        }
    }

    /** null = Bluetooth gick inte (ingen dator i närheten, avstängt eller ingen behörighet). */
    fun request(c: Context, path: String, body: ByteArray, timeoutMs: Long, force: Boolean = false): Pair<Int, ByteArray>? {
        val s: BluetoothSocket; val o: DataOutputStream
        synchronized(lock) { if (!connect(c, force)) return null; s = sock ?: return null; o = out ?: return null }
        val rid = ids.getAndIncrement(); val slot = Slot(); pending[rid] = slot
        val pb = path.toByteArray()
        try {
            synchronized(o) {
                o.writeInt(4 + 1 + pb.size + body.size); o.writeInt(rid); o.writeByte(pb.size); o.write(pb); o.write(body); o.flush()
            }
        } catch (e: Exception) { pending.remove(rid); close(s); return null }
        if (!slot.done.await(timeoutMs, TimeUnit.MILLISECONDS) || slot.code == 0) { pending.remove(rid); return null }
        return slot.code to slot.body
    }

    /** För knappen "Testa Bluetooth": säger exakt vad som saknas. */
    @SuppressLint("MissingPermission")
    fun diagnose(c: Context): String {
        if (!allowed(c)) return "Appen har inte lov att använda Bluetooth. Inställningar → Appar → Claude Island Telefon → Behörigheter → Enheter i närheten → Tillåt."
        val ad = (c.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter ?: return "Telefonen har ingen Bluetooth."
        if (!ad.isEnabled) return "Bluetooth är avstängt på telefonen."
        val all = ad.bondedDevices.orEmpty()
        val pcs = all.filter { it.bluetoothClass?.majorDeviceClass == BluetoothClass.Device.Major.COMPUTER }
        if (pcs.isEmpty()) return "Ingen dator är ihopparad med telefonen. Ihopparade enheter: " + all.joinToString { it.name ?: it.address }.ifEmpty { "inga" } + ".\nPara ihop datorn i telefonens Bluetooth-inställningar."
        val sb = StringBuilder()
        if (connected()) sb.append("(datorn har ringt upp telefonen)\n")
        // samma väg som appen själv använder: en anslutning åt gången, och en liten fråga som datorn svarar på
        val r = try { request(c, "/ping", ByteArray(0), 8000, force = true) } catch (e: Exception) { sb.append(e.message).append("\n"); null }
        if (r != null) return "✓ Bluetooth fungerar med " + (pcs.firstOrNull { it.address == c.getSharedPreferences("link", Context.MODE_PRIVATE).getString("btmac", "") }?.name ?: "datorn") + "."
        lastErr?.let { sb.append(it).append("\n") }
        val ch = c.getSharedPreferences("link", Context.MODE_PRIVATE).getInt("btch", 0)
        return "Hittade datorn men kunde inte ansluta:\n" + sb + (if (ch == 0) "Telefonen vet inte öns Bluetooth-kanal än: öppna appen en gång när telefonen är på samma wifi som datorn, och testa igen.\n" else "Kanal $ch provades också.\n") + "Testa: ta bort datorn i telefonens Bluetooth-lista och para ihop igen."
    }
}
