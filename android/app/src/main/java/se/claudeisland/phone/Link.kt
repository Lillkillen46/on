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
        throw Exception(last)
    }

    /** Skickar ett krypterat meddelande till ön och provar alla kända adresser (och letar upp datorn om den bytt adress). */
    private fun request(c: Context, path: String, msg: JSONObject, readMs: Int = 4000): Pair<Int, ByteArray>? {
        val p = prefs(c)
        val key = unb64(p.getString("key", null) ?: return null)
        val id = p.getString("id", "")!!
        val port = p.getInt("port", 47830)
        msg.put("seq", nextSeq(c))
        val body = seal(key, id, msg).put("id", id).toString()
        var hosts = (p.getString("hosts", "") ?: "").split(",").filter { it.isNotBlank() }
        for (round in 0..1) {
            for (h in hosts) {
                try {
                    val r = postRaw("http://$h:$port$path", body, readMs)
                    if (r.first == 401) { p.edit().putString("err", "Datorn känner inte igen telefonen längre. Koppla igen.").apply(); return r }
                    if (r.first < 500) { if (p.getString("err", "")!!.isNotEmpty() || hosts.first() != h) p.edit().putString("err", "").putString("hosts", h + "," + hosts.filter { it != h }.joinToString(",")).apply(); return r }
                } catch (e: java.net.SocketTimeoutException) { if (readMs > 10000) return null } catch (e: Exception) { /* nästa adress */ }
            }
            val found = discover(p.getString("fp", "") ?: "") ?: break // datorn kan ha fått en ny adress: fråga på nätverket
            hosts = listOf(found) + hosts.filter { it != found }
        }
        p.edit().putString("err", "Nådde inte datorn senast (är den på, och är du på samma wifi?)").apply()
        return null
    }

    /** Skickar en notis till datorn. rk = id för att kunna svara på den. Körs i bakgrunden. */
    fun send(c: Context, app: String, pkg: String, title: String, text: String, rk: String? = null): Boolean {
        val m = JSONObject().put("t", "n").put("app", app).put("pkg", pkg).put("title", title).put("text", text)
        if (rk != null) m.put("rk", rk)
        return request(c, "/n", m)?.first == 200
    }
    fun battery(c: Context, level: Int, plugged: Boolean) = request(c, "/n", JSONObject().put("t", "bat").put("level", level).put("plugged", plugged))?.first == 200
    fun ack(c: Context, what: String, ok: Boolean, error: String = "") = request(c, "/n", JSONObject().put("t", "ack").put("what", what).put("ok", ok).put("error", error))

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
        val host = (p.getString("hosts", "") ?: "").split(",").firstOrNull { it.isNotBlank() } ?: return "Ingen adress"
        val con = URL("http://$host:${p.getInt("port", 47830)}/up/$id/$uid").openConnection() as HttpURLConnection
        return try {
            con.connectTimeout = 3000; con.readTimeout = 120000; con.requestMethod = "POST"; con.doOutput = true
            con.setFixedLengthStreamingMode(body.size); con.setRequestProperty("content-type", "application/octet-stream")
            con.outputStream.use { it.write(body) }
            if (con.responseCode == 200) null else "Datorn sa nej (kod ${con.responseCode})"
        } catch (e: Exception) { "Nådde inte datorn: ${e.message}" } finally { con.disconnect() }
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
