package se.claudeisland.phone

import android.content.Context
import android.os.Build
import android.util.Base64
import org.bouncycastle.crypto.agreement.X25519Agreement
import org.bouncycastle.crypto.digests.SHA256Digest
import org.bouncycastle.crypto.generators.HKDFBytesGenerator
import org.bouncycastle.crypto.params.HKDFParameters
import org.bouncycastle.crypto.params.X25519PrivateKeyParameters
import org.bouncycastle.crypto.params.X25519PublicKeyParameters
import org.json.JSONObject
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.HttpURLConnection
import java.net.InetAddress
import java.net.URL
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * Kopplingen till ön på datorn.
 *  - X25519 (Diffie-Hellman) ger en gemensam hemlighet med datorns nyckel från QR-koden.
 *  - HKDF-SHA256 gör en AES-256-nyckel av den. Varje meddelande krypteras med AES-GCM (krypterat + skyddat mot ändring).
 *  - Ett löpnummer i varje meddelande gör att gamla meddelanden inte kan skickas igen.
 * Samma uppsättning som phone.cjs i ön.
 */
object Link {
    private const val SALT = "claude-island-phone-v1"
    private const val DISC_PORT = 47831
    private val rnd = SecureRandom()

    private fun prefs(c: Context) = c.getSharedPreferences("link", Context.MODE_PRIVATE)
    private fun b64(b: ByteArray): String = Base64.encodeToString(b, Base64.NO_WRAP)
    private fun unb64(s: String): ByteArray = Base64.decode(s, Base64.NO_WRAP)

    fun paired(c: Context) = prefs(c).getString("key", null) != null
    fun pcName(c: Context) = prefs(c).getString("pc", "") ?: ""
    fun sendText(c: Context) = prefs(c).getBoolean("text", true)
    fun setSendText(c: Context, on: Boolean) = prefs(c).edit().putBoolean("text", on).apply()
    fun lastError(c: Context) = prefs(c).getString("err", "") ?: ""
    fun forget(c: Context) = prefs(c).edit().clear().apply()

    private fun idOf(pub: ByteArray): String =
        MessageDigest.getInstance("SHA-256").digest(pub).joinToString("") { "%02x".format(it) }.substring(0, 16)

    private fun derive(priv: X25519PrivateKeyParameters, otherPub: ByteArray): ByteArray {
        val shared = ByteArray(32)
        X25519Agreement().apply { init(priv) }.calculateAgreement(X25519PublicKeyParameters(otherPub, 0), shared, 0)
        val out = ByteArray(32)
        HKDFBytesGenerator(SHA256Digest()).apply { init(HKDFParameters(shared, SALT.toByteArray(), "aes-gcm".toByteArray())) }.generateBytes(out, 0, 32)
        return out
    }

    private fun seal(key: ByteArray, id: String, obj: JSONObject): JSONObject {
        val nonce = ByteArray(12).also { rnd.nextBytes(it) }
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, nonce))
        c.updateAAD(id.toByteArray())
        return JSONObject().put("n", b64(nonce)).put("c", b64(c.doFinal(obj.toString().toByteArray())))
    }

    private fun open(key: ByteArray, id: String, n: String, ct: String): JSONObject {
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, unb64(n)))
        c.updateAAD(id.toByteArray())
        return JSONObject(String(c.doFinal(unb64(ct))))
    }

    @Synchronized
    private fun nextSeq(c: Context): Long {
        val p = prefs(c)
        val s = maxOf(p.getLong("seq", 0) + 1, System.currentTimeMillis())
        p.edit().putLong("seq", s).commit()
        return s
    }

    private fun postRaw(url: String, body: String, readMs: Int = 4000): Pair<Int, ByteArray> {
        val con = URL(url).openConnection() as HttpURLConnection
        con.connectTimeout = 2500; con.readTimeout = readMs
        con.requestMethod = "POST"; con.doOutput = true
        con.setRequestProperty("content-type", "application/json")
        try {
            con.outputStream.use { it.write(body.toByteArray()) }
            val code = con.responseCode
            val bytes = (if (code < 400) con.inputStream else con.errorStream)?.use { it.readBytes() } ?: ByteArray(0)
            return code to bytes
        } finally { con.disconnect() }
    }
    private fun post(url: String, body: String): Pair<Int, String> = postRaw(url, body).let { it.first to String(it.second) }

    /** Kopplar ihop med datorn från QR-kodens innehåll. Körs i bakgrunden. Returnerar datorns namn. */
    fun pair(c: Context, qr: String): String {
        val j = try { JSONObject(qr) } catch (e: Exception) { throw Exception("Det här är inte en QR-kod från Claude Island") }
        if (j.optInt("ci") != 1) throw Exception("Det här är inte en QR-kod från Claude Island")
        val pcPub = unb64(j.getString("k"))
        val hosts = j.getJSONArray("h").let { a -> (0 until a.length()).map { a.getString(it) } }
        val port = j.getInt("p")
        val priv = X25519PrivateKeyParameters(rnd)
        val pub = priv.generatePublicKey().encoded
        val id = idOf(pub)
        val key = derive(priv, pcPub)
        val seq = System.currentTimeMillis()
        val msg = JSONObject().put("t", "pair").put("token", j.getString("t")).put("name", (Build.MANUFACTURER.replaceFirstChar { it.uppercase() } + " " + Build.MODEL).take(40)).put("seq", seq)
        val body = seal(key, id, msg).put("pub", b64(pub)).toString()
        var last = "Hittade inte datorn. Är telefonen på samma wifi?"
        for (h in hosts) {
            try {
                val (code, text) = post("http://$h:$port/pair", body)
                if (code == 200) {
                    val r = JSONObject(text)
                    val ok = open(key, id, r.getString("n"), r.getString("c")) // bevisar att det verkligen är din dator
                    prefs(c).edit().putString("key", b64(key)).putString("id", id).putString("hosts", h + "," + hosts.filter { it != h }.joinToString(","))
                        .putInt("port", port).putString("fp", j.getString("f")).putString("pc", ok.optString("name")).putLong("seq", seq).putString("err", "").commit()
                    return ok.optString("name")
                }
                val why = try { JSONObject(text).optString("error") } catch (e: Exception) { "" }
                last = why.ifEmpty { "Datorn sa nej (kod $code). Visa en ny QR-kod och försök igen." }
            } catch (e: Exception) { /* prova nästa adress */ }
        }
        // inget wifi: försök via Bluetooth (datorn måste vara ihopparad med telefonen)
        try {
            val r = BtLink.request(c, "/pair", body.toByteArray(), 10000, force = true)
            if (r != null) {
                if (r.first == 200) {
                    val j2 = JSONObject(String(r.second)); val ok = open(key, id, j2.getString("n"), j2.getString("c"))
                    prefs(c).edit().putString("key", b64(key)).putString("id", id).putString("hosts", hosts.joinToString(","))
                        .putInt("port", port).putString("fp", j.getString("f")).putString("pc", ok.optString("name")).putLong("seq", seq).putString("err", "").commit()
                    return ok.optString("name")
                }
                val w = try { JSONObject(String(r.second)).optString("error") } catch (e: Exception) { "" }
                last = w.ifEmpty { "Datorn sa nej (kod ${r.first})" }
            } else last = "Hittade inte datorn, varken via wifi eller Bluetooth. Samma wifi, eller para ihop datorn med telefonen i Bluetooth-inställningarna."
        } catch (e: Exception) { }
        throw Exception(last)
    }

    @Volatile var lastVia = ""; private set  // "wifi", "bt" eller "net": hur senaste kontakten gick
    @Volatile private var wifiFailAt = 0L
    fun relayOn(c: Context) = prefs(c).getBoolean("relay", false)
    fun setRelay(c: Context, on: Boolean) = prefs(c).edit().putBoolean("relay", on).apply()

    /** Hemligt ämne hos ntfy.sh, samma som ön räknar fram av den gemensamma nyckeln. */
    private fun topic(key: ByteArray, kind: String): String {
        val h = MessageDigest.getInstance("SHA-256").apply { update(key); update("ntfy-topic".toByteArray()) }.digest().joinToString("") { "%02x".format(it) }.substring(0, 28)
        return "ci$kind$h"
    }

    /** Skickar ett krypterat meddelande till ön: först wifi, sedan Bluetooth, sist internet (om det är påslaget i ön). */
    private fun request(c: Context, path: String, msg: JSONObject, readMs: Int = 4000): Pair<Int, ByteArray>? {
        val p = prefs(c)
        val key = unb64(p.getString("key", null) ?: return null)
        val id = p.getString("id", "")!!
        msg.put("seq", nextSeq(c))
        val body = seal(key, id, msg).put("id", id).toString()
        return transport(c, path, body.toByteArray(), readMs, key) { r ->
            if (r.first == 401) p.edit().putString("err", "Datorn känner inte igen telefonen längre. Koppla igen.").apply()
        }
    }

    private fun transport(c: Context, path: String, body: ByteArray, readMs: Int, key: ByteArray, check: (Pair<Int, ByteArray>) -> Unit = {}): Pair<Int, ByteArray>? {
        val p = prefs(c)
        val port = p.getInt("port", 47830)
        val ok = { r: Pair<Int, ByteArray>, via: String -> lastVia = via; if (p.getString("err", "")!!.isNotEmpty() && r.first != 401) p.edit().putString("err", "").apply(); check(r); r }
        // 1) wifi (hoppa över en stund om det nyss inte gick, utom för hämtningen som ändå går i bakgrunden)
        if (path == "/poll" || System.currentTimeMillis() - wifiFailAt > 60000) {
            var hosts = (p.getString("hosts", "") ?: "").split(",").filter { it.isNotBlank() }
            for (round in 0..1) {
                for (h in hosts) {
                    try {
                        val r = postBytes("http://$h:$port$path", body, readMs, if (path.startsWith("/up/")) "application/octet-stream" else "application/json")
                        if (r.first < 500) { if (hosts.first() != h) p.edit().putString("hosts", h + "," + hosts.filter { it != h }.joinToString(",")).apply(); return ok(r, "wifi") }
                    } catch (e: java.net.SocketTimeoutException) { if (readMs > 10000 && lastVia == "wifi") return null } catch (e: Exception) { }
                }
                val found = discover(p.getString("fp", "") ?: "") ?: break // datorn kan ha fått en ny adress: fråga på nätverket
                hosts = listOf(found) + hosts.filter { it != found }
            }
            wifiFailAt = System.currentTimeMillis()
        }
        // 2) Bluetooth
        BtLink.request(c, path, body, readMs.toLong() + 5000)?.let { if (it.first < 500) return ok(it, "bt") }
        // 3) internet via ntfy.sh (bara små meddelanden; inga filer)
        if (relayOn(c)) {
            try {
                if (path == "/n" && body.size < 3800) {
                    val r = postBytes("https://ntfy.sh/" + topic(key, "u"), body, 10000, "text/plain")
                    if (r.first == 200) return ok(200 to ByteArray(0), "net")
                } else if (path == "/poll") {
                    val since = p.getString("nlast", null) ?: "1h"
                    val con = URL("https://ntfy.sh/" + topic(key, "d") + "/json?poll=1&since=" + since).openConnection() as HttpURLConnection
                    con.connectTimeout = 5000; con.readTimeout = 15000
                    val items = org.json.JSONArray(); var last: String? = null
                    try { con.inputStream.bufferedReader().useLines { lines -> lines.forEach { l -> val ev = JSONObject(l); if (ev.optString("event") == "message") { last = ev.optString("id"); try { items.put(JSONObject(ev.optString("message"))) } catch (e: Exception) { } } } } } finally { con.disconnect() }
                    last?.let { p.edit().putString("nlast", it).apply() }
                    return ok(200 to JSONObject().put("items", items).toString().toByteArray(), "net")
                }
            } catch (e: Exception) { }
        }
        p.edit().putString("err", if (relayOn(c)) "Nådde inte datorn (varken wifi, Bluetooth eller internet)" else "Nådde inte datorn. Är du på samma wifi eller nära med Bluetooth?").apply()
        return null
    }

    private fun postBytes(url: String, body: ByteArray, readMs: Int, type: String): Pair<Int, ByteArray> {
        val con = URL(url).openConnection() as HttpURLConnection
        con.connectTimeout = if (url.startsWith("https")) 5000 else 1500; con.readTimeout = readMs
        con.requestMethod = "POST"; con.doOutput = true; con.setFixedLengthStreamingMode(body.size)
        con.setRequestProperty("content-type", type)
        try {
            con.outputStream.use { it.write(body) }
            val code = con.responseCode
            val bytes = (if (code < 400) con.inputStream else con.errorStream)?.use { it.readBytes() } ?: ByteArray(0)
            return code to bytes
        } finally { con.disconnect() }
    }

    /** Skickar en notis till datorn. rk = id för att kunna svara på den. Körs i bakgrunden. */
    fun send(c: Context, app: String, pkg: String, title: String, text: String, rk: String? = null): Boolean {
        val m = JSONObject().put("t", "n").put("app", app).put("pkg", pkg).put("title", title).put("text", text)
        if (rk != null) m.put("rk", rk)
        return request(c, "/n", m)?.first == 200
    }
    fun battery(c: Context, level: Int, plugged: Boolean) = request(c, "/n", JSONObject().put("t", "bat").put("level", level).put("plugged", plugged))?.first == 200
    fun ack(c: Context, what: String, ok: Boolean, error: String = "") = request(c, "/n", JSONObject().put("t", "ack").put("what", what).put("ok", ok).put("error", error))

    /** Låser datorn (som Windows+L). */
    fun lockPc(c: Context) = request(c, "/n", JSONObject().put("t", "lock"))?.first == 200

    /** Text till datorn (hamnar i datorns urklipp). */
    fun sendTextToPc(c: Context, text: String) = request(c, "/n", JSONObject().put("t", "text").put("text", text.take(20000)))?.first == 200

    /** Fil till datorn (sparas i Hämtade filer\Claude Island). Max 100 MB. Returnerar null om det gick bra, annars ett fel. */
    fun sendFileToPc(c: Context, name: String, data: ByteArray): String? {
        if (data.size > 100 * 1024 * 1024) return "Filen är större än 100 MB"
        val uid = ByteArray(8).also { rnd.nextBytes(it) }.joinToString("") { "%02x".format(it) }
        val r = request(c, "/n", JSONObject().put("t", "upstart").put("uid", uid).put("name", name).put("size", data.size)) ?: return lastError(c).ifEmpty { "Nådde inte datorn" }
        if (r.first != 200) return "Datorn sa nej (kod ${r.first})"
        val p = prefs(c)
        val key = unb64(p.getString("key", null) ?: return "Inte kopplad")
        val id = p.getString("id", "")!!
        val nonce = ByteArray(12).also { rnd.nextBytes(it) }
        val ci = Cipher.getInstance("AES/GCM/NoPadding")
        ci.init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, nonce))
        ci.updateAAD("$id|up|$uid".toByteArray())
        val body = nonce + ci.doFinal(data)
        if (lastVia == "net") return "Filer går bara via wifi eller Bluetooth, inte via internet"
        val r2 = transport(c, "/up/$id/$uid", body, 120000, key) ?: return lastError(c).ifEmpty { "Nådde inte datorn" }
        return if (r2.first == 200) null else "Datorn sa nej (kod ${r2.first})"
    }

    /** Väntar (upp till ~25 s) på saker från datorn: svar, text, filer. null = kunde inte nå datorn. */
    fun poll(c: Context): List<JSONObject>? {
        val r = request(c, "/poll", JSONObject().put("t", "poll"), 35000) ?: return null
        if (r.first != 200) return null
        val p = prefs(c)
        val key = unb64(p.getString("key", null) ?: return null)
        val id = p.getString("id", "")!!
        val arr = JSONObject(String(r.second)).optJSONArray("items") ?: return emptyList()
        val out = ArrayList<JSONObject>()
        var last = p.getLong("pseq", 0)
        for (i in 0 until arr.length()) {
            val it = arr.getJSONObject(i)
            val m = try { open(key, "$id|pc", it.getString("n"), it.getString("c")) } catch (e: Exception) { continue }
            val ps = m.optLong("pseq")
            if (ps <= last) continue // redan sett: skickas inte igen
            last = ps; out.add(m)
        }
        p.edit().putLong("pseq", last).apply()
        return out
    }

    /** Hämtar en fil som datorn köat. */
    fun fetch(c: Context, fid: String): ByteArray? {
        val r = request(c, "/fetch", JSONObject().put("t", "fetch").put("fid", fid), 60000) ?: return null
        if (r.first != 200 || r.second.size < 28) return null
        val p = prefs(c)
        val key = unb64(p.getString("key", null) ?: return null)
        val id = p.getString("id", "")!!
        val ci = Cipher.getInstance("AES/GCM/NoPadding")
        ci.init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, r.second.copyOfRange(0, 12)))
        ci.updateAAD("$id|f|$fid".toByteArray())
        return ci.doFinal(r.second, 12, r.second.size - 12)
    }

    private fun discover(fp: String): String? = try {
        DatagramSocket().use { s ->
            s.broadcast = true; s.soTimeout = 1500
            val q = "CI-PHONE?$fp".toByteArray()
            s.send(DatagramPacket(q, q.size, InetAddress.getByName("255.255.255.255"), DISC_PORT))
            val buf = ByteArray(64); val r = DatagramPacket(buf, buf.size)
            s.receive(r)
            if (String(buf, 0, r.length).startsWith("CI-PHONE!")) r.address.hostAddress else null
        }
    } catch (e: Exception) { null }
}
