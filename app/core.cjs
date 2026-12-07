// Ren Node-logik (ingen Electron): tar emot Claude Code-hooks på 127.0.0.1 och samlar status per session.
const http = require('node:http'), fs = require('node:fs'), crypto = require('node:crypto');
const PORT = 47821;
const sessions = new Map(); // id -> info
const feed = [];            // senaste händelser
const listeners = new Set(), eventListeners = new Set();
let jobs = { day: new Date().toDateString(), n: 0 };

function short(v, n = 140) { const s = typeof v === 'string' ? v : JSON.stringify(v ?? ''); return s.length > n ? s.slice(0, n) + '…' : s; }
function usageOf(file) { // summerar tokens ur transkriptet (bara läsning av din egen fil)
  try {
    const lines = fs.readFileSync(file, 'utf8').trim().split('\n');
    let input = 0, output = 0, cacheRead = 0, cacheWrite = 0, model = '';
    for (const l of lines) { let j; try { j = JSON.parse(l); } catch { continue; }
      const u = j.message?.usage; if (!u) continue; model = j.message.model || model;
      input += u.input_tokens || 0; output += u.output_tokens || 0; cacheRead += u.cache_read_input_tokens || 0; cacheWrite += u.cache_creation_input_tokens || 0; }
    return { input, output, cacheRead, cacheWrite, model };
  } catch { return null; }
}
// ---- tidslinje: vad som hände i varje session idag (sparas i en fil per dag) ----
let tl = { day: new Date().toDateString(), items: [] }, tlFile = null, tlSaveT = null;
const base = p => String(p || '').split(/[\\/]/).filter(Boolean).pop() || '';
function tlDescribe(ev) {
  const t = ev.tool_name || '', i = ev.tool_input || {};
  switch (ev.hook_event_name) {
    case 'SessionStart': return ['start', 'Session startade'];
    case 'UserPromptSubmit': return ['you', short(ev.prompt, 220)];
    case 'PermissionRequest': return ['ask', 'Bad om lov: ' + (t || 'verktyg') + (i.command ? ': ' + short(i.command, 90) : i.file_path ? ' ' + base(i.file_path) : '')];
    case 'Notification': return ['wait', short(ev.message, 160)];
    case 'Stop': return ['done', 'Klar'];
    case 'SessionEnd': return ['end', 'Session avslutades'];
    case 'PreToolUse':
      if (/^(Read|NotebookRead)$/.test(t)) return ['read', 'Läste ' + base(i.file_path || i.notebook_path)];
      if (/^(Edit|MultiEdit|NotebookEdit)$/.test(t)) return ['edit', 'Ändrade ' + base(i.file_path || i.notebook_path)];
      if (t === 'Write') return ['edit', 'Skrev ' + base(i.file_path)];
      if (t === 'Bash' || t === 'PowerShell') return ['run', 'Körde: ' + short(i.command, 120)];
      if (t === 'Grep' || t === 'Glob') return ['find', 'Sökte efter ' + short(i.pattern, 80)];
      if (t === 'WebFetch') return ['web', 'Läste webbsida ' + short(i.url, 90)];
      if (t === 'WebSearch') return ['web', 'Sökte på webben: ' + short(i.query, 90)];
      if (t === 'Task' || t === 'Agent') return ['agent', 'Startade hjälpagent: ' + short(i.description || i.prompt, 90)];
      if (t === 'TodoWrite') return ['todo', 'Uppdaterade att-göra-listan'];
      return ['tool', t + (i.file_path ? ' ' + base(i.file_path) : '')];
  }
  return null;
}
function tlAdd(ev, s) {
  const d = new Date().toDateString(); if (tl.day !== d) tl = { day: d, items: [] };
  const x = tlDescribe(ev); if (!x) return;
  tl.items.push({ at: Date.now(), sid: s.id, cwd: s.cwd, k: x[0], t: x[1] }); if (tl.items.length > 2000) tl.items.splice(0, tl.items.length - 2000);
  if (tlFile) { clearTimeout(tlSaveT); tlSaveT = setTimeout(() => { try { fs.writeFileSync(tlFile, JSON.stringify(tl)); } catch {} }, 1500); }
}
function timelineStore(file) { tlFile = file; try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (j.day === new Date().toDateString() && Array.isArray(j.items)) tl = j; } catch {} }
function timeline() { if (tl.day !== new Date().toDateString()) tl = { day: new Date().toDateString(), items: [] }; return tl.items; }
function apply(ev) {
  const id = ev.session_id || 'okänd';
  const s = sessions.get(id) || { id, cwd: ev.cwd || '', status: 'idle', started: Date.now(), tools: 0, prompts: 0, last: '', usage: null };
  s.cwd = ev.cwd || s.cwd; s.updated = Date.now();
  switch (ev.hook_event_name) {
    case 'SessionStart': s.status = 'idle'; s.started = Date.now(); break;
    case 'UserPromptSubmit': s.status = 'working'; s.prompts++; s.last = 'Du: ' + short(ev.prompt, 120); break;
    case 'PreToolUse': s.status = 'working'; s.tools++; s.last = `${ev.tool_name}: ${short(ev.tool_input?.command || ev.tool_input?.file_path || ev.tool_input?.pattern || ev.tool_input, 100)}`; break;
    case 'PostToolUse': s.status = 'working'; break;
    case 'Notification': s.status = 'waiting'; s.last = short(ev.message, 140); break;
    case 'PermissionRequest': s.status = 'waiting'; s.last = 'Vill köra ' + (ev.tool_name || 'ett verktyg') + ': ' + short(ev.tool_input?.command || ev.tool_input?.file_path || '', 90); break;
    case 'Stop': s.status = 'done'; { const d = new Date().toDateString(); if (jobs.day !== d) jobs = { day: d, n: 0 }; jobs.n++; } break;
    case 'SessionEnd': s.status = 'ended'; break;
  }
  if (ev.transcript_path) { const u = usageOf(ev.transcript_path); if (u) s.usage = u; }
  sessions.set(id, s); tlAdd(ev, s);
  for (const f of eventListeners) try { f(ev); } catch {}
  feed.unshift({ at: Date.now(), session: id.slice(0, 8), event: ev.hook_event_name, text: s.last });
  feed.length = Math.min(feed.length, 200);
  const snap = snapshot(); for (const f of listeners) try { f(snap); } catch {}
  return s;
}
function notify() { const snap = snapshot(); for (const f of listeners) try { f(snap); } catch {} }
/** Ta bort en session ur listan (påverkar inte Claude Code självt). */
function remove(id) { sessions.delete(id); notify(); }
/** Markera klara/avslutade sessioner som sedda: de visas då som Redo igen. */
function seen(ids) { let ch = false; for (const s of sessions.values()) if ((!ids || ids.includes(s.id)) && (s.status === 'done' || s.status === 'ended')) { s.status = 'idle'; s.seen = true; ch = true; } if (ch) notify(); return ch; }
const snapshot = () => ({ jobsToday: jobs.day === new Date().toDateString() ? jobs.n : 0, sessions: [...sessions.values()].sort((a, b) => b.updated - a.updated), feed: feed.slice(0, 60) });
function start(token, port = PORT) {
  const server = http.createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/hook') { res.writeHead(404).end(); return; }
    const given = Buffer.from(String(req.headers.authorization || '')), want = Buffer.from('Bearer ' + token);
    if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) { res.writeHead(401).end(); return; }
    const parts = []; let size = 0; req.on('data', c => { parts.push(c); size += c.length; if (size > 2e6) req.destroy(); });
    req.on('end', () => { try { const raw = Buffer.concat(parts); let body = raw.toString('utf8'); if (body.includes('\uFFFD')) body = raw.toString('latin1'); apply(JSON.parse(body)); res.writeHead(200).end(); } catch { res.writeHead(400).end(); } });
  });
  return new Promise((ok, fail) => { server.once('error', fail); server.listen(port, '127.0.0.1', () => ok(server)); }); // bara lokalt
}
const EVENTS = ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PermissionRequest', 'Notification', 'Stop', 'SessionEnd'];
const isOurs = (h, port) => String(h.url || '').includes(`127.0.0.1:${port}/hook`) || String(h.command || '').includes(`127.0.0.1:${port}/hook`) || String(h.command || '').includes('#claude-island');
/** Ny settings.json med våra hooks (Claude Codes inbyggda http-typ). Rör inget annat; tar bort bara våra egna gamla rader. */
function withHooks(settings, token, port = PORT) {
  const out = JSON.parse(JSON.stringify(settings || {})); out.hooks = out.hooks || {};
  for (const e of Object.keys(out.hooks)) { out.hooks[e] = (out.hooks[e] || []).filter(g => !(g.hooks || []).some(h => isOurs(h, port))); if (!out.hooks[e].length) delete out.hooks[e]; }
  for (const e of EVENTS) {
    const keep = out.hooks[e] || [];
    keep.push({ hooks: [{ type: 'http', url: `http://127.0.0.1:${port}/hook`, timeout: 5, headers: { Authorization: `Bearer ${token}` } }] });
    out.hooks[e] = keep;
  }
  return out;
}
function withoutHooks(settings, port = PORT) {
  const out = JSON.parse(JSON.stringify(settings || {})); if (!out.hooks) return out;
  for (const e of Object.keys(out.hooks)) { out.hooks[e] = out.hooks[e].filter(g => !(g.hooks || []).some(h => isOurs(h, port))); if (!out.hooks[e].length) delete out.hooks[e]; }
  if (!Object.keys(out.hooks).length) delete out.hooks; return out;
}
module.exports = { timeline, timelineStore, eventListeners, remove, seen, start, apply, snapshot, listeners, withHooks, withoutHooks, PORT, usageOf };
