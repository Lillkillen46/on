// ================= Telefon: notiser från Android-appen, krypterade hela vägen =================
// Hur det funkar:
//  * Ön har ett eget nyckelpar (X25519). Den publika nyckeln finns i QR-koden du skannar med telefonen.
//  * Telefonen skapar ett eget nyckelpar och räknar fram samma hemliga nyckel som ön (Diffie-Hellman).
//    Av den görs en AES-256-GCM-nyckel. Allt som skickas är krypterat och kan inte ändras utan att det märks.
//  * Koppling kräver en engångskod som bara finns i QR-koden och gäller i 5 minuter.
//  * Varje meddelande har ett löpnummer, så gamla meddelanden kan inte spelas upp igen.
//  * Ingen server: telefonen pratar direkt med datorn på ditt eget nätverk.
'use strict';
const crypto = require('node:crypto'), http = require('node:http'), dgram = require('node:dgram'), os = require('node:os'), fs = require('node:fs'), path = require('node:path');

const PORT = 47830, DISC_PORT = 47831, SALT = Buffer.from('claude-island-phone-v1'), MAX_BODY = 64 * 1024;
const SPKI_X25519 = Buffer.from('302a300506032b656e032100', 'hex');

function create({ dir, safeStorage, onNotify, onChange, log }) {
  const file = path.join(dir, 'phone.json');
  let st = { phones: [], muted: [], history: [] }, me = null, server = null, udp = null, pairing = null, enabled = false;
  const fails = new Map(); // ip -> [antal, tid] för att stoppa gissningar

  // ---- lagring (privata nyckeln skyddas med Windows egen kryptering när den finns) ----
  function load() {
    try { st = { ...st, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch {}
    st.phones = Array.isArray(st.phones) ? st.phones : []; st.muted = Array.isArray(st.muted) ? st.muted : []; st.history = Array.isArray(st.history) ? st.history.slice(0, 40) : [];
    try {
      if (st.key) {
        const raw = st.keySealed && safeStorage?.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(st.key, 'base64')) : Buffer.from(st.key, 'base64').toString();
        me = crypto.createPrivateKey({ key: Buffer.from(raw, 'base64'), format: 'der', type: 'pkcs8' });
      }
    } catch (e) { log('telefon', 'kunde inte läsa nyckeln: ' + e.message); me = null; }
    if (!me) {
      me = crypto.generateKeyPairSync('x25519').privateKey;
      const der = me.export({ format: 'der', type: 'pkcs8' }).toString('base64');
      const seal = safeStorage?.isEncryptionAvailable();
      st.key = seal ? safeStorage.encryptString(der).toString('base64') : Buffer.from(der).toString('base64'); st.keySealed = Boolean(seal);
      st.phones = []; save(); // ny nyckel = gamla kopplingar gäller inte
    }
  }
  function save() { try { fs.writeFileSync(file, JSON.stringify(st, null, 1)); } catch (e) { log('telefon', 'kunde inte spara: ' + e.message); } }

  const pubRaw = k => crypto.createPublicKey(k).export({ format: 'der', type: 'spki' }).subarray(-32);
  const myPub = () => pubRaw(me);
  const fp = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);
  function keyFor(phonePubB64) {
    const pub = crypto.createPublicKey({ key: Buffer.concat([SPKI_X25519, Buffer.from(phonePubB64, 'base64')]), format: 'der', type: 'spki' });
    const shared = crypto.diffieHellman({ privateKey: me, publicKey: pub });
    return Buffer.from(crypto.hkdfSync('sha256', shared, SALT, Buffer.from('aes-gcm'), 32));
  }
  function open(key, id, n, c) {
    const nonce = Buffer.from(n, 'base64'), all = Buffer.from(c, 'base64');
    if (nonce.length !== 12 || all.length < 17) throw new Error('fel format');
    const d = crypto.createDecipheriv('aes-256-gcm', key, nonce); d.setAAD(Buffer.from(id)); d.setAuthTag(all.subarray(-16));
    return JSON.parse(Buffer.concat([d.update(all.subarray(0, -16)), d.final()]).toString('utf8'));
  }
  function seal(key, id, obj) {
    const nonce = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, nonce); c.setAAD(Buffer.from(id));
    const body = Buffer.concat([c.update(Buffer.from(JSON.stringify(obj))), c.final(), c.getAuthTag()]);
    return { n: nonce.toString('base64'), c: body.toString('base64') };
  }

  function lanIps() {
    const out = [];
    for (const [name, list] of Object.entries(os.networkInterfaces())) {
      if (/vpn|virtual|vethernet|wsl|hyper-v|vmware|virtualbox|tailscale|zerotier|proton|wireguard|surfshark/i.test(name)) continue;
      for (const a of list || []) if (a.family === 'IPv4' && !a.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)) out.push(a.address);
    }
    return out.slice(0, 4);
  }
  const blocked = ip => { const f = fails.get(ip); return f && f[0] >= 8 && Date.now() - f[1] < 10 * 60000; };
  const fail = ip => { const f = fails.get(ip) || [0, 0]; fails.set(ip, [Date.now() - f[1] > 10 * 60000 ? 1 : f[0] + 1, Date.now()]); };

  function handle(req, res) {
    const ip = req.socket.remoteAddress || '';
    const done = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(obj ? JSON.stringify(obj) : ''); };
    if (req.method !== 'POST' || !['/pair', '/n'].includes(req.url)) return done(404);
    if (blocked(ip)) return done(429);
    const parts = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { req.destroy(); return; } parts.push(c); });
    req.on('end', () => {
      let j; try { j = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { fail(ip); return done(400); }
      try {
        if (req.url === '/pair') {
          if (!pairing || Date.now() > pairing.until) return done(403, { error: 'Ön väntar inte på någon koppling. Tryck Koppla telefon i ön och skanna igen.' });
          const pubB = Buffer.from(String(j.pub || ''), 'base64'); if (pubB.length !== 32) throw new Error('nyckel');
          const id = fp(pubB), key = keyFor(j.pub), msg = open(key, id, j.n, j.c);
          if (msg.t !== 'pair' || typeof msg.token !== 'string' || msg.token.length !== pairing.token.length || !crypto.timingSafeEqual(Buffer.from(msg.token), Buffer.from(pairing.token))) throw new Error('kod');
          st.phones = st.phones.filter(p => p.id !== id);
          st.phones.push({ id, pub: j.pub, name: String(msg.name || 'Telefon').slice(0, 40), seq: Number(msg.seq) || 0, added: Date.now(), last: Date.now() });
          pairing = null; save(); onChange();
          log('telefon', 'kopplad: ' + id);
          return done(200, { id, ...seal(key, id, { t: 'ok', name: os.hostname().slice(0, 40) }) });
        }
        const p = st.phones.find(x => x.id === j.id); if (!p) return done(401, { error: 'okänd telefon, koppla igen' });
        const msg = open(keyFor(p.pub), p.id, j.n, j.c);
        if (!(Number(msg.seq) > p.seq)) throw new Error('gammalt meddelande');
        p.seq = Number(msg.seq); p.last = Date.now();
        if (msg.t === 'n') {
          const n = { app: String(msg.app || '').slice(0, 40), pkg: String(msg.pkg || '').slice(0, 120), title: String(msg.title || '').slice(0, 120), text: String(msg.text || '').slice(0, 400), at: Date.now(), phone: p.name };
          if (n.pkg && !st.muted.includes(n.pkg)) { st.history.unshift(n); st.history = st.history.slice(0, 40); onNotify(n); }
          (st.apps = st.apps || {})[n.pkg] = n.app; // kom ihåg appnamn för att kunna tysta dem
        }
        save(); onChange(); return done(200);
      } catch (e) { fail(ip); log('telefon', `nekad från ${ip}: ${e.message}`); return done(403); }
    });
  }

  function start() {
    if (server) return;
    load();
    server = http.createServer(handle); server.headersTimeout = 5000; server.requestTimeout = 8000;
    server.on('error', e => { log('telefon', 'server: ' + e.message); server = null; onChange(); });
    server.listen(PORT, '0.0.0.0');
    // telefonen ropar "var är du?" på nätverket om datorns adress har ändrats; vi svarar med vårt fingeravtryck
    udp = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    udp.on('message', (m, r) => { try { const s = m.toString(); if (s === 'CI-PHONE?' + fp(myPub())) udp.send('CI-PHONE!' + PORT, r.port, r.address); } catch {} });
    udp.on('error', e => log('telefon', 'udp: ' + e.message));
    try { udp.bind(DISC_PORT); } catch {}
  }
  function stop() { try { server?.close(); } catch {} try { udp?.close(); } catch {} server = null; udp = null; pairing = null; }

  return {
    setEnabled(on) { enabled = Boolean(on); if (enabled) start(); else stop(); onChange(); },
    state() {
      if (!me) load();
      return { on: enabled, running: Boolean(server), ips: lanIps(), port: PORT, phones: st.phones.map(p => ({ id: p.id, name: p.name, last: p.last, added: p.added })), muted: st.muted, apps: st.apps || {}, history: st.history.slice(0, 30), pairing: pairing ? { until: pairing.until } : null, fp: fp(myPub()) };
    },
    pair(qrcode) {
      if (!enabled) this.setEnabled(true);
      pairing = { token: crypto.randomBytes(18).toString('base64url'), until: Date.now() + 5 * 60000 };
      const payload = JSON.stringify({ ci: 1, h: lanIps(), p: PORT, k: myPub().toString('base64'), t: pairing.token, f: fp(myPub()) });
      const q = qrcode(0, 'M'); q.addData(payload); q.make();
      onChange(); return { svg: q.createSvgTag({ cellSize: 5, margin: 3, scalable: true }), payload, until: pairing.until, ips: lanIps() };
    },
    cancelPair() { pairing = null; onChange(); },
    remove(id) { st.phones = st.phones.filter(p => p.id !== id); save(); onChange(); },
    mute(pkg, on) { st.muted = on ? [...new Set([...st.muted, pkg])] : st.muted.filter(x => x !== pkg); save(); onChange(); },
    clear() { st.history = []; save(); onChange(); },
    // bara för test
    _internals: () => ({ keyFor, seal, open, fp, myPub }),
  };
}
module.exports = { create, PORT, DISC_PORT };
