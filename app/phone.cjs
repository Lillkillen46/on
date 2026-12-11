// ================= Telefon: notiser från Android-appen, krypterade hela vägen =================
// Hur det funkar:
//  * Ön har ett eget nyckelpar (X25519). Den publika nyckeln finns i QR-koden du skannar med telefonen.
//  * Telefonen skapar ett eget nyckelpar och räknar fram samma hemliga nyckel som ön (Diffie-Hellman).
//    Av den görs en AES-256-GCM-nyckel. Allt som skickas är krypterat och kan inte ändras utan att det märks.
//  * Koppling kräver en engångskod som bara finns i QR-koden och gäller i 5 minuter.
//  * Varje meddelande har ett löpnummer, så gamla meddelanden kan inte spelas upp igen.
//  * Ingen server: telefonen pratar direkt med datorn på ditt eget nätverk.
'use strict';
const crypto = require('node:crypto'), http = require('node:http'), https = require('node:https'), dgram = require('node:dgram'), os = require('node:os'), fs = require('node:fs'), path = require('node:path');

const PORT = 47830, DISC_PORT = 47831, SALT = Buffer.from('claude-island-phone-v1'), MAX_BODY = 64 * 1024, MAX_UP = 100 * 1024 * 1024;
const SPKI_X25519 = Buffer.from('302a300506032b656e032100', 'hex');

function create({ dir, safeStorage, onNotify, onChange, log, onEvent = () => {}, saveDir = () => dir, ntfy = null }) {
  const file = path.join(dir, 'phone.json');
  let st = { phones: [], muted: [], history: [] }, me = null, server = null, udp = null, pairing = null, enabled = false, bt = { on: false, ok: false, error: '' };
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
    const nonce = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, nonce); c.setAAD(Buffer.from(id)); // id, eller id|pc för det som går till telefonen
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

  // ---- köer till telefonen (svar, text, filer). Telefonen hämtar dem själv med /poll, så telefonen behöver ingen egen server ----
  const live = new Map(); // id -> { q: [], wait: null, pseq }
  const L = id => { if (!live.has(id)) live.set(id, { q: [], wait: null, pseq: Date.now(), files: new Map() }); return live.get(id); };
  const online = p => Date.now() - (p.lastPoll || 0) < 45000;
  const isLap = p => p.kind === 'laptop'; // laptopen (Linux-klienten) använder samma koppling som telefonen
  const target = kind => st.phones.filter(p => (kind === 'laptop') === isLap(p));
  function push(p, item) {
    const l = L(p.id); item = { ...item, pseq: ++l.pseq }; l.q.push(item); if (l.q.length > 50) l.q.shift();
    if (l.wait) { const w = l.wait; l.wait = null; w(); }
    // via internet också när det är påslaget (telefonen kan ha lämnat hemmet utan att ön märkt det). Telefonen hoppar över dubletter.
    if (relay.on) relayPush(p, item);
  }

  // ---- internet: krypterade meddelanden via ntfy.sh. ntfy ser bara obegripliga data och ett hemligt ämnesnamn som bara ön och telefonen kan räkna fram ----
  const NTFY = ntfy?.host || 'ntfy.sh', NET = ntfy?.http ? http : https, NPORT = ntfy?.port; // ntfy-värden går att byta i tester
  let relay = { on: false, ok: false, error: '' }; const subs = new Map();
  const relayState = () => relay;
  const topics = p => { const h = crypto.createHash('sha256').update(keyFor(p.pub)).update('ntfy-topic').digest('hex').slice(0, 28); return { up: 'ciu' + h, down: 'cid' + h }; };
  function relayPush(p, item) {
    const body = JSON.stringify(seal(keyFor(p.pub), p.id + '|pc', item));
    if (body.length > 3800) return; // för stort för ntfy (t.ex. lång text): bara via wifi/Bluetooth
    const r = NET.request({ host: NTFY, port: NPORT, path: '/' + topics(p).down, method: 'POST', timeout: 15000, headers: { 'content-type': 'text/plain', 'X-Cache': 'yes' } }, res => { res.resume(); });
    r.on('error', e => log('telefon', 'ntfy skicka: ' + e.message)); r.on('timeout', () => r.destroy()); r.end(body);
  }
  function relaySub(p) {
    if (subs.has(p.id)) return;
    const st0 = { req: null, wait: 2000, alive: true }; subs.set(p.id, st0);
    const go = () => {
      if (!st0.alive || !relay.on) return;
      const since = p.ntfyLast || '10m';
      const req = NET.get({ host: NTFY, port: NPORT, path: `/${topics(p).up}/json?since=${encodeURIComponent(since)}`, headers: { 'user-agent': 'ClaudeIsland' } }, res => {
        if (res.statusCode !== 200) { relay = { ...relay, ok: false, error: 'ntfy svarade ' + res.statusCode }; onChange(); res.resume(); return; }
        relay = { ...relay, ok: true, error: '' }; onChange(); st0.wait = 2000;
        let buf = '';
        res.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); try { onRelay(p, JSON.parse(line)); } catch {} } });
      });
      req.on('error', e => { relay = { ...relay, ok: false, error: e.message }; onChange(); });
      req.on('close', () => { if (st0.alive && relay.on) { setTimeout(go, st0.wait); st0.wait = Math.min(st0.wait * 2, 60000); } });
      st0.req = req;
    };
    go();
  }
  function onRelay(p, ev) {
    if (ev.event !== 'message' || !ev.message) return;
    if (ev.id) { p.ntfyLast = ev.id; saveSoon(); }
    try {
      const j = JSON.parse(ev.message); if (j.id !== p.id) return;
      const msg = open(keyFor(p.pub), p.id, j.n, j.c);
      if (!seqOk(p, msg.seq) || msg.t === 'upstart') return; // filer går bara via wifi/Bluetooth
      p.last = Date.now(); onMsg(p, msg); onChange();
    } catch (e) { log('telefon', 'ntfy: nekat meddelande (' + e.message + ')'); }
  }
  function setRelay(on) {
    relay = { on: Boolean(on), ok: false, error: '' };
    for (const [, x] of subs) { x.alive = false; try { x.req?.destroy(); } catch {} } subs.clear();
    if (relay.on && enabled) for (const p of st.phones) relaySub(p);
    for (const p of st.phones) { const l = L(p.id); l.q.push({ t: 'cfg', relay: relay.on, pseq: ++l.pseq }); if (l.wait) { const w = l.wait; l.wait = null; w(); } }
    onChange();
  }
  let saveT = 0; const saveSoon = () => { if (Date.now() - saveT > 60000) { saveT = Date.now(); save(); } };
  // löpnummer: tiden i ms från telefonen. Tillåt att två trådar på telefonen kommer i fel ordning, men aldrig samma nummer två gånger
  function seqOk(p, seq) {
    seq = Number(seq); if (!Number.isFinite(seq)) return false;
    p.seen = Array.isArray(p.seen) ? p.seen : [];
    if (seq <= p.seq - 120000 || p.seen.includes(seq)) return false;
    p.seen.push(seq); if (p.seen.length > 300) p.seen.splice(0, 100);
    if (seq > p.seq) p.seq = seq; return true;
  }

  // ---- filer från telefonen: först "upstart" (krypterat namn och storlek), sedan själva filen krypterad i en egen förfrågan ----
  const ups = new Map();
  const safeName = n => String(n).replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/^\.+/, '').slice(0, 120) || 'fil';
  function upload(req, res, ip, done) {
    const m = /^\/up\/([a-f0-9]{16})\/([a-f0-9]{8,32})$/.exec(req.url);
    const p = m && st.phones.find(x => x.id === m[1]), u = m && ups.get(m[1] + '|' + m[2]);
    if (!p || !u || Date.now() > u.until) { fail(ip); req.resume(); return done(403); }
    ups.delete(m[1] + '|' + m[2]);
    const parts = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > u.size + 64) { req.destroy(); return; } parts.push(c); });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(parts); if (raw.length < 29) throw new Error('för kort');
        const d = crypto.createDecipheriv('aes-256-gcm', keyFor(p.pub), raw.subarray(0, 12)); d.setAAD(Buffer.from(p.id + '|up|' + m[2])); d.setAuthTag(raw.subarray(-16));
        const data = Buffer.concat([d.update(raw.subarray(12, -16)), d.final()]);
        const folder = saveDir(); fs.mkdirSync(folder, { recursive: true });
        let name = safeName(u.name), file = path.join(folder, name), i = 1;
        while (fs.existsSync(file)) { const ext = path.extname(name); file = path.join(folder, `${path.basename(name, ext)} (${i++})${ext}`); }
        fs.writeFileSync(file, data);
        st.history.unshift({ app: isLap(p) ? 'Från laptopen' : 'Från telefonen', pkg: '', title: 'Fil', text: path.basename(file), at: Date.now(), phone: p.name }); st.history = st.history.slice(0, 40); save();
        onEvent({ type: 'file', phone: p.name, from: p.kind || 'phone', file, name: path.basename(file), size: data.length }); onChange();
        done(200);
      } catch (e) { fail(ip); log('telefon', 'uppladdning nekad: ' + e.message); done(403); }
    });
  }

  // ett meddelande från telefonen (samma oavsett om det kom via wifi, Bluetooth eller internet). Returnerar [kod, svar] vid fel.
  // ---- meddelanden: notiser som går att svara på samlas i trådar per app + avsändare ----
  function addMsg(p, pkg, app, title, m, rk) {
    st.threads = Array.isArray(st.threads) ? st.threads : [];
    const key = pkg + '|' + title;
    let t = st.threads.find(x => x.key === key);
    if (!t) { t = { key, pkg, app, title, pid: p.id, msgs: [] }; st.threads.unshift(t); }
    if (m.in && t.msgs.length && t.msgs[t.msgs.length - 1].in && t.msgs[t.msgs.length - 1].text === m.text) { t.last = m.at; if (rk) { t.rk = rk; t.rkAt = m.at; } return; } // samma notis uppdaterad
    t.msgs.push({ in: Boolean(m.in), text: String(m.text || '').slice(0, 400), at: m.at || Date.now() }); t.msgs = t.msgs.slice(-25);
    t.last = m.at || Date.now(); t.app = app || t.app; t.pid = p.id; if (rk) { t.rk = rk; t.rkAt = t.last; }
    if (m.in) t.unread = (t.unread || 0) + 1;
    st.threads.sort((a, b) => b.last - a.last); st.threads = st.threads.slice(0, 40);
  }

  function onMsg(p, msg) {
    if (msg.t === 'n') {
      const n = { app: String(msg.app || '').slice(0, 40), pkg: String(msg.pkg || '').slice(0, 120), title: String(msg.title || '').slice(0, 120), text: String(msg.text || '').slice(0, 400), at: Date.now(), phone: p.name, pid: p.id, rk: msg.rk ? String(msg.rk).slice(0, 64) : '' };
      if (n.pkg && !st.muted.includes(n.pkg)) { st.history.unshift(n); st.history = st.history.slice(0, 40); onNotify(n); }
      if (n.rk && n.pkg && !st.muted.includes(n.pkg)) addMsg(p, n.pkg, n.app, n.title, { in: true, text: n.text, at: n.at }, n.rk);
      (st.apps = st.apps || {})[n.pkg] = n.app; // kom ihåg appnamn för att kunna tysta dem
      save();
    } else if (msg.t === 'bat' && !isLap(p)) {
      const prev = p.bat; p.bat = { level: Math.max(0, Math.min(100, Number(msg.level) || 0)), plugged: Boolean(msg.plugged), at: Date.now() };
      onEvent({ type: 'bat', phone: p.name, bat: p.bat, prev }); saveSoon();
    } else if (msg.t === 'text') {
      const text = String(msg.text || '').slice(0, 20000);
      if (text) { st.history.unshift({ app: isLap(p) ? 'Från laptopen' : 'Från telefonen', pkg: '', title: 'Text', text: text.slice(0, 400), at: Date.now(), phone: p.name }); st.history = st.history.slice(0, 40); save(); onEvent({ type: 'text', phone: p.name, from: p.kind || 'phone', text }); }
    } else if (msg.t === 'upstart') {
      const size = Number(msg.size) || 0, uid = String(msg.uid || '');
      const lim = isLap(p) ? 200 : 100; if (!/^[a-f0-9]{8,32}$/.test(uid) || size <= 0 || size > lim * 1024 * 1024) return [413, { error: `filen är för stor (max ${lim} MB)` }];
      ups.set(p.id + '|' + uid, { name: String(msg.name || 'fil'), size, until: Date.now() + 10 * 60000 });
    } else if (msg.t === 'lock' && !isLap(p)) {
      onEvent({ type: 'lock', phone: p.name });
    } else if (msg.t === 'ack') {
      onEvent({ type: 'ack', phone: p.name, from: p.kind || 'phone', what: String(msg.what || ''), ok: Boolean(msg.ok), error: String(msg.error || '').slice(0, 200) });
    }
    return null;
  }

  function handle(req, res) {
    const ip = req.socket.remoteAddress || '';
    const done = (code, obj) => { if (res.headersSent || res.destroyed) return; res.writeHead(code, { 'content-type': 'application/json' }); res.end(obj ? JSON.stringify(obj) : ''); };
    if (req.method === 'POST' && req.url.startsWith('/up/')) return upload(req, res, ip, done);
    if (req.method !== 'POST' || !['/pair', '/n', '/poll', '/fetch'].includes(req.url)) return done(404);
    if (blocked(ip)) return done(429);
    const parts = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { req.destroy(); return; } parts.push(c); });
    req.on('end', () => {
      let j; try { j = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { fail(ip); return done(400); }
      try {
        if (req.url === '/pair') {
          if (!pairing || Date.now() > pairing.until) return done(403, { error: 'Ön väntar inte på någon koppling. Tryck Visa QR-kod i ön och skanna igen.' });
          const pubB = Buffer.from(String(j.pub || ''), 'base64'); if (pubB.length !== 32) throw new Error('nyckel');
          const id = fp(pubB), key = keyFor(j.pub), msg = open(key, id, j.n, j.c);
          if (msg.t !== 'pair' || typeof msg.token !== 'string' || msg.token.length !== pairing.token.length || !crypto.timingSafeEqual(Buffer.from(msg.token), Buffer.from(pairing.token))) throw new Error('kod');
          st.phones = st.phones.filter(p => p.id !== id);
          st.phones.push({ id, pub: j.pub, name: String(msg.name || (msg.kind === 'laptop' ? 'Laptop' : 'Telefon')).slice(0, 40), kind: msg.kind === 'laptop' ? 'laptop' : 'phone', seq: Number(msg.seq) || 0, added: Date.now(), last: Date.now() });
          pairing = null; save(); onChange();
          log('telefon', 'kopplad: ' + id);
          if (relay.on) { const np = st.phones.find(x => x.id === id); relaySub(np); setTimeout(() => push(np, { t: 'cfg', relay: true }), 1000); }
          return done(200, { id, ...seal(key, id, { t: 'ok', name: os.hostname().slice(0, 40) }) });
        }
        const p = st.phones.find(x => x.id === j.id); if (!p) return done(401, { error: 'okänd telefon, koppla igen' });
        const key = keyFor(p.pub), msg = open(key, p.id, j.n, j.c);
        if (!seqOk(p, msg.seq)) throw new Error('gammalt meddelande');
        p.last = Date.now();
        if (req.url === '/poll') {
          p.lastPoll = Date.now(); saveSoon();
          const l = L(p.id), first = !l.greeted; l.greeted = true; // första kontakten sedan ön startade: skicka inställningarna (Bluetooth-kanal, internet)
          if (first) { onChange(); l.q.push({ t: 'cfg', relay: relay.on, ...(bt.ok && bt.ch ? { btch: bt.ch } : {}), pseq: ++l.pseq }); }
          const flush = () => { const items = l.q.splice(0, 10).map(it => seal(key, p.id + '|pc', it)); done(200, { items }); };
          if (l.q.length) return flush();
          const t = setTimeout(() => { if (l.wait === w) l.wait = null; flush(); }, 25000);
          const w = () => { clearTimeout(t); flush(); };
          if (l.wait) l.wait(); // en äldre väntande förfrågan avslutas
          l.wait = w; req.socket.on('close', () => { if (l.wait === w) { l.wait = null; clearTimeout(t); } });
          return;
        }
        if (req.url === '/fetch') {
          const f = L(p.id).files.get(String(msg.fid));
          if (!f || Date.now() > f.until) return done(404);
          let data; try { data = fs.readFileSync(f.path); } catch { return done(410); }
          const nonce = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, nonce); c.setAAD(Buffer.from(p.id + '|f|' + msg.fid));
          const body = Buffer.concat([nonce, c.update(data), c.final(), c.getAuthTag()]);
          res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': body.length }); res.end(body);
          L(p.id).files.delete(String(msg.fid)); return;
        }
        const r = onMsg(p, msg); if (r) return done(r[0], r[1]);
        onChange(); return done(200);
      } catch (e) { fail(ip); log('telefon', `nekad från ${ip}: ${e.message}`); return done(403); }
    });
  }

  function start() {
    if (server) return;
    load();
    server = http.createServer(handle); server.headersTimeout = 5000; server.requestTimeout = 10 * 60000; // stora filer från telefonen får ta tid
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
      return { on: enabled, running: Boolean(server), bt, relay: relayState(), ips: lanIps(), port: PORT, phones: target('phone').map(p => ({ id: p.id, name: p.name, last: p.last, added: p.added, bat: p.bat || null, online: online(p) })), laptops: target('laptop').map(p => ({ id: p.id, name: p.name, last: p.last, added: p.added, online: online(p) })), muted: st.muted, apps: st.apps || {}, history: st.history.slice(0, 30), threads: (st.threads || []).map(t => ({ ...t, canReply: Boolean(t.rk && Date.now() - (t.rkAt || 0) < 24 * 3600e3) })), pairing: pairing ? { until: pairing.until } : null, fp: fp(myPub()) };
    },
    // till telefonen. Returnerar antal telefoner det skickades till (de hämtar det själva inom några sekunder)
    reply(pid, rk, text) {
      const p = st.phones.find(x => x.id === pid); if (!p || !rk || isLap(p)) return 0;
      push(p, { t: 'reply', rk: String(rk), text: String(text).slice(0, 2000) });
      const t = (st.threads || []).find(x => x.rk === rk); if (t) { addMsg(p, t.pkg, t.app, t.title, { in: false, text, at: Date.now() }); save(); onChange(); }
      return 1;
    },
    clearPhone() { const ps = target('phone'); for (const p of ps) push(p, { t: 'clearall' }); return ps.length; },
    ring(stop) { const ps = target('phone'); for (const p of ps) push(p, { t: stop ? 'ringstop' : 'ring' }); return ps.length; },
    rename(id, name) { const p = st.phones.find(x => x.id === id); if (!p) return false; p.name = String(name || '').trim().slice(0, 40) || p.name; save(); onChange(); return true; },
    readThread(key) { const t = (st.threads || []).find(x => x.key === key); if (t && t.unread) { t.unread = 0; save(); onChange(); } },
    dropThread(key) { st.threads = (st.threads || []).filter(x => x.key !== key); save(); onChange(); },
    sendText(text, kind = 'phone') { text = String(text || '').slice(0, 20000); if (!text) return 0; const ps = target(kind); for (const p of ps) push(p, { t: 'text', text }); return ps.length; },
    sendFile(file, kind = 'phone') {
      const stt = fs.statSync(file), max = kind === 'laptop' ? 200 : 50; if (!stt.isFile()) throw new Error('inte en fil'); if (stt.size > max * 1024 * 1024) throw new Error(`filen är större än ${max} MB`);
      const ps = target(kind); for (const p of ps) { const fid = crypto.randomBytes(9).toString('hex'); L(p.id).files.set(fid, { path: file, until: Date.now() + 15 * 60000 }); push(p, { t: 'file', fid, name: path.basename(file).slice(0, 120), size: stt.size }); }
      return ps.length;
    },
    pair(qrcode) {
      if (!enabled) this.setEnabled(true);
      pairing = { token: crypto.randomBytes(18).toString('base64url'), until: Date.now() + 5 * 60000 };
      const payload = JSON.stringify({ ci: 1, h: lanIps(), p: PORT, k: myPub().toString('base64'), t: pairing.token, f: fp(myPub()) });
      const q = qrcode(0, 'M'); q.addData(payload); q.make();
      onChange(); return { svg: q.createSvgTag({ cellSize: 5, margin: 3, scalable: true }), payload, until: pairing.until, ips: lanIps() };
    },
    // laptopen har ingen kamera: samma kopplingsdata som QR-koden, som en kod att klistra in i terminalen
    laptopCode() {
      if (!enabled) this.setEnabled(true);
      pairing = { token: crypto.randomBytes(18).toString('base64url'), until: Date.now() + 10 * 60000 };
      const code = 'CI1.' + Buffer.from(JSON.stringify({ ci: 1, h: lanIps(), p: PORT, k: myPub().toString('base64'), t: pairing.token, f: fp(myPub()) })).toString('base64url');
      onChange(); return { code, until: pairing.until, ips: lanIps() };
    },
    cancelPair() { pairing = null; onChange(); },
    setBt(x) { const ch0 = bt.ch, ok0 = bt.ok; bt = { ...bt, ...x }; for (const p of st.phones) delete p.wasOnline; if (bt.ok && bt.ch && (bt.ch !== ch0 || !ok0)) for (const p of st.phones) push(p, { t: 'cfg', btch: bt.ch }); onChange(); }, // telefonen får veta Bluetooth-kanalen (om sökningen efter tjänsten inte fungerar)
    setRelay,
    remove(id) { const x = subs.get(id); if (x) { x.alive = false; try { x.req?.destroy(); } catch {} subs.delete(id); } st.phones = st.phones.filter(p => p.id !== id); save(); onChange(); },
    mute(pkg, on) { st.muted = on ? [...new Set([...st.muted, pkg])] : st.muted.filter(x => x !== pkg); save(); onChange(); },
    clear() { st.history = []; save(); onChange(); },
    clearAll() { st.history = []; st.threads = []; save(); onChange(); },
    // bara för test
    _internals: () => ({ keyFor, seal, open, fp, myPub }),
  };
}
module.exports = { create, PORT, DISC_PORT };
