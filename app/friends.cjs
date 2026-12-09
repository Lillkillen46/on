// ================= Glimt-vänner =================
// Varje ö har en vänkod. Den som har din kod kan se din Glimt (namn, färg, kläder, nivå, XP) och skicka vinkningar/godis.
// Allt går krypterat via ntfy.sh (AES-256-GCM med en nyckel som bara finns i vänkoden); ntfy ser bara obegripliga data.
// Inget annat än husdjurets uppgifter och ditt smeknamn skickas.
'use strict';
const crypto = require('node:crypto'), https = require('node:https'), fs = require('node:fs'), path = require('node:path');

const HOST = 'ntfy.sh';
const b32 = 'abcdefghijkmnpqrstuvwxyz23456789'; // utan l, o, 0, 1 så att koden är lätt att skriva av
const enc = buf => { let bits = 0, val = 0, out = ''; for (const x of buf) { val = (val << 8) | x; bits += 8; while (bits >= 5) { out += b32[(val >>> (bits - 5)) & 31]; bits -= 5; } } if (bits) out += b32[(val << (5 - bits)) & 31]; return out; };
const dec = s => { let bits = 0, val = 0; const out = []; for (const ch of s) { const i = b32.indexOf(ch); if (i < 0) throw new Error('ogiltig kod'); val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } } return Buffer.from(out); };

function create({ dir, log, onEvent, onChange }) {
  const file = path.join(dir, 'friends.json');
  let st = { me: null, list: [], last: '', gifts: {} }, on = false, timer = null, inboxT = null, mine = null;
  try { st = { ...st, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch {}
  if (!st.me) { st.me = { secret: crypto.randomBytes(15).toString('hex') }; save(); }
  function save() { try { fs.writeFileSync(file, JSON.stringify(st, null, 1)); } catch (e) { log('vänner', 'kunde inte spara: ' + e.message); } }

  const secretBuf = s => Buffer.from(s, 'hex');
  const codeOf = secret => { const c = enc(secretBuf(secret)); return 'glimt-' + c.slice(0, 6) + '-' + c.slice(6, 12) + '-' + c.slice(12); };
  const parse = code => { const s = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^glimt/, ''); const b = dec(s); if (b.length !== 15) throw new Error('fel längd'); return b.toString('hex'); };
  const keyOf = secret => Buffer.from(crypto.hkdfSync('sha256', secretBuf(secret), Buffer.from('glimt-friends-v1'), Buffer.from('aes'), 32));
  const topicOf = (secret, kind) => 'cig' + kind + crypto.createHash('sha256').update(secretBuf(secret)).update(kind).digest('hex').slice(0, 26);
  const idOf = secret => crypto.createHash('sha256').update(secretBuf(secret)).update('id').digest('hex').slice(0, 12);
  function seal(secret, obj) { const n = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', keyOf(secret), n); const b = Buffer.concat([c.update(JSON.stringify(obj)), c.final(), c.getAuthTag()]); return n.toString('base64') + '.' + b.toString('base64'); }
  function open(secret, s) { const [n, b] = String(s).split('.'); const all = Buffer.from(b, 'base64'), d = crypto.createDecipheriv('aes-256-gcm', keyOf(secret), Buffer.from(n, 'base64')); d.setAuthTag(all.subarray(-16)); return JSON.parse(Buffer.concat([d.update(all.subarray(0, -16)), d.final()]).toString('utf8')); }

  function post(topic, body) {
    return new Promise(res => { const r = https.request({ host: HOST, path: '/' + topic, method: 'POST', timeout: 15000, headers: { 'content-type': 'text/plain' } }, x => { x.resume(); x.on('end', () => res(x.statusCode === 200)); }); r.on('error', () => res(false)); r.on('timeout', () => r.destroy()); r.end(body); });
  }
  function poll(topic, since) {
    return new Promise(res => {
      const r = https.get({ host: HOST, path: `/${topic}/json?poll=1&since=${encodeURIComponent(since)}`, timeout: 20000 }, x => { let b = ''; x.on('data', d => { b += d; if (b.length > 2e6) r.destroy(); }); x.on('end', () => res(b.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(e => e?.event === 'message'))); });
      r.on('error', () => res(null)); r.on('timeout', () => r.destroy());
    });
  }
  const clean = pet => pet && ({ name: String(pet.name || 'Glimt').slice(0, 24), color: /^#[0-9a-f]{6}$/i.test(pet.color) ? pet.color : '#7a5cff', acc: Object.fromEntries(Object.entries(pet.acc || {}).filter(([k, v]) => /^[a-z]{2,6}$/.test(k) && /^[a-z0-9_-]{0,24}$/.test(String(v))).slice(0, 6)), level: Math.max(1, Math.min(999, Number(pet.level) || 1)), xp: Math.max(0, Math.min(1e9, Number(pet.xp) || 0)), nick: String(pet.nick || '').slice(0, 24) });

  // ---- min status: skickas när något ändrats (högst var 5:e minut) och minst var 10:e timme så att den finns kvar hos ntfy ----
  let lastSent = 0, lastJson = '';
  async function publish(force) {
    if (!on || !mine) return;
    const j = JSON.stringify(mine);
    if (!force && j === lastJson && Date.now() - lastSent < 10 * 3600e3) return;
    if (!force && Date.now() - lastSent < 5 * 60000) return;
    if (await post(topicOf(st.me.secret, 's'), seal(st.me.secret, { t: 'status', pet: mine, at: Date.now() }))) { lastSent = Date.now(); lastJson = j; }
  }
  // ---- vänners status ----
  async function refresh() {
    if (!on) return;
    for (const f of st.list) {
      const evs = await poll(topicOf(f.secret, 's'), '12h'); if (!evs) continue;
      for (const e of evs) { try { const m = open(f.secret, e.message); if (m.t === 'status' && (!f.at || m.at >= f.at)) { f.pet = clean(m.pet); f.at = m.at; } } catch {} }
    }
    save(); onChange();
  }
  // ---- min inkorg: vinkningar och godis från vänner ----
  async function inbox() {
    if (!on) return;
    const evs = await poll(topicOf(st.me.secret, 'i'), st.last || '12h'); if (!evs) return;
    for (const e of evs) {
      st.last = e.id;
      let m; try { m = open(st.me.secret, e.message); } catch { continue; }
      if (!m || !['wave', 'gift'].includes(m.t) || Date.now() - (m.at || 0) > 12 * 3600e3) continue;
      const friend = st.list.find(f => idOf(f.secret) === m.from);
      onEvent({ type: m.t, from: friend ? (friend.nick || friend.pet?.nick || 'En vän') : (String(m.nick || '').slice(0, 24) || 'Någon'), known: Boolean(friend), pet: clean(m.pet) });
    }
    save();
  }

  function setOn(v) {
    on = Boolean(v); clearInterval(timer); clearInterval(inboxT);
    if (on) { timer = setInterval(() => { publish(); refresh(); }, 5 * 60000); inboxT = setInterval(inbox, 45000); setTimeout(() => { publish(true); refresh(); inbox(); }, 3000); }
    onChange();
  }
  return {
    setOn,
    setMine(pet) { mine = clean(pet); publish(); },
    state: () => ({ on, code: codeOf(st.me.secret), friends: st.list.map(f => ({ id: idOf(f.secret), nick: f.nick || f.pet?.nick || '', pet: f.pet || null, at: f.at || 0 })) }),
    add(code, nick) {
      const secret = parse(code);
      if (secret === st.me.secret) throw new Error('det är din egen kod');
      if (st.list.some(f => f.secret === secret)) throw new Error('den vännen finns redan');
      if (st.list.length >= 30) throw new Error('max 30 vänner');
      st.list.push({ secret, nick: String(nick || '').slice(0, 24) }); save(); onChange(); refresh(); return true;
    },
    remove(id) { st.list = st.list.filter(f => idOf(f.secret) !== id); save(); onChange(); },
    rename(id, nick) { const f = st.list.find(x => idOf(x.secret) === id); if (f) { f.nick = String(nick || '').slice(0, 24); save(); onChange(); } },
    async send(id, kind) {
      const f = st.list.find(x => idOf(x.secret) === id); if (!f || !['wave', 'gift'].includes(kind)) return { ok: false };
      if (kind === 'gift') { const k = id + new Date().toDateString(); st.gifts[k] = (st.gifts[k] || 0) + 1; if (st.gifts[k] > 3) return { ok: false, error: 'Max 3 godis per vän och dag' }; for (const x of Object.keys(st.gifts)) if (!x.endsWith(new Date().toDateString())) delete st.gifts[x]; save(); }
      const ok = await post(topicOf(f.secret, 'i'), seal(f.secret, { t: kind, from: idOf(st.me.secret), nick: mine?.nick || '', pet: mine, at: Date.now() }));
      return { ok, error: ok ? '' : 'Kunde inte nå ntfy.sh' };
    },
    refresh,
    _t: { codeOf, parse, seal, open, topicOf },
  };
}
module.exports = { create };
