// Linux-delar av ön: samma svar som Windows-skripten ger, men från Linux egna gränssnitt.
//  - Musik: MPRIS över D-Bus (Spotify, webbläsare, VLC, mpv …). Ändringar kommer som signaler, så ny låt syns direkt.
//  - Ljudmixer: pactl (PipeWire eller PulseAudio). Appar kan flyttas mellan ljudenheter.
//  - Ljudnivå/spektrum: parec spelar in enhetens "monitor" (det som spelas) lokalt; inget sparas.
//  - Temperaturer: /sys/class/hwmon och nvidia-smi. Text från bild: tesseract. Autostart: ~/.config/autostart.
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { execFile, spawn } = require('node:child_process');

const run = (cmd, args, opt = {}) => new Promise(res => {
  execFile(cmd, args, { timeout: opt.timeout || 5000, maxBuffer: 8 * 1024 * 1024, encoding: opt.enc || 'utf8', env: { ...process.env, LC_ALL: 'C' } },
    (err, out, errOut) => res({ ok: !err, out: out || '', err: err ? String(errOut || err.message) : '' }));
});
const has = async bin => (await run('sh', ['-c', `command -v ${bin}`])).ok;

// ======================= musik (MPRIS) =======================
let dbus = null; try { dbus = require('./vendor/dbus.cjs'); } catch {}
const MP = { bus: null, players: new Map(), last: '', onChange: null, ready: null, artKey: '', artB64: '', fetchArt: null };
const nice = name => { const n = name.replace('org.mpris.MediaPlayer2.', '').split('.')[0]; return n ? n[0].toUpperCase() + n.slice(1) : n; }; // "spotify", "firefox", "chromium", "vlc"
const val = v => (v && typeof v === 'object' && 'value' in v ? v.value : v);
const num = v => { v = val(v); return typeof v === 'bigint' ? Number(v) : +v || 0; };

async function mprisAdd(name) {
  if (!name.startsWith('org.mpris.MediaPlayer2.') || /playerctld$/.test(name) || MP.players.has(name)) return;
  try {
    const o = await MP.bus.getProxyObject(name, '/org/mpris/MediaPlayer2');
    const props = o.getInterface('org.freedesktop.DBus.Properties'), pl = o.getInterface('org.mpris.MediaPlayer2.Player');
    const p = { name, props, pl, t: Date.now() }; MP.players.set(name, p);
    props.on('PropertiesChanged', (iface, ch) => { if (ch && ('PlaybackStatus' in ch || 'Metadata' in ch)) p.t = Date.now(); MP.onChange?.(); });
    MP.onChange?.();
  } catch {}
}
function mprisInit(onChange) {
  MP.onChange = onChange;
  if (MP.ready) return MP.ready;
  MP.ready = (async () => {
    if (!dbus) return false;
    try {
      MP.bus = dbus.sessionBus(); MP.bus.on('error', () => {});
      const o = await MP.bus.getProxyObject('org.freedesktop.DBus', '/org/freedesktop/DBus'), D = o.getInterface('org.freedesktop.DBus');
      for (const n of await D.ListNames()) await mprisAdd(n);
      D.on('NameOwnerChanged', (n, oldO, newO) => { if (!n.startsWith('org.mpris.MediaPlayer2.')) return; if (newO) mprisAdd(n); else { MP.players.delete(n); MP.onChange?.(); } });
      return true;
    } catch { MP.bus = null; return false; }
  })();
  return MP.ready;
}
async function mprisRead(p) {
  const a = await p.props.GetAll('org.mpris.MediaPlayer2.Player');
  const md = val(a.Metadata) || {}, g = k => val(md[k]);
  const artist = g('xesam:artist'); let pos = 0; try { pos = num(await p.props.Get('org.mpris.MediaPlayer2.Player', 'Position')) / 1e6; } catch {}
  return { name: p.name, status: val(a.PlaybackStatus) || 'Stopped', title: String(g('xesam:title') || ''), artist: Array.isArray(artist) ? artist.join(', ') : String(artist || ''),
    album: String(g('xesam:album') || ''), dur: num(md['mpris:length']) / 1e6, pos, art: String(g('mpris:artUrl') || ''), t: p.t };
}
// välj spelare: en som spelar (den som ändrades senast), annars den senast använda med en låt
async function mprisPick() {
  const all = [];
  for (const p of MP.players.values()) { try { const r = await mprisRead(p); if (r.title || r.status === 'Playing') all.push(r); } catch {} }
  all.sort((x, y) => ((y.status === 'Playing') - (x.status === 'Playing')) || (y.name === MP.last) - (x.name === MP.last) || y.t - x.t);
  return all[0] || null;
}
async function artOf(url) {
  if (!url) return '';
  if (url === MP.artKey) return MP.artB64;
  let b = null;
  try {
    if (url.startsWith('file://')) { const f = decodeURIComponent(new URL(url).pathname); if (fs.statSync(f).size < 3e6) b = fs.readFileSync(f); }
    else if (/^https:\/\//.test(url) && MP.fetchArt) b = await MP.fetchArt(url);
    else if (url.startsWith('data:image/')) b = Buffer.from(url.split(',')[1] || '', 'base64');
  } catch {}
  MP.artKey = url; MP.artB64 = b && b.length > 0 && b.length < 3e6 ? b.toString('base64') : ''; return MP.artB64;
}
// samma svar som media.ps1: { title, artist, album, app, playing, pos, dur, at, upd, art? } eller { none: true }
async function media(cmd, opts = {}) {
  MP.fetchArt = opts.fetchArt || MP.fetchArt;
  if (!(await mprisInit(opts.onChange))) return null;
  const r = await mprisPick(); if (!r) return { none: true };
  MP.last = r.name;
  const p = MP.players.get(r.name);
  if (cmd !== 'state' && p) { try { if (cmd === 'toggle') await p.pl.PlayPause(); else if (cmd === 'next') await p.pl.Next(); else if (cmd === 'prev') await p.pl.Previous(); } catch {} }
  const o = { title: r.title, artist: r.artist, album: r.album, app: nice(r.name), playing: r.status === 'Playing', pos: r.pos, dur: r.dur, at: Date.now(), upd: Date.now() };
  const key = r.art; if (key !== MP.sentArt) { MP.sentArt = key; o.art = await artOf(r.art); }
  return o;
}

// ======================= ljudmixer (pactl) =======================
const pj = async args => { const r = await run('pactl', ['-f', 'json', ...args]); if (!r.ok) return null; try { return JSON.parse(r.out); } catch { return null; } };
const volOf = v => { const ch = Object.values(v || {}); if (!ch.length) return 0; return Math.max(...ch.map(c => parseInt(c.value_percent, 10) || 0)) / 100; };
let MIXERR = '';
async function mixList() {
  if (!(await has('pactl'))) { MIXERR = 'pactl saknas. Installera det med: sudo pacman -S libpulse'; return { error: MIXERR }; }
  const [sinks, ins, def] = await Promise.all([pj(['list', 'sinks']), pj(['list', 'sink-inputs']), run('pactl', ['get-default-sink'])]);
  if (!sinks) return { error: 'Kunde inte läsa ljudenheterna (pactl). Kör PipeWire (pipewire-pulse) eller PulseAudio?' };
  const defName = def.out.trim(), byIdx = new Map(sinks.map(s => [s.index, s]));
  const devices = sinks.map(s => ({ id: s.name, name: s.description || s.name, def: s.name === defName, vol: volOf(s.volume), mute: !!s.mute, peak: 0, apps: [] }));
  for (const i of ins || []) {
    const pr = i.properties || {}, s = byIdx.get(i.sink); if (!s) continue;
    if (pr['media.role'] === 'event' || pr['application.id'] === 'org.PulseAudio.pavucontrol') continue;
    const pid = +pr['application.process.id'] || 1000000 + i.index;
    const name = pr['application.name'] || pr['application.process.binary'] || pr['media.name'] || 'App';
    const d = devices.find(x => x.id === s.name);
    d.apps.push({ pid, sys: false, name, path: pr['application.process.binary'] || '', icon: '', vol: volOf(i.volume), mute: !!i.mute, peak: 0, active: !i.corked, route: s.name !== defName ? s.name : '', idx: i.index });
  }
  const md = devices.find(d => d.def) || devices[0];
  return { master: md ? { vol: md.vol, mute: md.mute, peak: 0, dev: md.name } : { vol: 0, mute: false, peak: 0, dev: '' }, devices, apps: devices.flatMap(d => d.apps) };
}
const pct = v => `${Math.max(0, Math.min(150, Math.round(v)))}%`;
async function mix(cmd, a, b, c) {
  const L = await mixList(); if (L.error) return L;
  const def = L.devices.find(d => d.def), devOk = id => L.devices.some(d => d.id === id);
  const appsOf = (pid, dev) => L.apps.filter(x => x.pid === +pid && (!dev || L.devices.find(d => d.id === dev)?.apps.includes(x)));
  const P = (...x) => run('pactl', x);
  if (cmd === 'master' && def) await P('set-sink-volume', def.id, pct(+a));
  else if (cmd === 'mmute' && def) await P('set-sink-mute', def.id, a ? '1' : '0');
  else if (cmd === 'dset' && devOk(a)) await P('set-sink-volume', a, pct(+b));
  else if (cmd === 'dmute' && devOk(a)) await P('set-sink-mute', a, b ? '1' : '0');
  else if (cmd === 'default' && devOk(a)) { await P('set-default-sink', a); }
  else if (cmd === 'aset' && devOk(a)) { for (const x of appsOf(b, a)) await P('set-sink-input-volume', String(x.idx), pct(+c)); }
  else if (cmd === 'amute' && devOk(a)) { for (const x of appsOf(b, a)) await P('set-sink-input-mute', String(x.idx), c ? '1' : '0'); }
  else if (cmd === 'set') { for (const x of appsOf(a)) await P('set-sink-input-volume', String(x.idx), pct(+b)); }
  else if (cmd === 'mute') { for (const x of appsOf(a)) await P('set-sink-input-mute', String(x.idx), b ? '1' : '0'); }
  else if (cmd === 'route') { const to = b && devOk(b) ? b : def?.id; if (to) for (const x of appsOf(a)) await P('move-sink-input', String(x.idx), to); }
  else return L;
  return mixList();
}

// ======================= ljudnivå + spektrum (parec) =======================
// Spelar in det som spelas på en ljudenhet (dess monitor) och räknar nivå + 32 frekvensband, samma format som Windows-mätaren.
const MT = { proc: null, dev: '', cb: null, want: '', timer: null, ring: new Float32Array(2048), pos: 0, sm: new Float32Array(32), rate: 48000 };
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
}
const HANN = Float32Array.from({ length: 2048 }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / 2047));
function meterTick() {
  const N = 2048, re = new Float64Array(N), im = new Float64Array(N); let pk = 0;
  for (let i = 0; i < N; i++) { const v = MT.ring[(MT.pos + i) & (N - 1)]; re[i] = v * HANN[i]; const a = Math.abs(v); if (i > N - 1600 && a > pk) pk = a; }
  fft(re, im);
  const lo = 30, hi = Math.min(16000, MT.rate / 2 - 100), bin = MT.rate / N, spec = [];
  for (let b = 0; b < 32; b++) {
    const f0 = lo * Math.pow(hi / lo, b / 32), f1 = lo * Math.pow(hi / lo, (b + 1) / 32);
    const i0 = Math.max(1, Math.floor(f0 / bin)), i1 = Math.max(i0, Math.min(N / 2 - 1, Math.floor(f1 / bin)));
    let mx = 0; for (let k = i0; k <= i1; k++) { const m = re[k] * re[k] + im[k] * im[k]; if (m > mx) mx = m; }
    const db = 10 * Math.log10(mx / (N * N / 16) + 1e-12) + 3 * Math.log2(Math.max(1, (f0 + f1) / 2 / 100));
    const v = Math.max(0, Math.min(1, (db + 62) / 58));
    MT.sm[b] = v > MT.sm[b] ? v : MT.sm[b] * 0.82 + v * 0.18; spec.push(Math.round(MT.sm[b] * 99));
  }
  MT.cb?.(pk, spec);
}
function meterStop() { try { MT.proc?.kill(); } catch {} MT.proc = null; clearInterval(MT.timer); MT.timer = null; MT.dev = ''; }
// want: '' = av, 'dev:<sink>' = en viss enhet, annars appnamn (t.ex. "spotify") -> enheten där den appen spelar
async function meter(want, cb) {
  MT.cb = cb; MT.want = want;
  if (!want) return meterStop();
  if (!(await has('parec'))) { cb?.(-1, null); return; }
  let dev = '';
  if (want.startsWith('dev:')) dev = want.slice(4);
  else { const L = await mixList(); if (L.error) return cb?.(-1, null); const w = want.toLowerCase();
    const hit = L.devices.find(d => d.apps.some(x => x.active && (x.name.toLowerCase().includes(w) || x.path.toLowerCase().includes(w) || w.includes(x.path.toLowerCase() || '\u0000'))));
    dev = hit?.id || L.devices.find(d => d.def)?.id || ''; }
  if (!dev) return cb?.(-1, null);
  if (dev === MT.dev && MT.proc) return;
  meterStop(); MT.dev = dev;
  const p = spawn('parec', ['-d', dev + '.monitor', '--format=float32le', '--rate=48000', '--channels=1', '--latency-msec=20', '--raw'], { stdio: ['ignore', 'pipe', 'ignore'] });
  MT.proc = p; let rest = Buffer.alloc(0);
  p.stdout.on('data', d => { const b = rest.length ? Buffer.concat([rest, d]) : d; const n = Math.floor(b.length / 4);
    for (let i = 0; i < n; i++) { MT.ring[MT.pos] = b.readFloatLE(i * 4); MT.pos = (MT.pos + 1) & 2047; } rest = b.subarray(n * 4); });
  p.on('exit', () => { if (MT.proc === p) { MT.proc = null; MT.dev = ''; } });
  MT.timer = setInterval(meterTick, 33);
}

// ======================= temperaturer =======================
async function temps() {
  const out = { cpu: null, gpu: null, gpuName: '', fans: [], src: 'linux' };
  try {
    for (const h of fs.readdirSync('/sys/class/hwmon')) {
      const d = path.join('/sys/class/hwmon', h), name = (() => { try { return fs.readFileSync(path.join(d, 'name'), 'utf8').trim(); } catch { return ''; } })();
      const t = f => { try { return +fs.readFileSync(path.join(d, f), 'utf8') / 1000; } catch { return null; } };
      if (/k10temp|coretemp|zenpower|cpu_thermal/.test(name)) { const v = t('temp1_input'); if (v != null && (out.cpu == null || v > out.cpu)) out.cpu = Math.round(v); }
      if (name === 'amdgpu') { const v = t('temp2_input') ?? t('temp1_input'); if (v != null) { out.gpu = Math.round(v); out.gpuName = 'AMD GPU'; } }
      for (const f of fs.readdirSync(d)) if (/^fan\d+_input$/.test(f)) { const r = +fs.readFileSync(path.join(d, f), 'utf8'); if (r > 0) out.fans.push(r); }
    }
  } catch {}
  if (await has('nvidia-smi')) { const r = await run('nvidia-smi', ['--query-gpu=temperature.gpu,name', '--format=csv,noheader,nounits']);
    if (r.ok) { const [tt, n] = r.out.trim().split('\n')[0].split(',').map(s => s.trim()); if (+tt) { out.gpu = +tt; out.gpuName = n || 'NVIDIA'; } } }
  return out;
}

// GPU-användning i procent: AMD/Intel via kärnans gpu_busy_percent, NVIDIA via nvidia-smi (det kort som jobbar mest)
async function gpu() {
  let best = null;
  try { for (const c of fs.readdirSync('/sys/class/drm')) { if (!/^card\d+$/.test(c)) continue; try { const v = parseInt(fs.readFileSync(`/sys/class/drm/${c}/device/gpu_busy_percent`, 'utf8'), 10); if (Number.isFinite(v)) best = Math.max(best ?? 0, v); } catch {} } } catch {}
  if (await has('nvidia-smi')) { const r = await run('nvidia-smi', ['--query-gpu=utilization.gpu', '--format=csv,noheader,nounits']); if (r.ok) for (const l of r.out.split('\n')) { const v = parseInt(l, 10); if (Number.isFinite(v)) best = Math.max(best ?? 0, v); } }
  return best;
}

// ======================= text från bild (tesseract) =======================
async function ocr(png, langs = 'swe+eng') {
  if (!(await has('tesseract'))) return { error: 'tesseract saknas. Installera det med: sudo pacman -S tesseract tesseract-data-swe tesseract-data-eng' };
  const l = await run('tesseract', ['--list-langs']); const have = new Set(l.out.split('\n').map(s => s.trim()));
  const use = langs.split('+').filter(x => have.has(x)).join('+') || 'eng';
  const r = await run('tesseract', [png, '-', '-l', use], { timeout: 30000 });
  return r.ok ? { text: r.out.trim() } : { error: 'tesseract: ' + r.err.slice(0, 200) };
}

// ======================= autostart, lås, appar, terminal =======================
const autoFile = () => path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'autostart', 'claude-island.desktop');
const launcher = () => process.env.APPIMAGE || process.execPath;
function autostart(on) {
  try { if (on) { fs.mkdirSync(path.dirname(autoFile()), { recursive: true });
      fs.writeFileSync(autoFile(), `[Desktop Entry]\nType=Application\nName=Claude Island\nExec="${launcher()}"\nX-GNOME-Autostart-enabled=true\nX-KDE-autostart-after=panel\n`); }
    else fs.rmSync(autoFile(), { force: true }); } catch {}
}
const autostartOn = () => fs.existsSync(autoFile());
function lock() { execFile('loginctl', ['lock-session'], () => execFile('xdg-screensaver', ['lock'], () => {})); }
// program från .desktop-filer (för "Appar"-sidan)
function apps() {
  const dirs = [path.join(os.homedir(), '.local/share/applications'), '/usr/share/applications', '/var/lib/flatpak/exports/share/applications', path.join(os.homedir(), '.local/share/flatpak/exports/share/applications')];
  const out = new Map();
  for (const d of dirs) { let fl = []; try { fl = fs.readdirSync(d); } catch { continue; }
    for (const f of fl) { if (!f.endsWith('.desktop')) continue; try { const t = fs.readFileSync(path.join(d, f), 'utf8'), g = k => (new RegExp(`^${k}=(.*)$`, 'm').exec(t) || [])[1];
      if (/^NoDisplay=true/m.test(t) || /^Type=(?!Application)/m.test(t)) continue; const name = g('Name'); if (name && !out.has(f)) out.set(f, { name, id: f.replace(/\.desktop$/, ''), exec: path.join(d, f) }); } catch {} } }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name, 'sv'));
}
function openApp(desktopFile) { execFile('gtk-launch', [path.basename(desktopFile, '.desktop')], err => { if (err) execFile('kioclient', ['exec', desktopFile], () => {}); }); }
// öppna en terminal med en kommandorad (Konsole, GNOME Terminal, kitty, Alacritty, foot, xterm …)
async function terminal(cmdline, cwd) {
  const terms = [['konsole', ['--workdir', cwd, '-e', 'bash', '-lc', cmdline]], ['gnome-terminal', ['--working-directory=' + cwd, '--', 'bash', '-lc', cmdline]], ['kitty', ['-d', cwd, 'bash', '-lc', cmdline]],
    ['alacritty', ['--working-directory', cwd, '-e', 'bash', '-lc', cmdline]], ['foot', ['-D', cwd, 'bash', '-lc', cmdline]], ['xfce4-terminal', ['--working-directory=' + cwd, '-x', 'bash', '-lc', cmdline]], ['xterm', ['-e', 'bash', '-lc', `cd "${cwd}"; ${cmdline}`]]];
  for (const [b, a] of terms) if (await has(b)) { spawn(b, a, { detached: true, stdio: 'ignore', cwd }).unref(); return true; }
  return false;
}

module.exports = { media, mix, meter, meterStop, temps, gpu, ocr, autostart, autostartOn, lock, apps, openApp, terminal, has, run };
