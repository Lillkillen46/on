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

    private fun post(url: String, body: String): Pair<Int, String> {
        val con = URL(url).openConnection() as HttpURLConnection
        con.connectTimeout = 2500; con.readTimeout = 4000
        con.requestMethod = "POST"; con.doOutput = true
        con.setRequestProperty("content-type", "application/json")
        con.outputStream.use { it.write(body.toByteArray()) }
        val code = con.responseCode
        val text = (if (code < 400) con.inputStream else con.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
        con.disconnect()
        return code to text
    }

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

    /** Skickar en notis till datorn. Körs i bakgrunden. */
    fun send(c: Context, app: String, pkg: String, title: String, text: String): Boolean {
        val p = prefs(c)
        val key = unb64(p.getString("key", null) ?: return false)
        val id = p.getString("id", "")!!
        val port = p.getInt("port", 47830)
        val msg = JSONObject().put("t", "n").put("seq", nextSeq(c)).put("app", app).put("pkg", pkg).put("title", title).put("text", text)
        val body = seal(key, id, msg).put("id", id).toString()
        var hosts = (p.getString("hosts", "") ?: "").split(",").filter { it.isNotBlank() }
        for (round in 0..1) {
            for (h in hosts) {
                try {
                    val (code, _) = post("http://$h:$port/n", body)
                    if (code == 200) { p.edit().putString("err", "").putString("hosts", h + "," + hosts.filter { it != h }.joinToString(",")).apply(); return true }
                    if (code == 401) { p.edit().putString("err", "Datorn känner inte igen telefonen längre. Koppla igen.").apply(); return false }
                } catch (e: Exception) { /* nästa */ }
            }
            // datorn kan ha fått en ny adress: fråga på nätverket
            val found = discover(p.getString("fp", "") ?: "") ?: break
            hosts = listOf(found) + hosts.filter { it != found }
        }
        p.edit().putString("err", "Nådde inte datorn senast (är den på, och är du på samma wifi?)").apply()
        return false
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
