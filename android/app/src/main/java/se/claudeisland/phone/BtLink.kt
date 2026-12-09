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

    fun allowed(c: Context) = Build.VERSION.SDK_INT < 31 || c.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED

    @SuppressLint("MissingPermission")
    private fun connect(c: Context): Boolean {
        if (sock?.isConnected == true) return true
        if (!allowed(c)) return false
        if (System.currentTimeMillis() - lastTry < 15000) return false // försök inte hela tiden om datorn inte finns i närheten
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
                val s = d.createInsecureRfcommSocketToServiceRecord(SERVICE)
                s.connect()
                sock = s; out = DataOutputStream(s.outputStream)
                p.edit().putString("btmac", d.address).apply()
                Thread({ readLoop(s) }, "island-bt").apply { isDaemon = true; start() }
                return true
            } catch (e: Exception) { /* nästa enhet */ }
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

    /** null = Bluetooth gick inte (ingen dator i närheten, avstängt eller ingen behörighet). */
    fun request(c: Context, path: String, body: ByteArray, timeoutMs: Long): Pair<Int, ByteArray>? {
        val s: BluetoothSocket; val o: DataOutputStream
        synchronized(lock) { if (!connect(c)) return null; s = sock ?: return null; o = out ?: return null }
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
}
