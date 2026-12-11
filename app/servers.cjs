// Serverpanel: Pterodactyl-servrar (status, CPU/RAM, start/stopp/omstart) + spelare via Minecraft-ping.
// Nyckeln (Client API, ptlc_…) sparas krypterad med Windows (safeStorage) och skickas bara till din egen panel.
'use strict';
const net = require('node:net');

// ---- Minecraft Server List Ping (protokollet som spelets serverlista använder) ----
function varint(n) { const b = []; n >>>= 0; do { let x = n & 0x7f; n >>>= 7; if (n) x |= 0x80; b.push(x); } while (n); return Buffer.from(b); }
function readVarint(buf, o) { let v = 0, s = 0, b; do { if (o >= buf.length) return null; b = buf[o++]; v |= (b & 0x7f) << s; s += 7; if (s > 35) throw new Error('bad varint'); } while (b & 0x80); return [v >>> 0, o]; }
function packet(id, body) { const d = Buffer.concat([varint(id), body]); return Buffer.concat([varint(d.length), d]); }
function mcPing(host, port, ms = 3500) {
  return new Promise((resolve, reject) => {
    const t0 = Date.now(); let buf = Buffer.alloc(0), done = false;
    const sock = net.connect({ host, port }); sock.setTimeout(ms);
    const end = (e, v) => { if (done) return; done = true; try { sock.destroy(); } catch {} e ? reject(e) : resolve(v); };
    sock.on('connect', () => {
      const h = Buffer.from(host, 'utf8'), p = Buffer.alloc(2); p.writeUInt16BE(port);
      sock.write(Buffer.concat([packet(0, Buffer.concat([varint(767), varint(h.length), h, p, varint(1)])), packet(0, Buffer.alloc(0))]));
    });
    sock.on('data', d => {
      buf = Buffer.concat([buf, d]); if (buf.length > 1 << 20) return end(new Error('för stort svar'));
      try {
        const a = readVarint(buf, 0); if (!a) return; const [len, o1] = a; if (buf.length < o1 + len) return;
        const b = readVarint(buf, o1); const c = readVarint(buf, b[1]); const s = buf.slice(c[1], c[1] + c[0]).toString('utf8');
        const j = JSON.parse(s), desc = j.description, text = typeof desc === 'string' ? desc : [desc?.text, ...(desc?.extra || []).map(x => x?.text ?? x)].filter(x => typeof x === 'string').join('');
        end(null, { online: +j.players?.online || 0, max: +j.players?.max || 0, names: (j.players?.sample || []).map(x => String(x.name || '').slice(0, 32)).filter(n => /^[\w.]{1,32}$/.test(n)).slice(0, 30),
          version: String(j.version?.name || '').slice(0, 40), motd: text.replace(/§./g, '').trim().slice(0, 120), ms: Date.now() - t0 });
      } catch (e) { end(e); }
    });
    sock.on('timeout', () => end(new Error('svarar inte'))); sock.on('error', e => end(e)); sock.on('close', () => end(new Error('stängdes')));
  });
}

// ---- FiveM: /dynamic.json (samma som serverlistan) ----
async function fxPing(host, port) {
  const t0 = Date.now(), r = await fetch(`http://${host}:${port}/dynamic.json`, { signal: AbortSignal.timeout(3500) }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(); return { online: +j.clients || 0, max: +j.sv_maxclients || 0, names: [], version: 'FiveM', motd: String(j.hostname || '').replace(/\^\d/g, '').slice(0, 120), ms: Date.now() - t0, fivem: true };
}

module.exports = function createServers({ getUrl, getKey, onChange, log }) {
  let state = { set: false, servers: [], at: 0 }, list = null, listAt = 0, timer = null, busy = false;
  const kind = new Map(); // id -> 'mc' | 'fx' | 'none' (vilken ping som funkar)
  const api = async (p, opt = {}) => {
    const base = getUrl(), key = getKey(); if (!base || !key) throw new Error('inte kopplad');
    const r = await fetch(base.replace(/\/+$/, '') + '/api/client' + p, { ...opt, headers: { Authorization: 'Bearer ' + key, Accept: 'application/json', 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (r.status === 204) return {};
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.errors?.[0]?.detail || (r.status === 401 || r.status === 403 ? 'nyckeln godkändes inte' : 'HTTP ' + r.status));
    return j;
  };
  function endpoint(s) {
    const al = (s.relationships?.allocations?.data || []).map(x => x.attributes), a = al.find(x => x.is_default) || al[0]; if (!a) return null;
    let host = a.ip_alias || a.ip; if (!host || /^(0\.0\.0\.0|127\.|::)/.test(host)) { try { host = new URL(getUrl()).hostname; } catch { return null; } }
    return { host, port: +a.port };
  }
  async function players(id, ep, egg) {
    if (!ep) return null;
    const k = kind.get(id) || (/fivem|fxserver|cfx/i.test(egg) ? 'fx' : 'mc'), tries = k === 'fx' ? ['fx', 'mc'] : k === 'none' ? [] : ['mc', 'fx'];
    for (const t of tries) { try { const v = t === 'mc' ? await mcPing(ep.host, ep.port) : await fxPing(ep.host, ep.port); kind.set(id, t); return v; } catch {} }
    return null;
  }
  async function poll() {
    if (busy) return state; busy = true;
    try {
      if (!getUrl() || !getKey()) { state = { set: false, servers: [], at: Date.now() }; return state; }
      if (!list || Date.now() - listAt > 10 * 60000) { const j = await api('?per_page=50'); list = (j.data || []).map(x => x.attributes); listAt = Date.now(); }
      const out = await Promise.all(list.map(async s => {
        const id = s.identifier, ep = endpoint(s), egg = String(s.egg_name || s.docker_image || s.invocation || '');
        let st = 'unknown', res = {};
        try { const r = await api(`/servers/${id}/resources`); st = r.attributes?.current_state || 'unknown'; res = r.attributes?.resources || {}; } catch (e) { st = 'error'; }
        if (s.is_suspended) st = 'suspended';
        const pl = st === 'running' ? await players(id, ep, egg) : null;
        return { id, name: String(s.name || id).slice(0, 60), state: st, cpu: Math.round(+res.cpu_absolute || 0), cpuMax: +s.limits?.cpu || 0, mem: +res.memory_bytes || 0, memMax: (+s.limits?.memory || 0) * 1048576,
          up: +res.uptime || 0, addr: ep ? `${ep.host}:${ep.port}` : '', players: pl, game: pl?.fivem ? 'fivem' : pl ? 'mc' : '' };
      }));
      state = { set: true, servers: out, at: Date.now() };
    } catch (e) { state = { set: true, servers: state.servers || [], error: e.message, at: Date.now() }; log?.('servrar', e.message); }
    finally { busy = false; }
    onChange(state); return state;
  }
  async function power(id, signal) {
    if (!['start', 'stop', 'restart', 'kill'].includes(signal) || !/^[a-z0-9-]{4,40}$/i.test(String(id))) return { ok: false, error: 'ogiltigt' };
    try { await api(`/servers/${id}/power`, { method: 'POST', body: JSON.stringify({ signal }) }); setTimeout(poll, 4000); setTimeout(poll, 15000); return { ok: true }; }
    catch (e) { return { ok: false, error: e.message }; }
  }
  async function test(url, key) {
    try { const r = await fetch(String(url).replace(/\/+$/, '') + '/api/client?per_page=50', { headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
      const j = await r.json().catch(() => ({})); if (!r.ok) return { ok: false, error: r.status === 401 || r.status === 403 ? 'Nyckeln godkändes inte. Använd en Client API-nyckel (ptlc_…) från Konto → API Credentials.' : 'Panelen svarade ' + r.status };
      return { ok: true, count: (j.data || []).length };
    } catch (e) { return { ok: false, error: 'Kom inte åt panelen: ' + e.message }; }
  }
  function start(every) { clearInterval(timer); timer = setInterval(poll, every); poll(); }
  return { poll, power, test, start, stop: () => clearInterval(timer), reset: () => { list = null; kind.clear(); }, get state() { return state; }, _mcPing: mcPing };
};
