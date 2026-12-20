const { app, BrowserWindow, ipcMain, dialog, screen, globalShortcut, shell, clipboard, nativeImage, safeStorage, net, Tray, Menu, desktopCapturer, powerMonitor, Notification, session } = require('electron');
// ---- Linux: samma funktioner via Linux egna gränssnitt (linux.cjs). Ön körs via XWayland (X11) så att den kan ligga överst
// och placeras fritt även i Wayland (KDE, GNOME, Hyprland). ----
const LX = process.platform === 'linux' ? require('./linux.cjs') : null;
// i en AppImage måste omstarten gå via själva AppImage-filen (den monterade mappen försvinner när ön stängs)
const relaunchApp = () => process.env.APPIMAGE ? app.relaunch({ execPath: process.env.APPIMAGE, args: [] }) : app.relaunch();
if (LX) { try { app.commandLine.appendSwitch('ozone-platform', 'x11'); app.commandLine.appendSwitch('enable-transparent-visuals'); } catch {} }

const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const core = require('./core.cjs');
// ---- larm och timers ska gå även när ett spel/helskärm täcker ön: stäng av Chromiums ström-/gömd-fönster-läge ----
for (const sw of ['disable-renderer-backgrounding', 'disable-background-timer-throttling', 'disable-backgrounding-occluded-windows']) app.commandLine.appendSwitch(sw);
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
// ---- felsökningslogg (%APPDATA%\claude-island\logg.txt): bara fel och viktiga händelser, inga lösenord ----
function logw(tag, msg) { try { const f = path.join(app.getPath('userData'), 'logg.txt'); try { if (fs.statSync(f).size > 400000) fs.renameSync(f, f + '.1'); } catch {}
  fs.appendFileSync(f, `${new Date().toISOString()} [${tag}] ${String(msg).replace(/rcon \S+/gi, 'rcon ***').slice(0, 2000)}\n`); } catch {} }
// ---- sparläge: Auto slår på för datorer med få kärnor eller lite minne ----
const WEAK = os.cpus().length <= 2 || os.totalmem() <= 4.6e9 || (os.cpus().length <= 4 && os.totalmem() <= 8.6e9);
const lite = () => { if (prefs && laptopNow()) return true; const l = (prefs || {}).lite || 'auto'; return l === 'on' || (l === 'auto' && WEAK); };
const every = (fn, ms, liteMs) => { const run = async () => { try { await fn(); } catch {} setTimeout(run, lite() ? liteMs : ms); }; setTimeout(run, ms); };
process.on('uncaughtException', e => logw('fel', e.stack || e.message));
process.on('unhandledRejection', e => logw('fel', (e && (e.stack || e.message)) || e));

const tokenFile = () => path.join(app.getPath('userData'), 'token.txt');
function token() { try { return fs.readFileSync(tokenFile(), 'utf8').trim(); } catch { const t = crypto.randomBytes(24).toString('hex'); fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(tokenFile(), t, { mode: 0o600 }); return t; } }
const settingsPath = () => path.join(os.homedir(), '.claude', 'settings.json');
const readSettings = () => { try { return JSON.parse(fs.readFileSync(settingsPath(), 'utf8')); } catch { return {}; } };

let win, setWin;
const KEY_DEFAULTS = { open: 'Control+Alt+C', tuck: 'Control+Alt+H', snap: 'Control+Alt+S', home: 'Control+Alt+Shift+1', music: 'Control+Alt+Shift+2', claude: 'Control+Alt+Shift+3', focus: 'Control+Alt+Shift+4', clips: 'Control+Alt+Shift+5', notes: 'Control+Alt+Shift+6', tray: 'Control+Alt+Shift+7', cal: 'Control+Alt+Shift+8', net: 'Control+Alt+Shift+9', explain: 'Control+Alt+F', search: 'Control+Alt+K', ocr: 'Control+Alt+T', recog: 'Control+Alt+J', translate: 'Control+Alt+Y', color: 'Control+Alt+P', layout1: '', layout2: '', layout3: '', layout4: '' };
const ALL_TABS = ['home', 'claude', 'music', 'pet', 'jul', 'games', 'fivem', 'servers', 'phone', 'net', 'focus', 'tray', 'clips', 'notes', 'cal', 'proton', 'set'];
const ALL_PILL = ['status', 'fivem', 'vpn', 'music', 'lyrics', 'mail', 'clock', 'jobs', 'cpu', 'ram', 'gpu', 'battery', 'ping', 'phonebat', 'devbat', 'servers', 'temp'];
const ALL_CARDS = ['claude', 'music', 'focus', 'mail', 'next', 'weather', 'system', 'proton'];
const PRESETS = { compact: { width: 520, height: 205, scale: 87 }, normal: { width: 600, height: 236, scale: 100 }, large: { width: 700, height: 275, scale: 117 } };
const WIDGET_TYPES = ['pet', 'fivem', 'servers', 'quote', 'stats', 'clock', 'music', 'claude', 'focus', 'mail', 'weather', 'next', 'system', 'note', 'apps'];
const DEFAULTS = { navV2: false, widgets: [{ t: 'clock', w: 2 }, { t: 'music', w: 2 }, { t: 'claude', w: 1 }, { t: 'focus', w: 1 }], widgetRows: 1, width: 520, height: 205, scale: 87, pillH: 28, clockSize: 96, navSize: 'normal', cardRadius: 16, glow: 55, bgMode: 'solid', bg: '#000000', bg2: '#1a1030', textColor: '#f2f2f5', apps: [], homeDock: true, home: 'widgets', clockFont: 'display', clockWeight: 800, clockColor: '#ffffff', clockGrad: '', cards: ['claude', 'music', 'mail'], tabs: ALL_TABS, pillOrder: ALL_PILL, tabColors: {}, radius: 30, border: false, uiFont: 'segoe', size: 'compact', style: 'attached', glass: 0, musicColor: true, open: 'hover', display: 'main', clock: 'auto', speed: 'fast', sound: true, volume: 70, pack: 'classic', confetti: true, autostart: false,
  lyrics: false, pet: true, petName: 'Glimt', petColor: '#7a5cff', chatMode: 'chat', chatDir: '', chatModel: 'default', chatEffort: 'auto', chatThinking: 'auto', chatTall: true, chatTallH: 520, chatTallW: 760, chatV2: false, gameBig: true, calBig: true, phoneBig: true, phoneInGame: true, devBat: true, auddToken: '', pteroUrl: '', srvAlert: true, srvBig: true, petBig: true, homeBig: true, musicBig: true, meterSrc: '', musicFx: true, musicViz: true, musicSmooth: true, musicFast: true, laptop: 'off', musicSrc: 'auto', localUrl: 'http://127.0.0.1:1234', localModel: '', localExplain: false, localThink: true, tempOn: false, tempUrl: 'http://127.0.0.1:8085', tempCpuMax: 90, tempGpuMax: 95, friendsOn: false, nick: '', phone: false, phoneBt: true, phoneRelay: false, gameW: 760, gameH: 440, askedHooks: false, autoHide: 'off', fsMode: 'ghost', ghostOpacity: 30, hideLine: true, showDelay: 250, askedAutostart: false, webArt: true, weatherOn: false, city: '', ics: '', icsG: '', keys: KEY_DEFAULTS, clips: false, pill: { status: true, fivem: false, vpn: false, music: true, lyrics: false, mail: false, clock: false, jobs: false, cpu: true, ram: true, gpu: false, battery: false, ping: false, phonebat: false, devbat: false, servers: false, temp: false }, pos: 'center', accent: '#d4733a', peek: true, delay: 700, name: '',
  petTalk: 'some', quiet: false, quietFocus: true, quietFull: true, quietKeep: true, vpnApp: 'proton', vpnAppPath: '', slotApps: { mail: 'proton', pass: 'proton', auth: 'proton' }, slotHide: { mail: false, pass: false, auth: false, vpn: false }, lite: 'auto', updAuto: true, fivemAddr: '', fivemTx: '', fivemRes: '', weatherFx: true, weatherFxStr: 60, celebrate: true, petBirthday: '', quoteKind: 'mix',
  buddy: '', petVoice: 'chirp', petVoiceVol: 70, petEvents: { claude: true, focus: true, level: true, needs: true, jul: true, update: true, vpn: true, fivem: true },
  pulse: 'beat', pulseColor: 'cover', pulseStrength: 60, vpnAdapter: '', netPing: false, pingHost: '1.1.1.1', netAutoIp: false, explainStyle: 'simple', acc: { head: '', face: '', neck: '', top: '' },
  remind: { on: true, from: '08:00', to: '23:00', days: 'all', idle: 5, focus: true, full: true, sound: true, notify: false, stay: true, snooze: 10,
    items: [{ id: 'water', name: 'Drick ett glas vatten', icon: '💧', every: 45, on: true }, { id: 'stretch', name: 'Res dig och sträck på dig', icon: '🧘', every: 60, on: true },
      { id: 'pause', name: 'Ta en kort paus från skärmen', icon: '☕', every: 90, on: false }, { id: 'eyes', name: 'Vila ögonen: titta långt bort i 20 sekunder', icon: '👀', every: 20, on: false }] } };
const prefsFile = () => path.join(app.getPath('userData'), 'prefs.json');
let prefs = null;
function loadPrefs() { if (!prefs) { let p = {}, existed = false; try { p = JSON.parse(fs.readFileSync(prefsFile(), 'utf8')); existed = true; } catch {} if (existed && p.askedSetup === undefined) p.askedSetup = true; if (existed && !p.chatV2) { p.chatTall = true; p.chatTallH = Math.max(+p.chatTallH || 0, 520); p.chatTallW = 760; p.chatV2 = true; } if (existed && !p.navV2 && Array.isArray(p.tabs)) { p.tabs = p.tabs.filter(t => t !== 'set'); p.navV2 = true; } prefs = { askedSetup: false, ...DEFAULTS, ...p, pill: { ...DEFAULTS.pill, ...(p.pill || {}) }, keys: { ...KEY_DEFAULTS, ...(p.keys || {}) } }; if (p.width === undefined && PRESETS[p.size]) Object.assign(prefs, PRESETS[p.size]); if (prefs.autoHide === true) prefs.autoHide = 'covered';
    if (Array.isArray(p.tabs) && !Array.isArray(p.knownTabs)) { for (const t of ['pet', 'games']) if (!p.tabs.includes(t)) { const i = Math.max(0, prefs.tabs.indexOf('set')); prefs.tabs = [...prefs.tabs]; prefs.tabs.splice(i, 0, t); } }
    else if (Array.isArray(p.knownTabs)) { for (const t of ALL_TABS) if (!p.knownTabs.includes(t) && !prefs.tabs.includes(t)) { const after = t === 'jul' ? prefs.tabs.indexOf('pet') : t === 'phone' || t === 'servers' ? prefs.tabs.indexOf('fivem') : -1; const si = prefs.tabs.indexOf('set'); const i = after >= 0 ? after + 1 : si >= 0 ? si : prefs.tabs.length; prefs.tabs = [...prefs.tabs]; prefs.tabs.splice(i, 0, t); } }
    prefs.knownTabs = ALL_TABS; if (prefs.autoHide === false) prefs.autoHide = 'off'; } return prefs; }
// ---- laptopläge: stänger av det som drar mest ström och processor. Av, på, eller bara när datorn går på batteri. ----
// Dina egna val sparas oförändrade; laptopläget lägger sig bara ovanpå så länge det är aktivt.
const LAPTOP_OFF = { lite: 'on', musicFx: false, musicViz: false, musicSmooth: false, musicFast: false, pulse: 'off', weatherFx: false, celebrate: false, tempOn: false };
let onBattery = false, effCache = null, effKey = null;
const laptopNow = () => { const m = (prefs || {}).laptop || 'off'; return m === 'on' || (m === 'battery' && onBattery); };
function getPrefs() {
  const raw = loadPrefs(); if (!laptopNow()) return raw;
  if (effKey !== raw) { effKey = raw; effCache = { ...raw, ...LAPTOP_OFF, laptopActive: true }; }
  return effCache;
}
function setPrefs(part) {
  const p = loadPrefs(); prefs = { ...p, ...part, pill: { ...p.pill, ...(part.pill || {}) }, keys: { ...p.keys, ...(part.keys || {}) }, tabColors: part.tabColors === null ? {} : { ...p.tabColors, ...(part.tabColors || {}) } };
  const pick = (k, list) => { if (!list.includes(prefs[k])) prefs[k] = DEFAULTS[k]; };
  pick('size', ['compact', 'normal', 'large', 'custom']); pick('style', ['attached', 'floating']); pick('open', ['hover', 'click']); pick('clock', ['auto', '12', '24']); pick('speed', ['fast', 'normal']); pick('pack', ['classic', '8bit', 'soft', 'bells']);
  prefs.glass = Math.min(80, Math.max(0, Math.round(+prefs.glass || 0))); prefs.volume = Math.min(100, Math.max(0, Math.round(+prefs.volume || 0)));
  prefs.city = String(prefs.city || '').slice(0, 80); prefs.ics = /^https:\/\//.test(String(prefs.ics || '')) ? String(prefs.ics).slice(0, 1000) : ''; prefs.icsG = /^https:\/\//.test(String(prefs.icsG || '').replace(/^webcal:/, 'https:')) ? String(prefs.icsG).replace(/^webcal:/, 'https:').slice(0, 1000) : '';
  const listOf = (v, all, min = 0) => { const a = Array.isArray(v) ? [...new Set(v.map(String).filter(x => all.includes(x)))] : []; return a.length >= min ? a : null; };
  prefs.tabs = listOf(prefs.tabs, ALL_TABS, 1) || ALL_TABS.filter(t => t !== 'set');
  if (!prefs.navV2) { prefs.tabs = prefs.tabs.filter(t => t !== 'set'); prefs.navV2 = true; } // inställningar finns under ⋯ i stället
  prefs.pillOrder = listOf(prefs.pillOrder, ALL_PILL) || ALL_PILL; for (const k of ALL_PILL) if (!prefs.pillOrder.includes(k)) prefs.pillOrder.push(k);
  { const ids = new Set((Array.isArray(prefs.apps) ? prefs.apps : []).map(a => String(a.id)));
    const c = Array.isArray(prefs.cards) ? [...new Set(prefs.cards.map(String).filter(x => ALL_CARDS.includes(x) || (x.startsWith('app:') && ids.has(x.slice(4)))))] : [];
    prefs.cards = (c.length ? c : DEFAULTS.cards).slice(0, 4); }
  if (part.size && PRESETS[part.size] && !('width' in part)) Object.assign(prefs, PRESETS[part.size]);
  if ('width' in part || 'height' in part || 'scale' in part) { const pr = Object.entries(PRESETS).find(([, v]) => v.width === +prefs.width && v.height === +prefs.height && v.scale === +prefs.scale); prefs.size = pr ? pr[0] : 'custom'; }
  const num = (k, lo, hi) => { prefs[k] = Math.min(hi, Math.max(lo, Math.round(+prefs[k] || DEFAULTS[k]))); };
  num('width', 380, 1000); num('height', 160, 420); num('scale', 70, 150); num('pillH', 22, 44); num('clockSize', 48, 150); num('cardRadius', 4, 28); num('glow', 0, 100);
  pick('chatMode', ['chat', 'read', 'edit']); pick('chatModel', ['default', 'opus', 'sonnet', 'haiku', 'fable', 'local']); pick('chatEffort', ['auto', 'low', 'medium', 'high', 'xhigh', 'max']); pick('chatThinking', ['auto', 'on', 'off']);
  if (!prefs.chatV2) { prefs.chatTall = true; prefs.chatTallH = Math.max(+prefs.chatTallH || 0, 520); prefs.chatTallW = 760; prefs.chatV2 = true; } // större chatt som standard
  prefs.chatTallW = Math.min(1400, Math.max(0, Math.round(+prefs.chatTallW || 0)));
  prefs.chatTall = Boolean(prefs.chatTall); prefs.gameBig = prefs.gameBig !== false; prefs.gameW = Math.min(1400, Math.max(400, Math.round(+prefs.gameW || 760))); prefs.gameH = Math.min(900, Math.max(220, Math.round(+prefs.gameH || 440))); prefs.chatTallH = Math.min(900, Math.max(260, Math.round(+prefs.chatTallH || 520))); prefs.chatDir = prefs.chatDir && path.isAbsolute(String(prefs.chatDir)) ? String(prefs.chatDir).slice(0, 500) : '';
  prefs.homeDock = prefs.homeDock !== false; prefs.pet = prefs.pet !== false; prefs.petName = String(prefs.petName || 'Glimt').slice(0, 20); if (!/^#[0-9a-f]{6}$/i.test(prefs.petColor || '')) prefs.petColor = '#7a5cff'; prefs.autoHide = prefs.autoHide === true ? 'covered' : ['off', 'covered', 'always'].includes(prefs.autoHide) ? prefs.autoHide : 'off';
  pick('fsMode', ['ghost', 'hide', 'show']); prefs.ghostOpacity = Math.min(90, Math.max(5, Math.round(+prefs.ghostOpacity || 30))); prefs.hideLine = prefs.hideLine !== false;
  prefs.showDelay = Math.min(1500, Math.max(0, Math.round(+prefs.showDelay || 0)));



  prefs.fivemAddr = /^[A-Za-z0-9.-]{1,253}(:\d{1,5})?$/.test(String(prefs.fivemAddr || '').trim()) ? String(prefs.fivemAddr).trim() : '';
  prefs.fivemTx = /^https?:\/\/[^\s"'<>]{1,300}$/i.test(String(prefs.fivemTx || '').trim()) ? String(prefs.fivemTx).trim() : '';
  prefs.fivemRes = String(prefs.fivemRes || '').split(/[,\s]+/).filter(x => /^[\w.-]{1,64}$/.test(x)).slice(0, 20).join(', ');
  prefs.quiet = Boolean(prefs.quiet); prefs.quietFocus = prefs.quietFocus !== false; prefs.quietFull = prefs.quietFull !== false; prefs.quietKeep = prefs.quietKeep !== false;
  if (prefs.keys?.explain === 'Control+Alt+E') prefs.keys = { ...prefs.keys, explain: 'Control+Alt+F' }; // AltGr+E skriver € på svenskt tangentbord
  if (prefs.keys?.search === 'Control+Alt+Space') prefs.keys = { ...prefs.keys, search: 'Control+Alt+K' }; // Claude-appen använder Ctrl+Alt+Mellanslag
  { const ok = { mail: ['proton', 'outlook', 'thunderbird', 'other'], pass: ['proton', 'bitwarden', 'onepassword', 'keepassxc', 'other'], auth: ['proton', 'ente', 'other'] }, a = { ...DEFAULTS.slotApps, ...(p.slotApps || {}), ...(part.slotApps || {}) };
    prefs.slotApps = Object.fromEntries(Object.keys(ok).map(k => [k, ok[k].includes(a[k]) ? a[k] : 'proton'])); const h = { ...DEFAULTS.slotHide, ...(p.slotHide || {}), ...(part.slotHide || {}) }; prefs.slotHide = Object.fromEntries(Object.keys(DEFAULTS.slotHide).map(k => [k, Boolean(h[k])])); }
  pick('vpnApp', ['proton', 'surfshark', 'nordvpn', 'mullvad', 'other']); prefs.vpnAppPath = /\.(exe|lnk)$/i.test(String(prefs.vpnAppPath || '')) ? String(prefs.vpnAppPath).slice(0, 400) : '';
  pick('lite', ['auto', 'on', 'off']);
  prefs.updAuto = prefs.updAuto !== false; prefs.weatherFx = prefs.weatherFx !== false; prefs.weatherFxStr = Math.min(100, Math.max(10, Math.round(+prefs.weatherFxStr || 60))); prefs.celebrate = prefs.celebrate !== false;
  prefs.petBirthday = /^\d{4}-\d{2}-\d{2}$/.test(String(prefs.petBirthday || '')) ? prefs.petBirthday : ''; pick('quoteKind', ['mix', 'fakta', 'citat', 'kod']);
  pick('buddy', ['', 'katt', 'spoke', 'pingvin']); pick('petVoice', ['off', 'chirp', 'soft']); prefs.petVoiceVol = Math.min(100, Math.max(5, Math.round(+prefs.petVoiceVol || 70)));
  pick('pulse', ['off', 'calm', 'beat']); pick('pulseColor', ['cover', 'theme']); pick('explainStyle', ['simple', 'tech', 'translate']);
  prefs.pulseStrength = Math.min(100, Math.max(10, Math.round(+prefs.pulseStrength || 60)));
  prefs.laptop = ['off', 'on', 'battery'].includes(prefs.laptop) ? prefs.laptop : 'off';
  prefs.musicSrc = ['auto', 'spotify', 'apple', 'deezer'].includes(prefs.musicSrc) ? prefs.musicSrc : 'auto';
  prefs.meterSrc = /^[\w{}.#\\-]{4,300}$/.test(String(prefs.meterSrc || '')) ? String(prefs.meterSrc) : '';
  prefs.vpnAdapter = String(prefs.vpnAdapter || '').slice(0, 120); prefs.netPing = Boolean(prefs.netPing); prefs.netAutoIp = Boolean(prefs.netAutoIp);
  prefs.pingHost = /^[A-Za-z0-9.:-]{1,253}$/.test(String(prefs.pingHost || '')) ? String(prefs.pingHost) : '1.1.1.1';
  pick('petTalk', ['off', 'some', 'often']);
  { const e = { ...DEFAULTS.petEvents, ...(p.petEvents || {}), ...(part.petEvents || {}) }; prefs.petEvents = Object.fromEntries(Object.keys(DEFAULTS.petEvents).map(k => [k, e[k] !== false])); }
  { const A = { head: ['', 'tomteluva', 'krona', 'renhorn', 'luciakrona', 'horlurar'], face: ['', 'solglasogon', 'stjarnglasogon'], neck: ['', 'halsduk', 'julsjal', 'rosett'], top: ['', 'julstjarna'] };
    const a = { ...(p.acc || {}), ...(part.acc || {}) }; prefs.acc = Object.fromEntries(Object.keys(A).map(k => [k, A[k].includes(a[k]) ? a[k] : ''])); }
  { const r0 = { ...DEFAULTS.remind, ...(p.remind || {}), ...(part.remind || {}) }, tm = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : null;
    const items = (Array.isArray(r0.items) ? r0.items : DEFAULTS.remind.items).slice(0, 12).map((x, i) => ({ id: String(x.id || 'c' + i).replace(/[^\w-]/g, '').slice(0, 24) || 'c' + i, name: String(x.name || 'Påminnelse').slice(0, 80), icon: [...String(x.icon || '🔔')].slice(0, 2).join(''), every: Math.min(480, Math.max(1, Math.round(+x.every || 30))), on: x.on !== false }));
    prefs.remind = { on: r0.on !== false, from: tm(r0.from) || '08:00', to: tm(r0.to) || '23:00', days: ['all', 'weekdays'].includes(r0.days) ? r0.days : 'all', idle: Math.min(60, Math.max(0, Math.round(+r0.idle || 0))),
      focus: r0.focus !== false, full: r0.full !== false, sound: r0.sound !== false, notify: Boolean(r0.notify), stay: r0.stay !== false, snooze: Math.min(120, Math.max(1, Math.round(+r0.snooze || 10))), items }; }
  pick('navSize', ['small', 'normal', 'large']); pick('bgMode', ['solid', 'gradient']);
  for (const c of ['bg', 'bg2', 'textColor']) if (!/^#[0-9a-f]{6}$/i.test(prefs[c])) prefs[c] = DEFAULTS[c];
  prefs.apps = (Array.isArray(prefs.apps) ? prefs.apps : []).slice(0, 24).map(a => ({ id: String(a.id || Date.now()).slice(0, 40), name: String(a.name || 'App').slice(0, 60), target: String(a.target || '').slice(0, 1000), startup: Boolean(a.startup), dock: a.dock !== false }))
    .filter(a => a.target.startsWith('appid:') ? /^appid:[\w.!\-{}\\ ]+$/.test(a.target) : path.isAbsolute(a.target));
  pick('home', ['widgets', 'cards', 'clock', 'dials']);
  { const ids = new Set((prefs.apps || []).map(a => String(a.id)));
    const wl = Array.isArray(prefs.widgets) ? prefs.widgets.map(x => ({ t: String(x?.t || ''), w: Math.min(3, Math.max(1, Math.round(+x?.w || 1))) })).filter(x => WIDGET_TYPES.includes(x.t) || (x.t.startsWith('app:') && ids.has(x.t.slice(4)))) : null;
    prefs.widgets = (wl && wl.length ? wl : DEFAULTS.widgets).slice(0, 10); prefs.widgetRows = +prefs.widgetRows === 2 ? 2 : 1; } pick('clockFont', ['display', 'mono', 'rounded', 'serif', 'condensed']); pick('uiFont', ['segoe', 'mono', 'serif']);
  prefs.clockWeight = [300, 500, 700, 800, 900].includes(+prefs.clockWeight) ? +prefs.clockWeight : 800;
  for (const c of ['clockColor']) if (!/^#[0-9a-f]{6}$/i.test(prefs[c])) prefs[c] = DEFAULTS[c];
  if (prefs.clockGrad && !/^#[0-9a-f]{6},#[0-9a-f]{6}$/i.test(prefs.clockGrad)) prefs.clockGrad = '';
  prefs.radius = Math.min(40, Math.max(8, Math.round(+prefs.radius || 30))); prefs.border = Boolean(prefs.border);
  const tc = {}; for (const [k, v] of Object.entries(prefs.tabColors || {})) if (ALL_TABS.includes(k) && /^#[0-9a-f]{6}$/i.test(v)) tc[k] = v; prefs.tabColors = tc;
  for (const k of Object.keys(prefs.keys)) if (!(k in KEY_DEFAULTS) || !/^[A-Za-z0-9+]{1,60}$/.test(String(prefs.keys[k]))) prefs.keys[k] = KEY_DEFAULTS[k] || '';
  if (!['left', 'center', 'right', 'custom'].includes(prefs.pos)) prefs.pos = 'center';
  prefs.customX = Math.round(+prefs.customX || 0); prefs.customY = Math.max(0, Math.round(+prefs.customY || 0));
  prefs.delay = Math.min(5000, Math.max(200, Number(prefs.delay) || 700));
  if (!/^#[0-9a-f]{6}$/i.test(prefs.accent)) prefs.accent = DEFAULTS.accent;
  prefs.name = String(prefs.name || '').slice(0, 40);
  prefs.localUrl = /^https?:\/\/[^\s"'<>]{3,200}$/i.test(String(prefs.localUrl || '').trim()) ? String(prefs.localUrl).trim().replace(/\/+$/, '') : 'http://127.0.0.1:1234'; prefs.localModel = String(prefs.localModel || '').slice(0, 200); prefs.localExplain = Boolean(prefs.localExplain); prefs.localThink = prefs.localThink !== false;
  prefs.pteroUrl = /^https?:\/\/[^\s"'<>]{3,200}$/i.test(String(prefs.pteroUrl || '').trim()) ? String(prefs.pteroUrl).trim().replace(/\/+$/, '') : '';
  prefs.tempUrl = /^http:\/\/(127\.0\.0\.1|localhost|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+):\d{2,5}$/.test(String(prefs.tempUrl || '').trim()) ? String(prefs.tempUrl).trim() : 'http://127.0.0.1:8085';
  prefs.tempCpuMax = Math.min(110, Math.max(50, +prefs.tempCpuMax || 90)); prefs.tempGpuMax = Math.min(120, Math.max(50, +prefs.tempGpuMax || 95)); prefs.auddToken = /^[A-Za-z0-9]{0,64}$/.test(String(prefs.auddToken || '')) ? String(prefs.auddToken || '') : ''; prefs.nick = String(prefs.nick || '').slice(0, 24);
  fs.writeFileSync(prefsFile(), JSON.stringify(prefs, null, 2));
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('prefs', getPrefs());
  place(lastKind);
  if ('keys' in part) registerKeys();
  if ('autoHide' in part || 'fsMode' in part) setTimeout(() => pushLook(), 0);
  try { tray?.setContextMenu(trayMenu()); } catch {}
  if ('autostart' in part) applyAutostart(Boolean(prefs.autostart));
  if ('city' in part || 'weatherOn' in part) pollWeather();
  if ('ics' in part || 'icsG' in part) pollIcs();
  if ('phone' in part) phoneMod?.setEnabled(prefs.phone);
  if ('friendsOn' in part) friendsMod?.setOn(prefs.friendsOn);
  if ('phone' in part || 'phoneBt' in part) { btTries = 0; setTimeout(btBridge, 500); }
  if ('phone' in part || 'phoneRelay' in part) phoneMod?.setRelay(prefs.phone && prefs.phoneRelay);
  return prefs;
}
const smallWidth = () => { const p = getPrefs().pill; return 60 + (p.status ? 120 : 10) + ['clock', 'jobs', 'cpu', 'ram'].filter(k => p[k]).length * 74; };
let lastKind = 'small', tallNow = null;
const SIZES = { compact: [520, 205], normal: [600, 236], large: [700, 275] };
const SIZE = { small: [300, 28], get big() { const P = getPrefs(); return [P.width, P.height]; } };
function place(kind) {
  if (!win || win.isDestroyed()) return;
  lastKind = kind;
  const P = getPrefs(), disp = screen.getAllDisplays().find(d => String(d.id) === String(P.display)) || screen.getPrimaryDisplay();
  const [w00, h00] = SIZE.big, w = tallNow?.w ? Math.max(w00, tallNow.w) : w00, h0 = tallNow?.h ? Math.max(h00, tallNow.h) : h00, h = h0 + (P.style === 'floating' ? 10 : 0) + 2, area = disp.workArea, pos = P.pos;
  if (editingPos) return;
  let x = pos === 'left' ? area.x + 24 : pos === 'right' ? area.x + area.width - w - 24 : area.x + (area.width - w) / 2, y = area.y;
  if (pos === 'custom') { x = Math.min(Math.max(area.x, area.x + P.customX), area.x + area.width - w); y = Math.min(Math.max(area.y, area.y + P.customY), area.y + area.height - h); }
  const nb = { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) }, b = win.getBounds();
  if (b.x !== nb.x || b.y !== nb.y || b.width !== nb.width || b.height !== nb.height) { win.setResizable(true); win.setBounds(nb, false); win.setResizable(false); }
  updateHit(true);
}
// vilken del av fönstret som är "ön" just nu (resten släpper igenom klick)
let bubble = null; // pratbubblan under ön (CSS-px i fönstret)
ipcMain.on('win:bubble', (_e, r) => { bubble = r && r.w > 0 ? { x: +r.x || 0, y: +r.y || 0, w: Math.min(900, +r.w), h: Math.min(400, +r.h) } : null; updateHit(true); });
function bubbleRect() { if (!bubble || !win) return null; const b = win.getBounds(), z = getPrefs().scale / 100; return { x: b.x + Math.round(bubble.x * z), y: b.y + Math.round(bubble.y * z), width: Math.round(bubble.w * z), height: Math.round(bubble.h * z) }; }
function activeRect() {
  const b = win.getBounds(), P = getPrefs(), z = P.scale / 100, top = P.style === 'floating' ? 10 : 0;
  if (lastKind !== 'small') return { x: b.x, y: b.y, width: b.width, height: b.height };
  const pw = Math.round((pillW || 200) * z), ph = Math.round(P.pillH * z) + top;
  const x = P.pos === 'left' ? b.x : P.pos === 'right' ? b.x + b.width - pw : b.x + Math.round((b.width - pw) / 2);
  return { x, y: b.y, width: pw, height: ph };
}
function createWindow() {
  win = new BrowserWindow({ width: SIZE.small[0], height: SIZE.small[1], frame: false, transparent: true, alwaysOnTop: true, skipTaskbar: true, resizable: false, movable: false, thickFrame: false, minWidth: 1, minHeight: 1, useContentSize: true, hasShadow: false,
    backgroundColor: '#00000000', icon: path.join(__dirname, 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  place(process.env.ISLAND_OPEN ? 'big' : 'small');
  win.loadFile(path.join(__dirname, 'index.html'));
}
app.whenReady().then(async () => {
  try { await core.start(token()); } catch (e) { dialog.showErrorBox('Claude Island', `Port ${core.PORT} är upptagen (kör du redan appen?).\n${e.message}`); }
  createWindow();
  makeTray();
  core.listeners.add(snap => { for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('snapshot', snap); });
  registerKeys();
});
ipcMain.on('win:size', (_e, kind) => place(kind));
// larm/timer ringer: visa ön ovanpå spelet (utan att ta fokus från det)
ipcMain.on('alert:peek', (_e, ms) => { // kort titt ovanpå spelet, tar inte fokus
  try { if (!win || win.isDestroyed()) return; peekUntil = Date.now() + Math.min(15000, Math.max(2000, Number(ms) || 8000)); if (!win.isVisible()) win.showInactive(); win.setAlwaysOnTop(true, 'screen-saver'); win.moveTop(); pushLook();
    setTimeout(() => { if (Date.now() >= peekUntil) pushLook(); }, peekUntil - Date.now() + 50); } catch (e) { logw('fel', 'peek: ' + e.message); } });
ipcMain.on('alert:ring', () => { try { if (!win || win.isDestroyed()) return; if (!win.isVisible()) win.showInactive(); win.setAlwaysOnTop(true, 'screen-saver'); win.moveTop(); place(lastKind); } catch (e) { logw('fel', 'alert: ' + e.message); } });
let pillW = 0;
ipcMain.on('win:pillWidth', (_e, w) => { pillW = Math.max(100, Math.min(560, Math.round(Number(w) || 0))); updateHit(true); });
ipcMain.handle('win:startOpen', () => process.env.ISLAND_OPEN || '');
app.on('window-all-closed', () => app.quit());
if (process.env.ISLAND_SETTINGS) app.whenReady().then(() => setTimeout(() => openSettings(process.env.ISLAND_SETTINGS), 500));

ipcMain.handle('snapshot', () => core.snapshot());
ipcMain.handle('hooks:state', () => { const s = JSON.stringify(readSettings()); return { installed: s.includes(`127.0.0.1:${core.PORT}/hook`), file: settingsPath() }; });
ipcMain.handle('hooks:install', async () => {
  const r = await dialog.showMessageBox(win, { type: 'question', buttons: ['Avbryt', 'Lägg till'], defaultId: 0, cancelId: 0, title: 'Lägg till hooks',
    message: 'Lägga till Claude Code-hooks?', detail: `Ändrar ${settingsPath()}. En säkerhetskopia sparas bredvid. Hookarna skickar händelser (verktyg, prompter, status) bara till 127.0.0.1 på din egen dator. Du kan ta bort dem med knappen "Ta bort hooks".` });
  if (r.response !== 1) return { ok: false };
  const p = settingsPath(); fs.mkdirSync(path.dirname(p), { recursive: true });
  if (fs.existsSync(p)) fs.copyFileSync(p, p + '.island-backup-' + Date.now());
  fs.writeFileSync(p, JSON.stringify(core.withHooks(readSettings(), token()), null, 2)); return { ok: true };
});
ipcMain.handle('hooks:remove', () => { const p = settingsPath(); if (fs.existsSync(p)) { fs.copyFileSync(p, p + '.island-backup-' + Date.now()); fs.writeFileSync(p, JSON.stringify(core.withoutHooks(readSettings()), null, 2)); } return { ok: true }; });
ipcMain.on('win:close', () => app.quit());
ipcMain.on('win:min', () => win?.minimize());

// ---- Proton-genvägar: öppnar bara dina installerade Proton-program, aldrig webben ----
const PROTON = { mail: { name: 'Proton Mail' }, pass: { name: 'Proton Pass' }, auth: { name: 'Proton Authenticator' }, vpn: { name: 'Proton VPN' } };
const cfgFile = () => path.join(app.getPath('userData'), 'apps.json');
const cfg = () => { try { return JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch { return {}; } };
const PF = process.env.ProgramFiles || 'C:\\Program Files', PF86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', LA = process.env.LOCALAPPDATA || '';
const SLOT_APPS = {
  mail: { proton: ['Proton Mail'], outlook: ['Outlook', /^(microsoft )?outlook\b/i, [path.join(PF, 'Microsoft Office', 'root', 'Office16', 'OUTLOOK.EXE'), path.join(PF86, 'Microsoft Office', 'root', 'Office16', 'OUTLOOK.EXE')]], thunderbird: ['Thunderbird', /thunderbird/i, [path.join(PF, 'Mozilla Thunderbird', 'thunderbird.exe')]], other: ['Eget program'] },
  pass: { proton: ['Proton Pass'], bitwarden: ['Bitwarden', /^bitwarden/i, [path.join(LA, 'Programs', 'Bitwarden', 'Bitwarden.exe')]], onepassword: ['1Password', /^1password/i, [path.join(LA, '1Password', 'app', '8', '1Password.exe')]], keepassxc: ['KeePassXC', /keepassxc/i, [path.join(PF, 'KeePassXC', 'KeePassXC.exe')]], other: ['Eget program'] },
  auth: { proton: ['Proton Authenticator'], ente: ['Ente Auth', /ente ?auth/i, [path.join(LA, 'Programs', 'ente_auth', 'ente_auth.exe')]], other: ['Eget program'] },
  vpn: { proton: ['Proton VPN'], surfshark: ['Surfshark', /surfshark/i, [path.join(PF, 'Surfshark', 'Surfshark.exe')]], nordvpn: ['NordVPN', /nordvpn/i, [path.join(PF, 'NordVPN', 'NordVPN.exe')]], mullvad: ['Mullvad VPN', /mullvad/i, [path.join(PF, 'Mullvad VPN', 'Mullvad VPN.exe')]], other: ['Eget program'] },
};
const slotChoice = k => k === 'vpn' ? getPrefs().vpnApp : (getPrefs().slotApps?.[k] || 'proton');
function findSlot(k) {
  const ch = slotChoice(k), c = cfg(); if (c[k] && fs.existsSync(c[k])) return c[k];
  if (ch === 'proton') return findProton(k); if (ch === 'other') return '';
  const [, rx, known] = SLOT_APPS[k][ch] || []; const kf = (known || []).find(f => fs.existsSync(f)); if (kf) return kf;
  const l = rx ? findStartLink(rx) : ''; if (l) return l; const sa = rx && startApps.find(a => rx.test(a.Name)); return sa ? 'appid:' + sa.AppID : '';
}
const slotName = k => { const ch = slotChoice(k); if (ch === 'other') { const f = cfg()[k]; return f ? path.basename(f).replace(/\.(exe|lnk)$/i, '') : 'Eget program'; } return SLOT_APPS[k][ch]?.[0] || PROTON[k].name; };
ipcMain.handle('proton:state', () => { const c = cfg(), P = getPrefs(); return Object.fromEntries(Object.keys(PROTON).map(k => { const f = findSlot(k); return [k, { name: slotName(k), choice: slotChoice(k), hide: Boolean(P.slotHide?.[k]), app: Boolean(f), chosen: Boolean(c[k]), path: f || '' }]; })); });
ipcMain.handle('slot:set', (_e, k, ch) => { if (!SLOT_APPS[k]?.[ch]) return false; const c = cfg(); delete c[k]; fs.writeFileSync(cfgFile(), JSON.stringify(c)); setPrefs(k === 'vpn' ? { vpnApp: ch } : { slotApps: { [k]: ch } }); return true; });
// Hittar installerade Proton-appar via deras genvägar i Start-menyn (och vanliga installationsmappar). Öppnar ALDRIG webben.
const PROTON_NAMES = { mail: [/^proton ?mail\b(?!.*bridge)/i], pass: [/^proton ?pass\b/i], auth: [/^proton ?authenticator\b/i], vpn: [/^proton ?vpn\b/i] };
// Windows-appar (t.ex. från Microsoft Store) saknar exe-genväg. Fast, skrivskyddat kommando: listar bara installerade appars namn och ID.
let startApps = [];
function loadStartApps() {
  if (process.platform !== 'win32') return;
  require('node:child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Get-StartApps | Where-Object Name -match "Proton|Outlook|Thunderbird|Bitwarden|1Password|KeePass|Ente|Surfshark|NordVPN|Mullvad" | Select-Object Name, AppID | ConvertTo-Json -Compress'],
    { windowsHide: true, timeout: 15000 }, (err, out) => { if (err) return; try { const j = JSON.parse(String(out || '[]')); startApps = (Array.isArray(j) ? j : [j]).filter(a => a && a.Name && a.AppID); send('prefs', getPrefs()); } catch {} });
}
app.whenReady().then(() => setTimeout(loadStartApps, 1500));
function findProton(key) {
  const roots = [path.join(process.env.APPDATA || '', 'Microsoft\\Windows\\Start Menu\\Programs'), path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft\\Windows\\Start Menu\\Programs')];
  const walk = (dir, depth) => { let out = []; let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
    for (const e of ents) { const p = path.join(dir, e.name); if (e.isDirectory() && depth < 3) out = out.concat(walk(p, depth + 1)); else if (/\.(lnk|url|exe)$/i.test(e.name)) out.push(p); } return out; };
  for (const r of roots) for (const f of walk(r, 0)) { const n = path.basename(f).replace(/\.(lnk|url|exe)$/i, ''); if (PROTON_NAMES[key].some(rx => rx.test(n)) && !/uninstall|avinstall/i.test(n)) return f; }
  const exes = { mail: [path.join(process.env.LOCALAPPDATA || '', 'proton_mail', 'Proton Mail.exe')], pass: [path.join(process.env.LOCALAPPDATA || '', 'Programs', 'ProtonPass', 'ProtonPass.exe')],
    vpn: [path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Proton', 'VPN', 'ProtonVPN.Launcher.exe')] }[key] || [];
  const found = exes.find(p => fs.existsSync(p)); if (found) return found;
  const sa = startApps.find(a => PROTON_NAMES[key].some(rx => rx.test(a.Name)) && !/uninstall|avinstall/i.test(a.Name));
  return sa ? 'appid:' + sa.AppID : '';
}
function openTarget(t) {
  if (LX && /\.desktop$/.test(t)) { LX.openApp(t); return Promise.resolve(''); }
  if (LX && /\.AppImage$/i.test(t)) { require('node:child_process').spawn(t, [], { detached: true, stdio: 'ignore' }).unref(); return Promise.resolve(''); }
  if (t.startsWith('appid:')) { const id = t.slice(6); if (!/^[\w.!\-{}\\ ]+$/.test(id)) return Promise.resolve('bad id');
    return new Promise(r => require('node:child_process').execFile('explorer.exe', ['shell:AppsFolder\\' + id], { windowsHide: true }, () => r(''))); }
  return shell.openPath(t);
}
async function openSlot(key) {
  if (!PROTON[key]) return { ok: false };
  let exe = findSlot(key);
  if (!exe && slotChoice(key) !== 'other') { loadStartApps(); await new Promise(r => setTimeout(r, 2500)); exe = findSlot(key); }
  if (!exe) return { ok: false, error: 'not-found', name: slotName(key) };
  const err = await openTarget(exe); return { ok: !err, error: err || undefined };
}
ipcMain.handle('proton:open', (_e, key) => openSlot(key));
ipcMain.handle('proton:found', () => Object.fromEntries(Object.keys(PROTON).map(k => [k, findSlot(k)])));
ipcMain.handle('proton:pick', async (_e, key) => {
  if (!PROTON[key]) return { ok: false };
  const r = await dialog.showOpenDialog(setWin && !setWin.isDestroyed() ? setWin : win, { title: `Välj ${slotName(key)} (.exe eller genväg)`, properties: ['openFile'], filters: [{ name: 'Program', extensions: ['exe', 'lnk'] }] });
  if (r.canceled || !r.filePaths[0]) return { ok: false };
  const c = cfg(); c[key] = r.filePaths[0]; fs.writeFileSync(cfgFile(), JSON.stringify(c)); return { ok: true };
});
ipcMain.handle('proton:clear', (_e, key) => { const c = cfg(); delete c[key]; fs.writeFileSync(cfgFile(), JSON.stringify(c)); return { ok: true }; });

// ---- CPU / RAM (Node) och GPU (fast skript gpu.ps1.txt, bara läsning) ----
let gpuVal = null, gp = null, gpBusy = false, gpFails = 0;
function pollGpu() {
  if (LX) { if (gpBusy) return; gpBusy = true; LX.gpu().then(v => { gpuVal = v; gpBusy = false; }); return; }
  if (process.platform !== 'win32' || gpFails > 3 || gpBusy) return;
  if (!gp || gp.killed) {
    const script = fs.readFileSync(path.join(__dirname, 'gpu.ps1.txt'), 'utf8');
    gp = require('node:child_process').spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    let buf = ''; gp.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const v = parseInt(buf.slice(0, i)); buf = buf.slice(i + 1); gpBusy = false; gpuVal = Number.isFinite(v) && v >= 0 ? v : null; } });
    gp.on('exit', () => { gp = null; gpBusy = false; gpFails++; });
  }
  gpBusy = true; try { gp.stdin.write('q\n'); } catch { gpBusy = false; }
}
every(() => { const P = getPrefs(); if (P.pill?.gpu || (P.widgets || []).some(w => w.t === 'system') || (P.cards || []).includes('system')) pollGpu(); }, 2500, 6000); app.on('before-quit', () => { try { gp?.kill(); } catch {} });

let prevCpu = os.cpus().map(c => c.times);
ipcMain.handle('sys', () => {
  const now = os.cpus().map(c => c.times); let idle = 0, total = 0;
  now.forEach((t, i) => { const p = prevCpu[i] || t; const d = k => t[k] - p[k]; const tot = d('user') + d('nice') + d('sys') + d('idle') + d('irq'); idle += d('idle'); total += tot; });
  prevCpu = now;
  return { cpu: total ? Math.round(100 * (1 - idle / total)) : 0, ram: Math.round(100 * (1 - os.freemem() / os.totalmem())), gpu: gpuVal };
});

// ---- inställningar ----
// batteriläge (för laptopläget "bara på batteri"): skicka ut nya inställningar när strömmen kopplas i eller ur
app.whenReady().then(() => {
  const { powerMonitor } = require('electron');
  const upd = () => { const was = laptopNow(); try { onBattery = powerMonitor.isOnBatteryPower(); } catch {} if (laptopNow() !== was) for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('prefs', getPrefs()); };
  upd(); powerMonitor.on('on-battery', upd); powerMonitor.on('on-ac', upd); setInterval(upd, 60000);
});
ipcMain.handle('prefs:get', () => ({ ...getPrefs(), user: os.userInfo().username, version: app.getVersion() }));
ipcMain.handle('prefs:set', (_e, part) => setPrefs(part && typeof part === 'object' ? part : {}));
function openSettings(p) {
  if (setWin && !setWin.isDestroyed()) return setWin.focus();
  setWin = new BrowserWindow({ width: 1080, height: 720, minWidth: 860, minHeight: 560, backgroundColor: '#08080a', autoHideMenuBar: true, title: 'Claude Island – inställningar', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
  setWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  setWin.webContents.on('will-navigate', e => e.preventDefault());
  setWin.once('ready-to-show', () => setWin.show());
  setWin.loadFile(path.join(__dirname, 'settings.html'), p ? { query: { p } } : undefined);
}
app.whenReady().then(() => setTimeout(() => { if (!getPrefs().askedSetup) openSettings('setup'); }, 1800)); // första start: välj vad du vill ha
ipcMain.on('win:settings', (_e, p) => openSettings(typeof p === 'string' && /^[a-z]{2,12}$/.test(p) ? p : undefined));

// ---- lokal lagring: anteckningar, kalender, fack (bara på din dator) ----
const dataFile = () => path.join(app.getPath('userData'), 'data.json');
const LIMITS = { notes: 50, events: 200, tray: 30 };
let data = null;
function getData() { if (!data) { try { data = JSON.parse(fs.readFileSync(dataFile(), 'utf8')); } catch { data = {}; } for (const k of Object.keys(LIMITS)) if (!Array.isArray(data[k])) data[k] = []; } return data; }
function saveData() { fs.writeFileSync(dataFile(), JSON.stringify(data)); for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('data', data); }
ipcMain.handle('data:get', () => getData());
ipcMain.handle('data:set', (_e, key, list) => {
  if (!(key in LIMITS) || !Array.isArray(list)) return getData();
  const d = getData();
  if (key === 'notes') d.notes = list.slice(0, LIMITS.notes).map(x => ({ id: String(x.id || Date.now()), text: String(x.text || '').slice(0, 5000), at: Number(x.at) || Date.now() }));
  if (key === 'events') d.events = list.slice(0, LIMITS.events).map(x => ({ id: String(x.id || Date.now()), title: String(x.title || '').slice(0, 120), at: Number(x.at) || Date.now() })).sort((a, b) => a.at - b.at);
  if (key === 'tray') d.tray = list.slice(0, LIMITS.tray).map(String).filter(p => path.isAbsolute(p) && fs.existsSync(p));
  saveData(); return d;
});
// fack: dra ut en fil, öppna, visa i mappen
const dragIcon = nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAGUlEQVR4nGO4Umz1nxLMMGrAqAGjBgwXAwAsPIAfG0XlCwAAAABJRU5ErkJggg==');
ipcMain.on('tray:drag', (e, p) => { if (getData().tray.includes(p) && fs.existsSync(p)) e.sender.startDrag({ file: p, icon: dragIcon }); });
ipcMain.handle('tray:open', (_e, p) => getData().tray.includes(p) ? shell.openPath(p) : 'not in tray');
ipcMain.handle('tray:show', (_e, p) => { if (getData().tray.includes(p)) shell.showItemInFolder(p); });
ipcMain.handle('tray:info', () => getData().tray.map(p => { let size = 0, dir = false; try { const s = fs.statSync(p); size = s.size; dir = s.isDirectory(); } catch {} return { path: p, name: path.basename(p), size, dir }; }));

// ---- urklippshistorik: AV som standard, bara i minnet, försvinner när appen stängs ----
let clips = [], lastClip = '';
setInterval(async () => {
  if (!getPrefs().clips) { if (clips.length) clips = []; return; }
  let t = ''; try { t = await clipboard.readText(); t = typeof t === 'string' ? t : ''; } catch {}
  if (!t || t === lastClip || t.length > 20000) return; lastClip = t;
  clips = [{ text: t, at: Date.now() }, ...clips.filter(c => c.text !== t)].slice(0, 25);
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('clips', clips);
}, 1000);
ipcMain.handle('clips:get', () => clips);
ipcMain.handle('copy:text', (_e, t) => { t = String(t || '').slice(0, 500); if (!t) return false; lastClip = t; clipboard.writeText(t); return true; });
ipcMain.handle('clips:copy', async (_e, i) => { const c = clips[i]; if (c) { lastClip = c.text; await clipboard.writeText(c.text); } return Boolean(c); });
ipcMain.handle('clips:clear', () => { clips = []; return clips; });

const send = (ch, v) => { for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send(ch, v); };

// ---- musik: fast skript (media.ps1.txt), bara läsning + spela/pausa/nästa/föregående ----
const { spawn } = require('node:child_process');
let mp = null, mpBuf = '', mpWait = [], music = null, mpFails = 0;
function mediaProc() {
  if (process.platform !== 'win32' || mpFails > 3) return null;
  if (mp && !mp.killed) return mp;
  const script = fs.readFileSync(path.join(__dirname, 'media.ps1.txt'), 'utf8');
  mp = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
  mp.stdout.setEncoding('utf8');
  mp.stdout.on('data', d => { mpBuf += d; let i; while ((i = mpBuf.indexOf('\n')) >= 0) { const l = mpBuf.slice(0, i).trim(); mpBuf = mpBuf.slice(i + 1); const r = mpWait.shift(); try { r?.(JSON.parse(l)); } catch { r?.(null); } } });
  mp.on('exit', (code) => { logw('skript', 'media.ps1 avslutades med kod ' + code); mp = null; mpFails++; for (const r of mpWait.splice(0)) r(null); });
  return mp;
}
let lxSoon = null;
function media(cmd) {
  if (!['state', 'toggle', 'next', 'prev'].includes(cmd)) return Promise.resolve(null);
  // Linux: MPRIS. Ändringar kommer som signaler och ger en ny koll direkt (ny låt syns utan att vänta).
  if (LX) return LX.media(cmd, { onChange: () => { clearTimeout(lxSoon); lxSoon = setTimeout(() => pollMusic(), 60); },
    fetchArt: async u => { try { const r = await net.fetch(u, { signal: AbortSignal.timeout(8000) }); return r.ok ? Buffer.from(await r.arrayBuffer()) : null; } catch { return null; } } }).catch(() => null);
  const p = mediaProc(); if (!p) return Promise.resolve(null);
  return new Promise(r => { const t = setTimeout(() => r(null), 6000); mpWait.push(v => { clearTimeout(t); r(v); }); p.stdin.write(cmd + '\n'); });
}
let mpBusy = false;
async function pollMusic(cmd = 'state') {
  if (cmd === 'state' && mpBusy) return music; // en fråga i taget (annars köas de upp när ön frågar oftare)
  if (cmd === 'state') mpBusy = true;
  let r; try { r = await media(cmd); } finally { if (cmd === 'state') mpBusy = false; }
  if (!r) return music;
  if (r.none) music = null; else {
    const same = music && music.title === r.title && music.artist === r.artist;
    if (r.art === undefined && same) r.art = music.art;
    if (!r.art && same && music.webArt) r.art = music.art, r.webArt = true;
    if (same && music.genre !== undefined) r.genre = music.genre;
    music = r;
    if (music.art && music.art.length < 1100 && !music.webArt) music.art = ''; // pyttesmå "omslag" är oftast bara en appikon
    if (!music.art && getPrefs().webArt !== false && music.title) webCover(music.title, music.artist).then(a => { if (a && music && music.title === r.title && !music.art) { music.art = a; music.webArt = true; send('music', music); } });
    if (music.genre === undefined && getPrefs().webArt !== false && getPrefs().musicFx !== false && music.title) { music.genre = ''; webGenre(music.title, music.artist).then(g => { if (g && music && music.title === r.title && music.artist === r.artist) { music.genre = g; send('music', music); } }); }
  }
  // skicka bara vidare när något har ändrats (ny låt, paus, omslag, genre eller om tiden hoppat), annars ritas ön om i onödan
  const sig = music ? [music.title, music.artist, music.album, music.app, music.playing, music.art ? music.art.length : 0, music.genre || ''].join('|') : 'none';
  const exp = music && lastSent.m ? lastSent.pos + (music.playing ? (Date.now() - lastSent.t) / 1000 : 0) : 0;
  if (cmd !== 'state' || sig !== lastSent.sig || !music || Math.abs((music.pos || 0) - exp) > 1.5 || Date.now() - lastSent.t > 5000) {
    lastSent = { sig, pos: music?.pos || 0, t: Date.now(), m: !!music }; send('music', music);
  }
  return music;
}
let lastSent = { sig: '', pos: 0, t: 0, m: false };
every(() => pollMusic(), 2500, 4000);
// snabbare när något spelar, så att en ny låt syns nästan direkt (0,4 s; 1 s på svag dator). Varje koll är liten: omslaget skickas bara när det ändras.
every(() => music?.playing && getPrefs().musicFast !== false ? pollMusic() : null, 400, 1000);
// omslag från Apples öppna katalog (itunes.apple.com) när Windows inte ger någon bild. Bara låtnamn + artist skickas.
const coverCache = new Map(); // nyckel -> { b64, at } (misslyckade försök glöms efter 10 min)
// jämför titlar/artister i alla skriftsystem (japanska, koreanska, kinesiska, arabiska, kyrilliska …): bokstäver och siffror behålls,
// bredd-varianter (ＡＢＣ, ｶﾀｶﾅ) görs normala och accenter/tecken-tillägg tas bort på båda sidor
const coverNorm = s => String(s || '').normalize('NFKC').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
// vilket lands katalog hos Apple som har låten om titeln är skriven på ett annat skriftsystem (förvalet är USA:s)
const appleCountries = s => { s = String(s || ''); const c = [];
  if (/[぀-ヿㇰ-ㇿ]/.test(s)) c.push('jp'); if (/[가-힯ᄀ-ᇿ]/.test(s)) c.push('kr');
  if (/[一-鿿]/.test(s) && !c.length) c.push('tw', 'jp'); if (/[฀-๿]/.test(s)) c.push('th'); if (/[Ѐ-ӿ]/.test(s)) c.push('ru');
  if (/[؀-ۿ]/.test(s)) c.push('ae'); if (/[֐-׿]/.test(s)) c.push('il'); if (/[ऀ-ॿ]/.test(s)) c.push('in'); if (/[Ͱ-Ͽ]/.test(s)) c.push('gr');
  return ['', ...c].map(x => x ? '&country=' + x : ''); };
// "Låt (feat. X) - Remastered 2011" -> "Låt", "A, B & C" -> "A"
const coverTitle = t => String(t || '').replace(/\s*[【〔（［][^】〕）］]*[】〕）］]/g, '').replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').replace(/\s+-\s+.*$/, '').replace(/\s+(feat|ft)\.?\s.*$/i, '').trim() || String(t || '').trim();
const coverArtist = a => String(a || '').split(/\s*(?:,|&|;|\/|／|、|，|＆|×|\sx\s|\sfeat\.?\s|\sft\.?\s|\soch\s|\sand\s)\s*/i)[0].trim();
function coverPick(list, title, artist, get) {
  const T = coverNorm(coverTitle(title)), A = coverNorm(coverArtist(artist));
  const score = x => { const [tn, an] = get(x).map(coverNorm); let s = 0;
    if (tn === T) s += 3; else if (tn.startsWith(T.slice(0, 10)) || T.startsWith(tn.slice(0, 10))) s += 2; else if (T.length > 3 && (tn.includes(T) || T.includes(tn))) s += 1;
    if (A && (an === A || an.includes(A) || A.includes(an))) s += 2; return s; };
  const best = list.map(x => [score(x), x]).sort((p, q) => q[0] - p[0])[0];
  return best && best[0] >= (A ? 3 : 2) ? best[1] : null;
}
// Spotify (valfritt): egen Client ID + Secret från developer.spotify.com. Hemligheten sparas krypterad och skickas bara till Spotify.
const spFile = () => path.join(app.getPath('userData'), 'spotify.json');
let spTok = null;
function spCreds() { try { const j = JSON.parse(fs.readFileSync(spFile(), 'utf8')); return { id: j.id, secret: safeStorage.decryptString(Buffer.from(j.sealed, 'base64')) }; } catch { return null; } }
async function spToken(c = spCreds()) {
  if (!c) return null; if (spTok && spTok.id === c.id && spTok.until > Date.now() + 30000) return spTok.token;
  const r = await net.fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(c.id + ':' + c.secret).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials', signal: AbortSignal.timeout(8000) });
  const j = await r.json().catch(() => ({})); if (!r.ok || !j.access_token) throw new Error(j.error_description || j.error || 'Spotify svarade ' + r.status);
  spTok = { id: c.id, token: j.access_token, until: Date.now() + (+j.expires_in || 3600) * 1000 }; return spTok.token;
}
ipcMain.handle('spotify:open', () => shell.openExternal('https://developer.spotify.com/dashboard'));
ipcMain.handle('spotify:has', () => fs.existsSync(spFile()));
ipcMain.handle('spotify:save', async (_e, id, secret) => {
  id = String(id || '').trim(); secret = String(secret || '').trim();
  if (!/^[a-f0-9]{32}$/i.test(id) || !/^[a-f0-9]{32}$/i.test(secret)) return { ok: false, error: 'Client ID och Client Secret är 32 tecken långa (siffror och a–f). Kopiera dem från din app på developer.spotify.com.' };
  try { await spToken({ id, secret }); } catch (e) { return { ok: false, error: 'Spotify godkände inte nycklarna: ' + e.message }; }
  if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: 'Kan inte spara hemligheten säkert på den här datorn.' };
  fs.writeFileSync(spFile(), JSON.stringify({ id, sealed: safeStorage.encryptString(secret).toString('base64') }), { mode: 0o600 });
  coverCache.clear(); if (music && music.webArt) { music.art = ''; music.webArt = false; } return { ok: true };
});
ipcMain.handle('spotify:clear', () => { try { fs.rmSync(spFile(), { force: true }); } catch {} spTok = null; coverCache.clear(); return true; });
async function coverFetch(url) { const r = await net.fetch(url, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r; }
// vilken katalog som frågas först om omslag och genre (Inställningar → Musik → "Låtinfo från"); de andra används bara som reserv
function srcOrder() { const p = getPrefs().musicSrc; const base = ['spotify', 'apple', 'deezer']; return p && p !== 'auto' ? [p, ...base.filter(x => x !== p)] : base; }
async function webCover(title, artist) {
  const key = `${title}|${artist}|${getPrefs().musicSrc || 'auto'}`, c = coverCache.get(key);
  if (c && (c.b64 || Date.now() - c.at < 10 * 60000)) return c.b64 || null;
  coverCache.set(key, { b64: null, at: Date.now() });
  // YouTube i webbläsaren: titeln är ofta "Artist - Låt (Official Video)" och artisten är kanalens namn
  const yt = /^(.+?)\s+[-–—]\s+(.+)$/.exec(String(title || ''));
  if (yt && (!artist || /vevo|topic|official|records|music|tv$/i.test(artist) || coverNorm(yt[1]).includes(coverNorm(artist)) || coverNorm(artist).includes(coverNorm(yt[1])))) { artist = yt[1]; title = yt[2]; }
  const t = coverTitle(title), a = coverArtist(artist);
  const tries = [
    // 0) Spotify, om du har lagt in egna nycklar
    ['spotify', async () => { const tok = spCreds() ? await spToken() : null; if (!tok) return null;
      const q = a ? `track:${t} artist:${a}` : t;
      const r = await net.fetch('https://api.spotify.com/v1/search?type=track&limit=10&q=' + encodeURIComponent(q.slice(0, 200)), { headers: { Authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(8000) });
      if (!r.ok) return null; const j = await r.json();
      const hit = coverPick(j.tracks?.items || [], title, artist, x => [x.name, x.artists?.[0]?.name]); return hit?.album?.images?.[0]?.url; }],
    // 1) Apples öppna katalog
    ['apple', async () => { for (const cc of appleCountries(t + a)) { const j = await (await coverFetch('https://itunes.apple.com/search?media=music&entity=song&limit=10' + cc + '&term=' + encodeURIComponent(`${a} ${t}`.trim().slice(0, 150)))).json();
        const hit = coverPick(j.results || [], title, artist, x => [x.trackName, x.artistName]); if (hit?.artworkUrl100) return hit.artworkUrl100.replace('100x100bb', '600x600bb'); } return null; }],
    // 2) Deezers öppna katalog (har ofta det som saknas hos Apple)
    ['deezer', async () => { const q = a ? `artist:"${a}" track:"${t}"` : t; const j = await (await coverFetch('https://api.deezer.com/search?limit=10&q=' + encodeURIComponent(q.slice(0, 200)))).json();
      const hit = coverPick(j.data || [], title, artist, x => [x.title, x.artist?.name]); return hit?.album?.cover_big || hit?.album?.cover_medium; }],
    // 3) Deezer med fri sökning, om låttiteln skrivs annorlunda där
    ['deezer', async () => { const j = await (await coverFetch('https://api.deezer.com/search?limit=10&q=' + encodeURIComponent(`${a} ${t}`.trim().slice(0, 200)))).json();
      const hit = coverPick(j.data || [], title, artist, x => [x.title, x.artist?.name]); return hit?.album?.cover_big || hit?.album?.cover_medium; }],
  ];
  const ord = srcOrder(); tries.sort((x, y) => ord.indexOf(x[0]) - ord.indexOf(y[0]));
  for (const [, f] of tries) {
    try { const url = await f(); if (!url || !/^https:\/\//.test(url)) continue;
      const img = await coverFetch(url); const buf = Buffer.from(await img.arrayBuffer()); if (buf.length < 800 || buf.length > 3e6) continue;
      const b64 = buf.toString('base64'); if (coverCache.size > 300) coverCache.clear(); coverCache.set(key, { b64, at: Date.now() }); return b64;
    } catch {}
  }
  return null;
}
// låtens genre (för musikvyns stil) från Apples och Deezers öppna kataloger. Bara låtnamn + artist skickas, som för omslagen.
const genreCache = new Map();
// Genrer som oftast betyder att fel version hittats (barn-/karaoke-/träningsversioner av en känd låt).
const GENRE_BAD = /children|kids|barn|karaoke|fitness|workout|lullab|vaggvis|tribute|baby/i;
async function webGenre(title, artist) {
  const key = `${title}|${artist}|${getPrefs().musicSrc || 'auto'}`; if (genreCache.has(key)) return genreCache.get(key);
  const yt = /^(.+?)\s+[-–—]\s+(.+)$/.exec(String(title || ''));
  if (yt && (!artist || /vevo|topic|official|records|music|tv$/i.test(artist) || coverNorm(yt[1]).includes(coverNorm(artist)) || coverNorm(artist).includes(coverNorm(yt[1])))) { artist = yt[1]; title = yt[2]; }
  const t = coverTitle(title), a = coverArtist(artist), A = coverNorm(a), T = coverNorm(t); let g = '';
  // bara träffar där artisten stämmer räknas (annars kan t.ex. en vaggvise-version av låten ge "Children's Music")
  const artistOk = an => { an = coverNorm(an); return A.length > 1 && an.length > 1 && (an === A || an.includes(A) || A.includes(an)); };
  const titleScore = tn => { tn = coverNorm(tn); return tn === T ? 3 : (tn.startsWith(T.slice(0, 10)) || T.startsWith(tn.slice(0, 10))) ? 2 : (T.length > 3 && (tn.includes(T) || T.includes(tn))) ? 1 : 0; };
  const pick = (list, get) => list.map(x => { const [tn, an, gn] = get(x); return { gn, s: artistOk(an) && gn && !GENRE_BAD.test(gn) ? titleScore(tn) : 0 }; }).filter(x => x.s > 0).sort((p, q) => q.s - p.s)[0]?.gn || '';
  const steps = { spotify: [async () => {
  // 1) Spotify (om du lagt in nycklar): artistens genrer är mest detaljerade, t.ex. "pop punk", "emo rap", "hardstyle"
  try { const tok = spCreds() ? await spToken() : null;
    if (tok && A) { const H = { headers: { Authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(8000) };
      const r = await net.fetch('https://api.spotify.com/v1/search?type=track&limit=10&q=' + encodeURIComponent(`track:${t} artist:${a}`.slice(0, 200)), H);
      const items = r.ok ? (await r.json()).tracks?.items || [] : [];
      const hit = items.filter(x => (x.artists || []).some(y => artistOk(y.name))).sort((p, q) => titleScore(q.name) - titleScore(p.name))[0];
      const id = (hit?.artists || []).find(y => artistOk(y.name))?.id;
      if (id && /^[A-Za-z0-9]{10,40}$/.test(id)) { const ar = await net.fetch('https://api.spotify.com/v1/artists/' + id, H); if (ar.ok) g = ((await ar.json()).genres || []).filter(x => !GENRE_BAD.test(x)).slice(0, 4).join(', '); } } } catch {}
  }], apple: [async () => {
  // 2) Apple: själva låten
  if (!g && A) try { for (const cc of appleCountries(t + a)) { const j = await (await coverFetch('https://itunes.apple.com/search?media=music&entity=song&limit=25' + cc + '&term=' + encodeURIComponent(`${a} ${t}`.trim().slice(0, 150)))).json();
    g = pick(j.results || [], x => [x.trackName, x.artistName, x.primaryGenreName]); if (g) break; } } catch {}
  }, async () => {
  // 4) Apple: artistens huvudgenre (om låten inte hittades)
  if (!g && A) try { for (const cc of appleCountries(a)) { const j = await (await coverFetch('https://itunes.apple.com/search?media=music&entity=musicArtist&limit=10' + cc + '&term=' + encodeURIComponent(a.slice(0, 100)))).json();
    const hit = (j.results || []).find(x => coverNorm(x.artistName) === A) || (j.results || []).find(x => artistOk(x.artistName));
    if (hit?.primaryGenreName && !GENRE_BAD.test(hit.primaryGenreName)) { g = hit.primaryGenreName; break; } } } catch {}
  }], deezer: [async () => {
  // 3) Deezer: låtens album
  if (!g && A) try { const j = await (await coverFetch('https://api.deezer.com/search?limit=25&q=' + encodeURIComponent(`${a} ${t}`.trim().slice(0, 200)))).json();
    const hit = (j.data || []).filter(x => artistOk(x.artist?.name) && titleScore(x.title) > 0).sort((p, q) => titleScore(q.title) - titleScore(p.title))[0];
    if (hit?.album?.id) { const al = await (await coverFetch('https://api.deezer.com/album/' + Number(hit.album.id))).json(); g = (al?.genres?.data || []).map(x => x.name).filter(x => !GENRE_BAD.test(x)).join(', '); } } catch {}
  }] };
  for (const k of srcOrder()) for (const f of steps[k]) { if (g) break; await f(); }
  g = String(g).slice(0, 120); if (genreCache.size > 400) genreCache.clear(); if (g) genreCache.set(key, g); return g;
}
if (process.env.ISLAND_FAKE_MUSIC) music = JSON.parse(process.env.ISLAND_FAKE_MUSIC); // bara för test
ipcMain.handle('music:get', () => music);
// efter nästa/föregående: kolla flera gånger strax efter, så att den nya låten dyker upp så fort Windows vet om den
ipcMain.handle('music:cmd', async (_e, c) => { const r = await pollMusic(c); if ((c === 'next' || c === 'prev') && getPrefs().musicFast !== false) for (const ms of [150, 400, 800, 1400]) setTimeout(() => pollMusic(), ms); return r; });
app.on('before-quit', () => { try { mp?.kill(); } catch {} });

// ---- Proton Mail via Proton Mail Bridge: bara antal olästa, bara 127.0.0.1 ----
const bridge = require('./mail-bridge.cjs');
const mailFile = () => path.join(app.getPath('userData'), 'mail.json');
const mailCfg = () => { try { return JSON.parse(fs.readFileSync(mailFile(), 'utf8')); } catch { return null; } };
let mailState = { set: false };
async function pollMail() {
  const c = mailCfg(); if (!c) { mailState = { set: false }; return send('mail', mailState); }
  let pass = ''; try { pass = safeStorage.decryptString(Buffer.from(c.sealed, 'base64')); } catch { mailState = { set: true, ok: false, error: 'locked' }; return send('mail', mailState); }
  const r = await bridge.unread({ port: c.port, user: c.user, pass });
  mailState = { set: true, user: c.user, port: c.port, at: Date.now(), ...r }; send('mail', mailState); return mailState;
}
setInterval(pollMail, 120000); app.whenReady().then(() => setTimeout(pollMail, 3000));
ipcMain.handle('mail:get', () => mailState);
ipcMain.handle('mail:refresh', () => pollMail());
ipcMain.handle('mail:save', async (_e, { user, pass, port } = {}) => {
  user = String(user || '').trim().slice(0, 200); port = Math.round(Number(port) || 1143);
  if (!user || !pass || port < 1 || port > 65535) return { ok: false, error: 'missing' };
  const test = await bridge.unread({ port, user, pass: String(pass) });
  if (!test.ok) return test;
  if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: 'no-safe-storage' };
  fs.writeFileSync(mailFile(), JSON.stringify({ user, port, sealed: safeStorage.encryptString(String(pass)).toString('base64') }), { mode: 0o600 });
  return pollMail();
});
ipcMain.handle('mail:forget', () => { fs.rmSync(mailFile(), { force: true }); return pollMail(); });

ipcMain.handle('displays', () => screen.getAllDisplays().map((d, i) => ({ id: String(d.id), name: `Skärm ${i + 1}${d.id === screen.getPrimaryDisplay().id ? ' (huvud)' : ''} · ${d.size.width}×${d.size.height}` })));

// ---- kortkommandon ----
let keyStatus = {};
function registerKeys() {
  globalShortcut.unregisterAll(); keyStatus = {};
  const k = getPrefs().keys;
  for (const [name, acc] of Object.entries(k)) {
    if (!acc) continue;
    const fn = name === 'explain' ? async () => { if (!win) return; const t = await clipText(); win.show(); win.webContents.send('explain', t.slice(0, 8000)); }
      : name === 'snap' ? () => startSnap() : name === 'open' ? () => { if (!win) return; win.show(); win.webContents.send('goto', 'home'); }
      : name === 'tuck' ? () => { if (!win) return; win.isVisible() ? win.hide() : win.show(); }
      : /^layout[1-4]$/.test(name) ? async () => { const l = layLoad()[Number(name.slice(-1)) - 1]; if (!l) return; const r = await layApply(l.id); send('layout:done', r); }
      : name === 'ocr' ? () => startSnap('ocr')
      : name === 'color' ? () => startSnap('color')
      : name === 'recog' ? () => { if (!win) return; win.showInactive(); win.webContents.send('recog:start'); }
      : name === 'translate' ? translateClip
      : name === 'search' ? () => { if (!win) return; win.show(); win.focus(); win.webContents.focus(); win.webContents.send('qs:open'); }
      : () => { if (!win) return; win.show(); win.webContents.send('goto', name); };
    let ok = false; try { ok = globalShortcut.register(acc, fn); } catch {}
    keyStatus[name] = ok;
  }
  send('keys', keyStatus);
}
ipcMain.handle('keys:status', () => keyStatus);
ipcMain.handle('keys:reset', () => setPrefs({ keys: KEY_DEFAULTS }));

// ================= nätverk och VPN (Nät-fliken) =================
const { execFile } = require('node:child_process');
const VPN_RE = /proton|surfshark|nordlynx|nordvpn|mullvad|windscribe|expressvpn|cyberghost|ipvanish|wireguard|wintun|openvpn|\btun\b|tap-|vpn/i;
function ifaces() {
  const out = []; for (const [name, list] of Object.entries(os.networkInterfaces())) { const v4 = (list || []).find(a => a.family === 'IPv4' && !a.internal); if (v4) out.push({ name, ip: v4.address }); }
  return out;
}
function vpnState() {
  const want = getPrefs().vpnAdapter, list = ifaces(), hit = want ? list.find(x => x.name === want) : list.find(x => VPN_RE.test(x.name));
  return { on: Boolean(hit), name: hit?.name || want || '', ip: hit?.ip || '' };
}
const run = (cmd, args, ms = 4000) => new Promise(res => { try { execFile(cmd, args, { windowsHide: true, timeout: ms, encoding: 'latin1' }, (e, out) => res(e ? '' : String(out || ''))); } catch { res(''); } });
let wifiCache = { t: 0, v: null };
async function wifi() {
  if (process.platform !== 'win32') return null;
  if (Date.now() - wifiCache.t < 10000) return wifiCache.v;
  const o = await run('netsh', ['wlan', 'show', 'interfaces']), ssid = /^\s*SSID\s*:\s*(.+)$/m.exec(o), sig = /(\d{1,3})\s*%/.exec(o);
  wifiCache = { t: Date.now(), v: ssid ? { ssid: ssid[1].trim(), signal: sig ? +sig[1] : null } : null }; return wifiCache.v;
}
let lastBytes = null;
async function throughput() {
  if (process.platform !== 'win32') return null;
  const o = await run('netstat', ['-e']), m = /^\S[^\n\d]*?\s(\d{3,})\s+(\d{3,})\s*$/m.exec(o); if (!m) return null;
  const now = Date.now(), rx = +m[1], tx = +m[2], prev = lastBytes; lastBytes = { t: now, rx, tx };
  if (!prev || now - prev.t > 15000 || rx < prev.rx) return null;
  const dt = (now - prev.t) / 1000; return { down: Math.max(0, (rx - prev.rx) / dt), up: Math.max(0, (tx - prev.tx) / dt) };
}
// VPN-appar ön kan öppna och känna igen
const VPN_APPS = { proton: ['Proton VPN', 'ProtonVPN*', /protonvpn/i], surfshark: ['Surfshark', 'Surfshark*', /surfshark/i], nordvpn: ['NordVPN', 'NordVPN*', /nordvpn/i], mullvad: ['Mullvad VPN', 'mullvad*', /mullvad/i], other: ['VPN-appen', '', null] };
let protonRun = { t: 0, v: false, k: '' };
async function protonVpnRunning() {
  const k = getPrefs().vpnApp, a = VPN_APPS[k]; if (process.platform !== 'win32' || !a?.[1]) return false; if (Date.now() - protonRun.t < 15000 && protonRun.k === k) return protonRun.v;
  const o = await run('tasklist', ['/FO', 'CSV', '/NH', '/FI', 'IMAGENAME eq ' + a[1]]); protonRun = { t: Date.now(), v: a[2].test(o), k }; return protonRun.v;
}
function findStartLink(rx) {
  const roots = [path.join(process.env.APPDATA || '', 'Microsoft\\Windows\\Start Menu\\Programs'), path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft\\Windows\\Start Menu\\Programs'), path.join(os.homedir(), 'Desktop')];
  const walk = (dir, d) => { let out = []; let es = []; try { es = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; } for (const e of es) { const p = path.join(dir, e.name); if (e.isDirectory() && d < 3) out = out.concat(walk(p, d + 1)); else if (/\.(lnk|exe)$/i.test(e.name)) out.push(p); } return out; };
  for (const r of roots) for (const f of walk(r, 0)) { const n = path.basename(f); if (rx.test(n) && !/uninstall|avinstall|support|help/i.test(n)) return f; } return '';
}
ipcMain.handle('vpn:open', () => openSlot('vpn'));
ipcMain.handle('vpn:pick', async () => { const r = await dialog.showOpenDialog(setWin && !setWin.isDestroyed() ? setWin : undefined, { title: 'Välj din VPN-app', properties: ['openFile'], filters: [{ name: 'Program', extensions: ['exe', 'lnk'] }] }); if (r.canceled || !r.filePaths[0]) return false; const c = cfg(); c.vpn = r.filePaths[0]; fs.writeFileSync(cfgFile(), JSON.stringify(c)); setPrefs({ vpnApp: 'other' }); return true; });
function tcpPing(host, port = 443, ms = 3000) {
  return new Promise(res => { const t0 = process.hrtime.bigint(), sock = require('node:net').connect({ host, port }); let done = false;
    const end = v => { if (done) return; done = true; sock.destroy(); res(v); };
    sock.setTimeout(ms, () => end(null)); sock.once('connect', () => end(Math.round(Number(process.hrtime.bigint() - t0) / 1e5) / 10)); sock.once('error', () => end(null)); });
}
let lastPing = null;
ipcMain.handle('net:info', async () => {
  const p = getPrefs(); if (p.netPing) lastPing = await tcpPing(p.pingHost);
  const [w, tp, pr] = await Promise.all([wifi(), throughput(), protonVpnRunning()]);
  return { vpn: vpnState(), protonApp: pr, vpnName: VPN_APPS[getPrefs().vpnApp]?.[0] || 'VPN-appen', wifi: w, rate: tp, ifaces: ifaces(), ping: p.netPing ? lastPing : undefined, host: p.pingHost };
});
ipcMain.handle('net:ip', async () => {
  try { const r = await net.fetch('https://1.1.1.1/cdn-cgi/trace', { cache: 'no-store' }); const t = await r.text(), g = k => (new RegExp('^' + k + '=(.*)$', 'm').exec(t) || [])[1] || '';
    return { ok: true, ip: g('ip'), loc: g('loc'), colo: g('colo') }; } catch (e) { return { ok: false, error: e.message }; }
});
let speedBusy = false;
ipcMain.handle('net:speed', async () => {
  if (speedBusy) return { ok: false, error: 'Testet körs redan.' }; speedBusy = true;
  try {
    const ping = await tcpPing('speed.cloudflare.com');
    let t0 = Date.now(), got = 0; const r = await net.fetch('https://speed.cloudflare.com/__down?bytes=25000000', { cache: 'no-store' }), rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; send('net-speed', { phase: 'down', bytes: got, of: 25000000 }); if (Date.now() - t0 > 15000) { await rd.cancel(); break; } }
    const down = got * 8 / ((Date.now() - t0) / 1000) / 1e6;
    send('net-speed', { phase: 'up' }); const body = Buffer.alloc(8000000, 97); t0 = Date.now();
    await net.fetch('https://speed.cloudflare.com/__up', { method: 'POST', body, cache: 'no-store' }); const up = body.length * 8 / ((Date.now() - t0) / 1000) / 1e6;
    bump('speedtests'); return { ok: true, down: Math.round(down * 10) / 10, up: Math.round(up * 10) / 10, ping };
  } catch (e) { return { ok: false, error: e.message }; } finally { speedBusy = false; }
});
// VPN-vakt: säger till ön när VPN går på eller av (bara lokala nätverkskort, inget på internet)
let vpnLast = null;
setInterval(() => { const v = vpnState(); if (vpnLast !== null && v.on !== vpnLast) send('vpn', v); vpnLast = v.on; }, 5000);
ipcMain.handle('net:vpn', () => vpnState());
// pingen i pillret (om påslagen)
setInterval(async () => { const p = getPrefs(); if (p.netPing && p.pill.ping) { lastPing = await tcpPing(p.pingHost); send('ping', lastPing); } }, 10000);

// ================= musikpuls: systemljudet analyseras lokalt i ön, inget spelas in eller sparas =================
app.whenReady().then(() => {
  session.defaultSession.setDisplayMediaRequestHandler(async (req, cb) => {
    try { if (!win || !req.frame || !/index\.html/.test(req.frame.url) || (getPrefs().pulse !== 'beat' && getPrefs().musicFx === false && Date.now() > recogArmed)) return cb({});
      const s = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } }); cb({ video: s[0], audio: 'loopback' }); } catch { cb({}); }
  });
});



// ---- fiendernas bilder i Tomtejakten: egna bilder ligger i din profilmapp och följer aldrig med uppdateringar ----
const facesDir = () => path.join(app.getPath('userData'), 'faces');
app.whenReady().then(() => { try { // flytta personliga bilder från en äldre installation hit
  if (!fs.existsSync(path.join(__dirname, 'assets', 'faces.json')) && !fs.existsSync(facesDir())) { fs.mkdirSync(facesDir(), { recursive: true }); for (const i of [0, 1, 2]) { const f = path.join(__dirname, 'assets', `face${i}.png`); if (fs.existsSync(f)) fs.copyFileSync(f, path.join(facesDir(), `face${i}.png`)); } }
} catch {} });
ipcMain.handle('faces:get', () => [0, 1, 2].map(i => { const f = path.join(facesDir(), `face${i}.png`); try { return 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'); } catch { return null; } }));
ipcMain.handle('faces:pick', async (_e, i) => {
  i = Math.max(0, Math.min(2, Math.floor(+i || 0)));
  const r = await dialog.showOpenDialog(setWin && !setWin.isDestroyed() ? setWin : undefined, { title: 'Välj en bild', properties: ['openFile'], filters: [{ name: 'Bilder', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'] }] });
  if (r.canceled || !r.filePaths[0]) return false;
  let img = nativeImage.createFromPath(r.filePaths[0]); const s = img.getSize(); if (!s.width) return false;
  const side = Math.min(s.width, s.height); img = img.crop({ x: Math.round((s.width - side) / 2), y: Math.round((s.height - side) / 2), width: side, height: side }).resize({ width: 128, height: 128 });
  fs.mkdirSync(facesDir(), { recursive: true }); fs.writeFileSync(path.join(facesDir(), `face${i}.png`), img.toPNG()); send('faces', true); return true;
});
ipcMain.handle('faces:reset', (_e, i) => { for (const k of i == null ? [0, 1, 2] : [+i]) fs.rmSync(path.join(facesDir(), `face${k}.png`), { force: true }); send('faces', true); return true; });

// ---- hälsokoll efter uppdatering + felsökningsinfo ----
app.whenReady().then(() => {
  const ud = app.getPath('userData'), pend = path.join(ud, 'update-pending.json'), failed = path.join(ud, 'update-failed.json');
  setTimeout(() => { if (win && !win.isDestroyed() && fs.existsSync(pend)) { try { const p = JSON.parse(fs.readFileSync(pend, 'utf8')); logw('uppdatering', `v${p.to} startade som den ska`); } catch {} fs.rmSync(pend, { force: true }); } }, 25000);
  try { const f = JSON.parse(fs.readFileSync(failed, 'utf8')); if (Date.now() - f.t < 600000 && !f.told) { f.told = true; fs.writeFileSync(failed, JSON.stringify(f)); setTimeout(() => send('update-failed', f), 8000); } } catch {}
});
app.on('web-contents-created', (_e, wc) => {
  wc.on('console-message', ev => { const l = ev.level; if (l === 'error' || l === 3) logw('sida', `${ev.message} @${String(ev.sourceId || '').split(/[\\/]/).pop()}:${ev.lineNumber}`); });
  wc.on('render-process-gone', (_ev, d) => { logw('krasch', `fönstret kraschade: ${d.reason} (${d.exitCode})`);
    const pend = path.join(app.getPath('userData'), 'update-pending.json'); if (fs.existsSync(pend)) { try { const p = JSON.parse(fs.readFileSync(pend, 'utf8')); p.tries = 9; fs.writeFileSync(pend, JSON.stringify(p)); } catch {} relaunchApp(); app.exit(0); } });
});
app.whenReady().then(() => logw('start', `Claude Island v${BUILD} startade (Electron ${process.versions.electron}, ${os.platform()} ${os.release()})`));
ipcMain.handle('diag:copy', () => {
  const P = getPrefs(), home = os.homedir(), mask = t => String(t).split(home).join('%USERPROFILE%');
  let lines = []; try { lines = fs.readFileSync(path.join(app.getPath('userData'), 'logg.txt'), 'utf8').trim().split('\n').slice(-80); } catch {}
  const on = Object.entries({ Glimt: P.pet, 'Stör ej': P.quiet, Ljud: P.sound, Påminnelser: P.remind?.on, Musikpuls: P.pulse, Väder: P.weatherOn, Väderanimation: P.weatherFx, 'Auto-uppdatering': P.updAuto, Autostart: P.autostart, 'FiveM kopplad': Boolean(P.fivemAddr), 'VPN-app': P.vpnApp, Appar: JSON.stringify(P.slotApps) }).map(([k, v]) => `${k}: ${v}`).join(', ');
  const txt = [`Claude Island v${BUILD} · Electron ${process.versions.electron} · ${os.platform()} ${os.release()} ${os.arch()} · skärmar: ${screen.getAllDisplays().length}`,
    `Flikar: ${P.tabs.join(', ')}`, on, `Claude Code-hooks: ${JSON.stringify(readSettings()).includes(`127.0.0.1:${core.PORT}/hook`) ? 'kopplade' : 'inte kopplade'}`,
    `Senaste uppdateringskoll: ${gh.at ? new Date(gh.at).toISOString() : 'aldrig'} ${gh.error ? '(' + gh.error + ')' : ''}`, '', '--- logg (senaste 80 raderna) ---', ...lines].map(mask).join('\n');
  clipboard.writeText(txt); return { ok: true, lines: lines.length };
});
ipcMain.handle('diag:open', () => shell.openPath(app.getPath('userData')));
// ================= FiveM-server: status från serverns egna öppna sidor (dynamic.json, players.json, info.json) =================
const fivemPwFile = () => path.join(app.getPath('userData'), 'fivem-rcon.json');
const fxClean = t => String(t || '').replace(/\^\d/g, '').replace(/~[a-zA-Z]~/g, '').trim();
let fivemState = { set: false }, fivemInfo = { t: 0, v: null };
// senast sedda spelare (bara namn och tid, sparas lokalt i 7 dagar) så att fliken kan visa vem som var inne nyss
const fxSeenFile = () => path.join(app.getPath('userData'), 'fivem-seen.json');
let fxSeen = null;
function fxSeenUpdate(names) {
  if (!fxSeen) { try { fxSeen = JSON.parse(fs.readFileSync(fxSeenFile(), 'utf8')); } catch { fxSeen = {}; } }
  const now = Date.now(); for (const n of names) if (n) fxSeen[n.slice(0, 40)] = now;
  const keep = Object.entries(fxSeen).filter(([, t]) => now - t < 7 * 864e5).sort((a, b) => b[1] - a[1]).slice(0, 40); fxSeen = Object.fromEntries(keep);
  if (names.length) try { fs.writeFileSync(fxSeenFile(), JSON.stringify(fxSeen)); } catch {}
  const on = new Set(names); return keep.filter(([n]) => !on.has(n)).slice(0, 12).map(([name, at]) => ({ name, at }));
}
async function fxGet(base, p, ms = 5000) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms), t0 = Date.now();
  try { const r = await net.fetch(base + p, { signal: ac.signal, cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return { j: await r.json(), ms: Date.now() - t0 }; } finally { clearTimeout(t); }
}
async function fivemPoll() {
  const a = getPrefs().fivemAddr; if (!a) { fivemState = { set: false }; return fivemState; }
  const base = 'http://' + (a.includes(':') ? a : a + ':30120'), prevOn = fivemState.online;
  try {
    const d = await fxGet(base, '/dynamic.json'); let players = [];
    try { players = (await fxGet(base, '/players.json')).j.map(p => ({ id: p.id, name: fxClean(p.name), ping: p.ping })).sort((x, y) => x.name.localeCompare(y.name, 'sv')); } catch {}
    if (Date.now() - fivemInfo.t > 300000) { try { fivemInfo = { t: Date.now(), v: (await fxGet(base, '/info.json')).j }; } catch {} }
    const i = fivemInfo.v || {}, recent = fxSeenUpdate(players.map(p => p.name)), cl = +d.j.clients || players.length;
    fivemState = { recent, hidden: cl > 0 && !players.length, set: true, online: true, addr: a, ms: d.ms, clients: +d.j.clients || players.length, max: +d.j.sv_maxclients || +i.vars?.sv_maxClients || 0, name: fxClean(d.j.hostname || i.vars?.sv_projectName || a),
      map: d.j.mapname || '', game: d.j.gametype || '', players, resources: (i.resources || []).length, version: String(i.server || '').split(' ')[0], tx: getPrefs().fivemTx, rcon: fs.existsSync(fivemPwFile()), at: Date.now() };
  } catch (e) { fivemState = { set: true, online: false, addr: a, error: e.name === 'AbortError' ? 'Svarar inte' : e.message, tx: getPrefs().fivemTx, rcon: fs.existsSync(fivemPwFile()), at: Date.now() }; }
  if (prevOn !== undefined && prevOn !== fivemState.online) send('fivem-change', fivemState);
  send('fivem', fivemState); return fivemState;
}
setInterval(() => { if (getPrefs().fivemAddr) fivemPoll(); }, 30000); app.whenReady().then(() => setTimeout(() => { if (getPrefs().fivemAddr) fivemPoll(); }, 5000));
ipcMain.handle('fivem:status', () => fivemPoll());
ipcMain.handle('fivem:connect', () => { const a = getPrefs().fivemAddr; if (a) shell.openExternal('fivem://connect/' + (a.includes(':') ? a : a + ':30120')); });
ipcMain.handle('fivem:tx', () => { const u = getPrefs().fivemTx; if (/^https?:\/\//i.test(u)) shell.openExternal(u); });
ipcMain.handle('fivem:setpw', (_e, pw) => {
  if (!pw) { fs.rmSync(fivemPwFile(), { force: true }); return { ok: true }; }
  if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: 'Kan inte spara lösenord säkert på den här datorn.' };
  fs.writeFileSync(fivemPwFile(), JSON.stringify({ sealed: safeStorage.encryptString(String(pw).slice(0, 200)).toString('base64') }), { mode: 0o600 }); return { ok: true };
});
// RCON (FXServers inbyggda): bara "restart <resurs>" och "ensure <resurs>" skickas härifrån
ipcMain.handle('fivem:restart', async (_e, res) => {
  res = String(res || ''); if (!/^[\w.-]{1,64}$/.test(res)) return { ok: false, error: 'Ogiltigt resursnamn.' };
  const a = getPrefs().fivemAddr; if (!a) return { ok: false, error: 'Ingen server inlagd.' };
  let pw = ''; try { pw = safeStorage.decryptString(Buffer.from(JSON.parse(fs.readFileSync(fivemPwFile(), 'utf8')).sealed, 'base64')); } catch { return { ok: false, error: 'Inget RCON-lösenord sparat.' }; }
  const [host, port] = a.includes(':') ? a.split(':') : [a, '30120'];
  return new Promise(resolve => {
    const sock = require('node:dgram').createSocket('udp4'), msg = Buffer.concat([Buffer.from([255, 255, 255, 255]), Buffer.from(`rcon ${pw} restart ${res}`)]);
    const done = r => { try { sock.close(); } catch {} resolve(r); }, t = setTimeout(() => done({ ok: false, error: 'Servern svarade inte på RCON. Är rcon_password satt i server.cfg?' }), 4000);
    sock.on('message', m => { clearTimeout(t); const txt = fxClean(m.subarray(4).toString('utf8').replace(/^print\s?/, '')); done(/invalid password/i.test(txt) ? { ok: false, error: 'Fel RCON-lösenord.' } : { ok: true, text: txt.slice(0, 300) }); });
    sock.on('error', e => { clearTimeout(t); done({ ok: false, error: e.message }); });
    sock.send(msg, +port, host);
  });
});
// ================= ljudmixer: fast skript (mixer.ps1.txt), volym per app =================
// Körs som fil (-File) och varje fråga har ett nummer, så att ett sent eller extra svar aldrig hamnar hos fel fråga.
let xp = null, xpBuf = '', xpWait = new Map(), xpId = 0, xpFails = 0, xpReady = null, xpErr = ''; const mixIcons = new Map();
function mixProc() {
  if (process.platform !== 'win32') return null; if (xp && !xp.killed) return xp;
  if (xpFails > 4) return null;
  const file = path.join(app.getPath('userData'), 'mixer.ps1');
  try { fs.writeFileSync(file, '\ufeff' + fs.readFileSync(path.join(__dirname, 'mixer.ps1.txt'), 'utf8')); } catch (e) { xpErr = e.message; return null; }
  xpErr = ''; xpBuf = '';
  const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  xp = p;
  xpReady = new Promise(res => { xpWait.set('0', v => res(v)); setTimeout(() => res(null), 20000); });
  p.on('error', e => { xpErr = e.message; logw('mixer', 'kunde inte starta: ' + e.message); });
  p.stderr.on('data', d => { if (xpErr.length < 2000) xpErr += String(d); });
  p.stdout.setEncoding('utf8');
  p.stdout.on('data', d => { xpBuf += d; let i; while ((i = xpBuf.indexOf('\n')) >= 0) { const l = xpBuf.slice(0, i).replace(/^\ufeff/, '').trim(); xpBuf = xpBuf.slice(i + 1); const sp = l.indexOf(' '); if (sp < 0) continue;
    const id = l.slice(0, sp), r = xpWait.get(id); if (!r) continue; xpWait.delete(id); let v = null; try { v = JSON.parse(l.slice(sp + 1)); } catch {} r(v); if (v && !v.error) xpFails = 0; } });
  p.on('exit', code => { if (xp === p) xp = null; xpFails++; if (code) logw('mixer', `mixer.ps1 avslutades (${code}): ` + xpErr.slice(0, 800).replace(/\s+/g, ' ')); for (const r of xpWait.values()) r(null); xpWait.clear(); });
  return p;
}
// ljudnivån för musikvyn: en egen liten process (samma mixer.ps1 i läget "meter") som läser musikappens mätare
let mtp = null, mtWant = '', mtIdle = null, mtFails = 0;
function meterWatch(name) {
  name = String(name || ''); name = /^dev:[\w{}.#\\-]{4,300}$/.test(name) ? name : name.toLowerCase().replace(/[^a-z0-9._ -]/g, '').slice(0, 60); mtWant = name;
  clearTimeout(mtIdle); if (!name) { mtIdle = setTimeout(() => { try { mtp?.kill(); } catch {} mtp = null; }, 15000); if (mtp) try { mtp.stdin.write('\n'); } catch {} return; }
  if (process.platform !== 'win32' || mtFails > 3) return;
  if (!mtp) {
    const file = path.join(app.getPath('userData'), 'mixer.ps1');
    try { fs.writeFileSync(file, '﻿' + fs.readFileSync(path.join(__dirname, 'mixer.ps1.txt'), 'utf8')); } catch { return; }
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file, 'meter'], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    mtp = p; let buf = ''; p.stdout.setEncoding('utf8');
    p.stdout.on('data', d => { buf += d; let i, last = null, spec = null; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l.startsWith('m ')) last = +l.slice(2); else if (l.startsWith('s ')) spec = l.slice(2); }
      if (last != null && isFinite(last)) { mtFails = 0; send('meter', last); }
      if (spec) { const a = spec.split(',').map(x => Math.max(0, Math.min(99, +x || 0))); if (a.length === 32) send('meter-spec', a); } });
    p.on('error', () => {}); p.on('exit', code => { if (mtp === p) mtp = null; if (code) mtFails++; });
  }
  try { mtp.stdin.write(name + '\n'); } catch {}
}
ipcMain.handle('meter:watch', (_e, name) => {
  if (LX) { name = String(name || ''); name = /^dev:[\w.:@+\-]{1,300}$/.test(name) ? name : name.toLowerCase().replace(/[^a-z0-9._ -]/g, '').slice(0, 60);
    LX.meter(name, (pk, spec) => { send('meter', pk); if (spec) send('meter-spec', spec); }); return true; }
  meterWatch(name); return process.platform === 'win32'; });
app.on('before-quit', () => { try { mtp?.kill(); } catch {} });
async function iconOf(file) {
  if (!file) return ''; if (mixIcons.has(file)) return mixIcons.get(file);
  let u = ''; try { u = (await app.getFileIcon(file, { size: 'normal' })).toDataURL(); } catch {} mixIcons.set(file, u); return u;
}
ipcMain.handle('mix', async function (_e, cmd, a, b) {
  if (LX) { // Linux: pactl (PipeWire/PulseAudio). Enhets-id är enhetens namn; allt skickas som egna argument, aldrig via ett skal.
    const ok = x => typeof x === 'string' && /^[\w.:@+\-]{1,300}$/.test(x);
    if (['dset', 'dmute', 'default', 'aset', 'amute'].includes(cmd) && !ok(a)) return LX.mix('list');
    if (cmd === 'route' && b && !ok(b)) return LX.mix('list');
    return LX.mix(cmd === 'retry' ? 'list' : cmd, a, b, arguments[4]);
  }
  const pid = Math.max(0, Math.floor(+a || 0)), v = Math.max(0, Math.min(100, Math.round(+b || 0)));
  if (cmd === 'retry') { xpFails = 0; try { xp?.kill(); } catch {} xp = null; cmd = 'list'; }
  // enhets-id ser ut som {0.0.0.00000000}.{guid}: bara säkra tecken, inga mellanslag
  const dev = typeof a === 'string' && /^[\w{}.#\\-]{4,300}$/.test(a) ? a : '', c = arguments[4];
  const pc = Math.max(0, Math.min(100, Math.round(+c || 0))), pid2 = Math.max(0, Math.floor(+b || 0));
  const line = cmd === 'set' ? `set ${pid} ${v}` : cmd === 'mute' ? `mute ${pid} ${b ? 1 : 0}` : cmd === 'master' ? `master ${Math.max(0, Math.min(100, Math.round(+a || 0)))}` : cmd === 'mmute' ? `mmute ${a ? 1 : 0}`
    : cmd === 'dset' && dev ? `dset ${dev} ${v}` : cmd === 'dmute' && dev ? `dmute ${dev} ${b ? 1 : 0}` : cmd === 'default' && dev ? `default ${dev}`
    : cmd === 'aset' && dev ? `aset ${dev} ${pid2} ${pc}` : cmd === 'amute' && dev ? `amute ${dev} ${pid2} ${c ? 1 : 0}`
    : cmd === 'route' && pid ? `route ${pid} ${typeof b === 'string' && /^[\w{}.#\\-]{4,300}$/.test(b) ? b : '-'}` : 'list';
  const p = mixProc();
  if (!p) return { error: process.platform !== 'win32' ? 'Bara på Windows.' : 'Ljudmixern kunde inte starta' + (xpErr ? ': ' + xpErr.replace(/\s+/g, ' ').slice(0, 300) : '.') };
  const ready = await xpReady; if (!ready || ready.error) return { error: ready?.error || 'Ljudmixern startade inte' + (xpErr ? ': ' + xpErr.replace(/\s+/g, ' ').slice(0, 300) : ' (inget svar från PowerShell).') };
  const id = String(++xpId);
  const r = await new Promise(res => { const t = setTimeout(() => { xpWait.delete(id); res(null); }, 6000); xpWait.set(id, v => { clearTimeout(t); res(v); }); try { p.stdin.write(id + ' ' + line + '\n'); } catch { clearTimeout(t); xpWait.delete(id); res(null); } });
  if (r?.apps) for (const x of r.apps) x.icon = await iconOf(x.path);
  return r || { error: 'Inget svar från ljudmixern' + (xpErr ? ': ' + xpErr.replace(/\s+/g, ' ').slice(0, 300) : '.') };
});

// ================= tidslinje och filer till chatten =================
app.whenReady().then(() => core.timelineStore(path.join(app.getPath('userData'), 'timeline.json')));
ipcMain.handle('timeline', () => core.timeline());
let pendingFile = null;
const TEXT_EXT = /\.(txt|log|md|json|jsonc|lua|js|cjs|mjs|ts|tsx|jsx|cs|java|py|sql|xml|yml|yaml|toml|ini|cfg|conf|csv|tsv|html|css|scss|sh|ps1|bat|cmd|c|h|cpp|hpp|go|rs|rb|php|kt|gradle|properties|env\.example|gitignore|dockerfile)$/i;
const IMG_EXT = /\.(png|jpe?g|gif|webp|bmp)$/i;
ipcMain.handle('chat:file', async (_e, file) => {
  try {
    file = String(file || ''); const st = fs.statSync(file); if (!st.isFile()) return { ok: false, error: 'Det är ingen fil.' };
    const name = path.basename(file);
    if (IMG_EXT.test(name)) { if (st.size > 20e6) return { ok: false, error: 'Bilden är för stor.' }; let img = nativeImage.createFromPath(file); const s = img.getSize(); if (!s.width) return { ok: false, error: 'Kunde inte läsa bilden.' };
      if (Math.max(s.width, s.height) > 1600) img = img.resize(s.width >= s.height ? { width: 1600 } : { height: 1600 });
      pendingImage = img.toPNG().toString('base64'); pendingFile = null; send('chat', { type: 'attach', data: pendingImage }); return { ok: true, kind: 'image', name }; }
    const max = 150000, fd = fs.openSync(file, 'r'), len = Math.min(st.size, max), buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, Math.max(0, st.size - len)); fs.closeSync(fd); // stora filer: sista delen (där loggarnas fel brukar vara)
    const sample = buf.subarray(0, 4000); if (!TEXT_EXT.test(name) && sample.includes(0)) return { ok: false, error: 'Det verkar vara en binär fil. Dra in text, kod, loggar eller bilder.' };
    let text = buf.toString('utf8'); if (text.includes('�')) text = buf.toString('latin1');
    pendingFile = { name, text, cut: st.size > max, size: st.size, log: /\.log$|log/i.test(name) };
    return { ok: true, kind: 'text', name, cut: pendingFile.cut, size: st.size, log: pendingFile.log };
  } catch (e) { return { ok: false, error: e.code === 'ENOENT' ? 'Hittar inte filen.' : e.message }; }
});
ipcMain.handle('chat:fileclear', () => { pendingFile = null; return true; });
ipcMain.handle('remind:test', (_e, id) => { if (win && !win.isDestroyed()) win.webContents.send('remind-test', String(id || '')); });
ipcMain.handle('lite:info', () => ({ weak: WEAK, on: lite(), cores: os.cpus().length, ram: Math.round(os.totalmem() / 1e9) }));
ipcMain.handle('sys:idle', () => powerMonitor.getSystemIdleTime());
ipcMain.handle('notify', (_e, title, body) => { try { if (Notification.isSupported()) new Notification({ title: String(title).slice(0, 80), body: String(body).slice(0, 200), icon: path.join(__dirname, 'icon.png'), silent: true }).show(); } catch {} });

// ---- uppdatera: hittar den senaste ClaudeIsland-vNN.zip i Hämtade filer och kör dess installationsskript ----
const BUILD = Number(String(require('./package.json').version).split('.')[1]) || 0;
// ---- uppdateringar från GitHub (Lillkillen46/on): bara filer signerade med utvecklarens nyckel installeras ----
const UPD_REPO = 'Lillkillen46/on';
// Betrodda signeringsnycklar (bara publika delar). En fil installeras om den är signerad med någon av dem.
const UPD_KEYS = ['MCowBQYDK2VwAyEAaOKuWQDiR4kmjlgYdTW45nxzS5msnMuuZvqGqTI4t2g='].map(k => crypto.createPublicKey(`-----BEGIN PUBLIC KEY-----\n${k}\n-----END PUBLIC KEY-----\n`));
const sigOk = (buf, sig) => UPD_KEYS.some(k => { try { return crypto.verify(null, buf, k, sig); } catch { return false; } });
const updDir = () => path.join(app.getPath('userData'), 'updates');
let gh = { checking: false, error: '', at: 0, latest: 0 };
function ghLocal() { // redan nerladdad och kontrollerad version
  try { let best = null; for (const f of fs.readdirSync(updDir())) { const m = /^ClaudeIsland-v(\d+)\.zip$/.exec(f); if (m && fs.existsSync(path.join(updDir(), f + '.ok')) && (!best || +m[1] > best.v)) best = { v: +m[1], name: f, dir: updDir() }; } return best; } catch { return null; }
}
async function ghFetch(url, ms = 20000) { const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); try { const r = await net.fetch(url, { signal: ac.signal, cache: 'no-store', headers: { 'User-Agent': 'ClaudeIsland', Accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return r; } finally { clearTimeout(t); } }
async function checkGithub() {
  if (gh.checking) return; gh.checking = true; gh.error = '';
  try {
    const RAW = `https://raw.githubusercontent.com/${UPD_REPO}/main/updates/`;
    let rel; // fråga GitHubs API direkt (ingen 5-minuterscache), raw-filen bara som reserv
    try { const j = await (await ghFetch(`https://api.github.com/repos/${UPD_REPO}/contents/updates/latest.json?ref=main`)).json(); rel = JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')); }
    catch { rel = await (await ghFetch(RAW + 'latest.json?t=' + Date.now())).json(); }
    const v = Math.floor(+rel.version || 0); gh.latest = v; gh.at = Date.now();
    if (v > BUILD && !(ghLocal()?.v >= v) && v !== updFailedV()) {
      const name = `ClaudeIsland-v${v}.zip`;
      const zip = Buffer.from(await (await ghFetch(RAW + name, 120000)).arrayBuffer()), sig = Buffer.from((await (await ghFetch(RAW + name + '.sig')).text()).trim(), 'base64');
      if (zip.length > 40e6) throw new Error('Filen är för stor');
      if (!sigOk(zip, sig)) { logw('uppdatering', `v${v}: fel signatur, installeras inte`); throw new Error('Signaturen stämmer inte. Filen installeras inte.'); }
      fs.mkdirSync(updDir(), { recursive: true }); fs.writeFileSync(path.join(updDir(), name), zip); fs.writeFileSync(path.join(updDir(), name + '.ok'), 'ok');
      for (const f of fs.readdirSync(updDir())) { const m = /^ClaudeIsland-v(\d+)\.zip/.exec(f); if (m && +m[1] < v) fs.rmSync(path.join(updDir(), f), { force: true }); }
    }
  } catch (e) { logw('uppdatering', e.message); gh.error = e.name === 'AbortError' ? 'GitHub svarade inte' : /HTTP 404/.test(e.message) ? 'Inga versioner på GitHub än' : e.message; gh.at = Date.now(); }
  finally { gh.checking = false; }
  const u = findUpdate(); if (u.newer) send('update-ready', u); return u;
}
app.whenReady().then(() => { setTimeout(() => { if (getPrefs().updAuto) checkGithub(); }, 40000); setInterval(() => { if (getPrefs().updAuto) checkGithub(); }, 6 * 3600000); });
const updFailedV = () => { try { return JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'update-failed.json'), 'utf8')).v || 0; } catch { return 0; } };
function findUpdate() {
  const dirs = [...new Set([app.getPath('downloads'), path.join(os.homedir(), 'Downloads')])]; let best = null;
  for (const dir of dirs) try { for (const f of fs.readdirSync(dir)) { const m = /^ClaudeIsland-v(\d+)(?: \(\d+\))?\.zip$/i.exec(f); if (!m) continue; const v = +m[1], st = fs.statSync(path.join(dir, f));
    if (!best || v > best.v || (v === best.v && st.mtimeMs > best.t)) best = { v, name: f, t: st.mtimeMs, dir, src: 'downloads' }; } } catch {}
  const g = ghLocal(); if (g && (!best || g.v >= best.v)) best = { ...g, src: 'github' };
  if (best && best.v === updFailedV()) best = null; // den versionen gick inte att starta, vänta på nästa
  return { current: BUILD, latest: best ? best.v : 0, name: best?.name || '', newer: Boolean(best && best.v > BUILD), folder: best?.dir || dirs[0], src: best?.src || '', auto: getPrefs().updAuto, gh: { latest: gh.latest, error: gh.error, at: gh.at, checking: gh.checking } };
}
ipcMain.handle('update:check', async (_e, force) => { if (force) await checkGithub(); return findUpdate(); });
// Uppdatering utan PowerShell: packar upp zip-filen med Windows inbyggda tar.exe, byter ut appens filer
// (resources\app) och startar om. Den gamla versionen sparas som app.bak och läggs tillbaka om något går fel.
const runP = (cmd, args, opts = {}) => new Promise((res, rej) => execFile(cmd, args, { windowsHide: true, timeout: 120000, ...opts }, (e, o, er) => e ? rej(new Error((er || e.message || '').toString().trim().slice(0, 300))) : res(o)));
async function unzipTo(file, dest) {
  fs.rmSync(dest, { recursive: true, force: true }); fs.mkdirSync(dest, { recursive: true });
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'bsdtar';
  try { await runP(tar, ['-xf', file, '-C', dest], { cwd: dest }); return; } catch (e) { if (process.platform === 'win32') throw new Error('Kunde inte packa upp: ' + e.message); }
  await runP('unzip', ['-q', '-o', file, '-d', dest], { cwd: dest });
}
function findPkg(dir, depth = 0) {
  if (fs.existsSync(path.join(dir, 'app', 'main.js')) && fs.existsSync(path.join(dir, 'app', 'package.json'))) return dir;
  if (depth > 3) return null; for (const d of fs.readdirSync(dir, { withFileTypes: true })) if (d.isDirectory()) { const f = findPkg(path.join(dir, d.name), depth + 1); if (f) return f; }
  return null;
}
let updBusy = false;
ipcMain.handle('update:run', async () => {
  if (updBusy) return { ok: false, error: 'Uppdateringen pågår redan.' };
  const u = findUpdate(); if (!u.newer) return { ok: false, error: 'Ingen nyare version hittades i Hämtade filer.' };
  const file = path.join(u.folder, u.name), r = await dialog.showMessageBox(setWin && !setWin.isDestroyed() ? setWin : undefined, { type: 'question', buttons: ['Uppdatera', 'Avbryt'], defaultId: 0, cancelId: 1, title: 'Claude Island',
    message: `Uppdatera till v${u.latest}?`, detail: `${u.src === 'github' ? 'Från GitHub (signaturen är kontrollerad)' : 'Från: ' + file}\n\nÖn startar om med den nya versionen. Dina inställningar, anteckningar och ${getPrefs().petName || 'Glimt'} finns kvar.` });
  if (r.response !== 0) return { ok: false, cancelled: true };
  updBusy = true; const appDir = global.CI_APPDIR || app.getAppPath(), bak = appDir + '.bak', tmp = path.join(os.tmpdir(), 'ClaudeIsland-update-v' + u.latest);
  try {
    if (!/[\\/]resources[\\/]app$/.test(appDir)) throw new Error('Ön körs inte från en installerad mapp: ' + appDir);
    await unzipTo(file, tmp);
    const pkg = findPkg(tmp); if (!pkg) throw new Error('Zip-filen innehåller ingen Claude Island-app.');
    const np = JSON.parse(fs.readFileSync(path.join(pkg, 'app', 'package.json'), 'utf8'));
    if (np.name !== 'claude-island') throw new Error('Zip-filen är inte Claude Island.');
    // kräver den nya versionen en annan Electron? Då behövs hela installationen.
    const inst = path.join(pkg, 'Installera-ClaudeIsland.ps1'), want = fs.existsSync(inst) ? (/\$ver\s*=\s*'([\d.]+)'/.exec(fs.readFileSync(inst, 'utf8')) || [])[1] : null;
    if (want && want !== process.versions.electron) {
      if (LX) { // Linux: ny Electron betyder en ny AppImage att ladda ner
        shell.openExternal('https://github.com/Lillkillen46/on/releases/tag/linux'); updBusy = false;
        return { ok: false, error: `Den nya versionen behöver Electron ${want}. Ladda ner den nya AppImagen (sidan öppnades) och starta den, så följer dina inställningar med.` }; }
      const { spawn } = require('node:child_process');
      spawn('cmd.exe', ['/c', 'start', '"Claude Island"', 'powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-NoExit', '-File', inst], { cwd: os.tmpdir(), detached: true, stdio: 'ignore', windowsHide: true }).unref();
      setTimeout(() => app.quit(), 1500); return { ok: true, full: true };
    }
    fs.rmSync(bak, { recursive: true, force: true });
    fs.cpSync(appDir, bak, { recursive: true });
    try {
      for (const f of fs.readdirSync(appDir)) fs.rmSync(path.join(appDir, f), { recursive: true, force: true });
      fs.cpSync(path.join(pkg, 'app'), appDir, { recursive: true, filter: src => !/[\\/]test[^\\/]*\.cjs$/.test(src) });
      if (!fs.existsSync(path.join(appDir, 'main.js'))) throw new Error('Filerna kopierades inte.');
    } catch (e) { // lägg tillbaka den gamla versionen
      try { for (const f of fs.readdirSync(appDir)) fs.rmSync(path.join(appDir, f), { recursive: true, force: true }); fs.cpSync(bak, appDir, { recursive: true }); } catch {}
      throw new Error('Kunde inte byta filer (' + e.message + '). Den gamla versionen är kvar.');
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    try { fs.writeFileSync(path.join(app.getPath('userData'), 'updated.json'), JSON.stringify({ from: BUILD, to: u.latest, t: Date.now() })); } catch {}
    try { fs.writeFileSync(path.join(app.getPath('userData'), 'update-pending.json'), JSON.stringify({ from: BUILD, to: u.latest, t: Date.now(), tries: 0 })); } catch {}
    logw('uppdatering', `installerar v${u.latest} (från v${BUILD})`);
    setTimeout(() => { relaunchApp(); app.exit(0); }, 600); return { ok: true };
  } catch (e) { updBusy = false; logw('uppdatering', 'misslyckades: ' + e.message); return { ok: false, error: e.message }; }
});
ipcMain.handle('app:restart', () => { relaunchApp(); app.exit(0); });
ipcMain.handle('app:reset', () => { const keep = { name: getPrefs().name }; prefs = null; fs.rmSync(prefsFile(), { force: true }); return setPrefs({ ...keep, keys: KEY_DEFAULTS, autostart: false }); });

// ---- väder (av som standard; bara stadens namn skickas till open-meteo.com) ----
let weather = null;
async function pollWeather() {
  const P = getPrefs(); if (!P.weatherOn || !P.city) { weather = null; return send('weather', weather); }
  try {
    const g = await (await net.fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=sv&name=${encodeURIComponent(P.city)}`)).json();
    const loc = g.results?.[0]; if (!loc) { weather = { error: 'city' }; return send('weather', weather); }
    const f = await (await net.fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`)).json();
    weather = { city: loc.name, temp: Math.round(f.current.temperature_2m), code: f.current.weather_code, day: f.current.is_day === 1, max: Math.round(f.daily.temperature_2m_max[0]), min: Math.round(f.daily.temperature_2m_min[0]), at: Date.now() };
  } catch { weather = { error: 'net' }; }
  send('weather', weather);
}
setInterval(pollWeather, 30 * 60000); app.whenReady().then(() => setTimeout(pollWeather, 2000));
ipcMain.handle('weather:get', () => weather);

// ---- Kalendrar via delningslänk (.ics), bara läsning: Proton och/eller Google ----
let icsEvents = [], icsErr = {};
const icsDate = v => { const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/.exec(v || ''); if (!m) return 0; const a = [+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)]; return m[7] ? Date.UTC(...a) : new Date(...a).getTime(); };
function parseIcs(text) {
  const lines = String(text).replace(/\r?\n[ \t]/g, '').split(/\r?\n/), out = []; let ev = null;
  for (const l of lines) {
    if (l === 'BEGIN:VEVENT') ev = { ex: [] }; else if (l === 'END:VEVENT') { if (ev?.at) out.push(ev); ev = null; }
    else if (ev) { const i = l.indexOf(':'); if (i < 0) continue; const key = l.slice(0, i).split(';')[0], val = l.slice(i + 1);
      if (key === 'SUMMARY') ev.title = val.replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ').slice(0, 120);
      if (key === 'DTSTART') { ev.at = icsDate(val); ev.allDay = !val.includes('T'); }
      if (key === 'UID') ev.uid = val.slice(0, 120);
      if (key === 'RRULE') ev.rrule = val;
      if (key === 'EXDATE') for (const v of val.split(',')) ev.ex.push(icsDate(v));
      if (key === 'RECURRENCE-ID') ev.rid = icsDate(val);
      if (key === 'STATUS' && val === 'CANCELLED') ev.cancel = true; }
  }
  return out;
}
// återkommande händelser (Google använder det mycket): veckovis möten, födelsedagar osv.
const WD = { MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6, SU: 0 };
function expand(ev, from, to) {
  if (!ev.rrule) return [ev.at];
  const r = Object.fromEntries(ev.rrule.split(';').map(p => p.split('='))), freq = r.FREQ, iv = Math.max(1, +r.INTERVAL || 1);
  const until = r.UNTIL ? icsDate(r.UNTIL) : Infinity, count = +r.COUNT || Infinity, days = r.BYDAY ? r.BYDAY.split(',').map(d => WD[d.slice(-2)]).filter(d => d != null) : null;
  const start = new Date(ev.at), out = []; let n = 0;
  for (let k = 0; k < 3000; k++) {
    const base = new Date(start);
    if (freq === 'DAILY') base.setDate(start.getDate() + k * iv);
    else if (freq === 'WEEKLY') base.setDate(start.getDate() + k * 7 * iv);
    else if (freq === 'MONTHLY') { base.setDate(1); base.setMonth(start.getMonth() + k * iv); if (new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate() < start.getDate()) continue; base.setDate(start.getDate()); }
    else if (freq === 'YEARLY') { base.setFullYear(start.getFullYear() + k * iv); if (base.getMonth() !== start.getMonth()) continue; }
    else return [ev.at];
    let cands = [base];
    if (freq === 'WEEKLY' && days?.length) { const mon = new Date(base); mon.setDate(base.getDate() - ((base.getDay() + 6) % 7)); cands = days.map(d => { const x = new Date(mon); x.setDate(mon.getDate() + ((d + 6) % 7)); return x; }).sort((a, b) => a - b).filter(x => x >= start); }
    for (const c of cands) { const t = c.getTime(); if (t > until || n >= count) return out; n++; if (t >= from && t <= to) out.push(t); }
    if (base.getTime() > to) break;
  }
  return out;
}
const CALS = () => { const P = getPrefs(); return [['proton', P.ics], ['google', P.icsG]].filter(([, u]) => u); };
async function pollIcs() {
  const now = Date.now(), from = now - 86400e3, to = now + 60 * 86400e3, all = []; icsErr = {};
  for (const [src, url] of CALS()) {
    try { const r = await net.fetch(url); if (!r.ok) throw new Error(r.status === 404 ? 'länken finns inte (404)' : r.status); const txt = await r.text();
      const evs = parseIcs(txt.slice(0, 8e6)), moved = new Map();
      for (const e of evs) if (e.rid && e.uid) moved.set(e.uid + '|' + e.rid, e);
      for (const e of evs) {
        if (e.rid) { if (!e.cancel && e.at >= from && e.at <= to) all.push({ id: 'ics-' + src + '-' + e.uid + '-' + e.at, title: e.title, at: e.at, allDay: e.allDay, ext: true, src }); continue; }
        if (e.cancel) continue;
        for (const t of expand(e, from, to)) { if (e.ex.includes(t) || moved.has(e.uid + '|' + t)) continue; all.push({ id: 'ics-' + src + '-' + (e.uid || e.title) + '-' + t, title: e.title, at: t, allDay: e.allDay, ext: true, src }); }
      }
    } catch (e) { icsErr[src] = String(e.message || e); }
  }
  icsEvents = all.sort((a, b) => a.at - b.at).slice(0, 300);
  send('ics', { events: icsEvents, errors: icsErr, error: Object.values(icsErr).join(' · '), at: Date.now() });
}
setInterval(pollIcs, 15 * 60000); app.whenReady().then(() => setTimeout(pollIcs, 2500));
// ---- telefon (Android-appen skickar notiser hit, krypterat; se phone.cjs) ----
let phoneMod = null;
app.whenReady().then(() => {
  phoneMod = require('./phone.cjs').create({ dir: app.getPath('userData'), safeStorage, log: logw,
    onNotify: n => send('phone:n', n), onEvent: e => { if (e.type === 'lock') { logw('telefon', 'låser datorn på begäran från ' + e.phone); return lockPc(); } if (e.type === 'text') { try { clipboard.writeText(e.text); } catch {} } send('phone:ev', e); }, saveDir: () => path.join(app.getPath('downloads'), 'Claude Island'), onChange: () => send('phone', phoneMod.state()) });
  if (getPrefs().phone) { phoneMod.setEnabled(true); if (getPrefs().phoneRelay) phoneMod.setRelay(true); }
});
// Bluetooth: en liten brygga (bt.ps1.txt) tar emot telefonens krypterade meddelanden via Bluetooth och lämnar dem till samma lokala server
let btp = null, btTries = 0, btLog = [], quitting = false;
function btBridge() {
  const P = getPrefs(), want = process.platform === 'win32' && P.phone && P.phoneBt !== false;
  if (!want) { if (btp) { try { btp.kill(); } catch {} btp = null; } phoneMod?.setBt({ on: false, ok: false }); return; }
  if (btp || btTries > 5) return;
  btTries++; phoneMod?.setBt({ on: true, ok: false, error: '' });
  // skriptet körs som fil (en kommandorad i Windows får vara högst 32 767 tecken, och skriptet är längre än så)
  const file = path.join(app.getPath('userData'), 'bt-brygga.ps1');
  try { fs.writeFileSync(file, '\ufeff' + fs.readFileSync(path.join(__dirname, 'bt.ps1.txt'), 'utf8')); } catch (e) { phoneMod?.setBt({ ok: false, error: 'kunde inte skriva skriptet: ' + e.message }); return; }
  btp = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  btp.on('error', e => { logw('bluetooth', 'kunde inte starta: ' + e.message); btp = null; phoneMod?.setBt({ ok: false, error: 'kunde inte starta: ' + e.message }); });
  let err = '';
  btp.stdout.on('data', d => { for (const line of String(d).split(/\r?\n/)) { const lm = /^LOG (.*)/.exec(line); if (lm) { btLog.push(new Date().toLocaleTimeString('sv-SE') + ' ' + lm[1].slice(0, 120)); btLog = btLog.slice(-12); phoneMod?.setBt({ log: btLog }); logw('bluetooth', lm[1]); } } const r = /READY (\d+)/.exec(String(d)); if (r) { btTries = 0; btLog.push(new Date().toLocaleTimeString('sv-SE') + ' igång (kanal ' + r[1] + ')'); btLog = btLog.slice(-12); phoneMod?.setBt({ ok: true, error: '', ch: Number(r[1]), log: btLog }); logw('bluetooth', 'igång, kanal ' + r[1]); } });
  btp.stderr.on('data', d => { if (err.length < 2000) err += d; });
  btp.on('exit', code => { const e = (err.match(/FEL: (.*)/) || [])[1] || (code ? 'avslutades (' + code + ')' : 'avslutades'); if (!quitting) { const extra = err.replace(/#< CLIXML[\s\S]*?<\/Objs>/g, '').trim(); btLog.push(new Date().toLocaleTimeString('sv-SE') + ' bryggan stoppades: ' + e.trim().slice(0, 200) + (extra && !/FEL:/.test(extra) ? ' | ' + extra.split(/\r?\n/).slice(-2).join(' ').slice(0, 200) : '')); } btLog = btLog.slice(-12); logw('bluetooth', 'stoppad: ' + e); btp = null; phoneMod?.setBt({ ok: false, error: e.trim().slice(0, 200) });
    if (code !== 2 && getPrefs().phone && getPrefs().phoneBt !== false) setTimeout(btBridge, 15000); });
}
app.whenReady().then(() => setTimeout(btBridge, 3000));
app.on('before-quit', () => { quitting = true; try { btp?.kill(); } catch {} });
// ---- Glimt-vänner (friends.cjs) ----
let friendsMod = null;
app.whenReady().then(() => {
  friendsMod = require('./friends.cjs').create({ dir: app.getPath('userData'), log: logw, onEvent: e => send('friends:ev', e), onChange: () => send('friends', friendsMod.state()) });
  if (getPrefs().friendsOn) friendsMod.setOn(true);
});
ipcMain.handle('friends:state', () => friendsMod?.state() || null);
ipcMain.handle('friends:add', (_e, code, nick) => { try { return { ok: friendsMod.add(String(code || ''), String(nick || '')) }; } catch (e) { return { ok: false, error: e.message }; } });
ipcMain.handle('friends:remove', (_e, id) => friendsMod.remove(String(id)));
ipcMain.handle('friends:rename', (_e, id, nick) => friendsMod.rename(String(id), String(nick || '')));
ipcMain.handle('friends:send', (_e, id, kind) => friendsMod.send(String(id), String(kind)));
ipcMain.handle('friends:refresh', () => friendsMod.refresh());
ipcMain.on('friends:mine', (_e, pet) => friendsMod?.setMine(pet));
// lås datorn (samma som Windows+L)
function lockPc() { if (LX) return LX.lock(); if (process.platform === 'win32') require('node:child_process').execFile('rundll32.exe', ['user32.dll,LockWorkStation'], { windowsHide: true }, () => {}); }
ipcMain.on('pc:lock', () => lockPc());
// ---- snabbsök (search.cjs) ----
let searchMod = null;
app.whenReady().then(() => { searchMod = require('./search.cjs').create({ app, log: logw }); setTimeout(() => searchMod.build(), 20000); });
ipcMain.handle('qs:query', (_e, q) => searchMod?.query(String(q || '').slice(0, 100)) || []);
ipcMain.handle('qs:open', (_e, p, reveal) => { p = String(p || ''); if (!searchMod?.allowed(p)) return false; if (reveal) shell.showItemInFolder(p); else shell.openPath(p); return true; });
ipcMain.handle('qs:web', (_e, q) => shell.openExternal('https://duckduckgo.com/?q=' + encodeURIComponent(String(q || '').slice(0, 300))));
ipcMain.handle('qs:copy', (_e, t) => clipboard.writeText(String(t || '').slice(0, 1000)));
ipcMain.handle('qs:copybig', (_e, t) => clipboard.writeText(String(t || '').slice(0, 500000)));
ipcMain.handle('qs:clip', async () => (await clipText()).slice(0, 500000));
ipcMain.on('qs:blur', () => { /* ön hanterar själv när sökrutan stängs */ });
// ---- batteri på Bluetooth-enheter (btbat.ps1.txt), var 5:e minut ----
let btBat = [];
function pollBtBat() {
  if (process.platform !== 'win32' || getPrefs().devBat === false) return;
  const file = path.join(app.getPath('userData'), 'btbat.ps1');
  try { fs.writeFileSync(file, '\ufeff' + fs.readFileSync(path.join(__dirname, 'btbat.ps1.txt'), 'utf8')); } catch { return; }
  require('node:child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file], { windowsHide: true, timeout: 60000 }, (err, out) => {
    if (err) return;
    try {
      const list = JSON.parse(String(out).trim() || '[]'), byName = new Map();
      for (const d of (Array.isArray(list) ? list : [list])) { const n = String(d.n || '').replace(/\s*(Hands-Free|Stereo|AG Audio|Avrcp Transport).*$/i, '').trim().slice(0, 40); if (!n) continue; const prev = byName.get(n); if (!prev || d.b > prev.b) byName.set(n, { name: n, level: d.b, cls: String(d.c || '') }); }
      btBat = [...byName.values()].sort((a, b) => a.level - b.level); send('devbat', btBat);
    } catch {}
  });
}
app.whenReady().then(() => { setTimeout(pollBtBat, 15000); setInterval(pollBtBat, 5 * 60000); });
ipcMain.handle('devbat:get', () => btBat);
// ---- diskstädning (disk.cjs) ----
let diskMod = null, diskBusy = false;
app.whenReady().then(() => { diskMod = require('./disk.cjs').create({ app, shell, log: logw }); });
ipcMain.handle('disk:measure', async () => { if (diskBusy) return null; diskBusy = true; try { return await diskMod.measure(); } finally { diskBusy = false; } });
ipcMain.handle('disk:last', () => diskMod?.last() || null);
ipcMain.handle('disk:clean', async (_e, id) => { if (diskBusy) return { error: 'håller redan på' }; diskBusy = true; try { return await diskMod.clean(String(id)); } catch (e) { return { error: e.message }; } finally { diskBusy = false; } });
// ---- text från bild (ocr.ps1.txt, Windows egen OCR) ----
function ocrImage(img) {
  try { if (win && !win.isDestroyed()) { win.showInactive(); place(lastKind); } } catch {}
  if (LX) { const png = path.join(app.getPath('temp'), 'ci-ocr.png'); try { const s = img.getSize(); if (s.width < 1000) img = img.resize({ width: s.width * 2, quality: 'best' }); fs.writeFileSync(png, img.toPNG()); } catch (e) { return send('ocr', { error: e.message }); }
    send('ocr', { busy: true }); return LX.ocr(png).then(r => { try { fs.unlinkSync(png); } catch {} if (r.text) clipboard.writeText(r.text); send('ocr', r); }); }
  if (process.platform !== 'win32') return send('ocr', { error: 'bara på Windows' });
  const s = img.getSize(); if (s.width * 2 <= 2600 && s.height * 2 <= 2600 && s.width < 1000) img = img.resize({ width: s.width * 2, quality: 'best' }); // små utsnitt läses bättre förstorade
  const png = path.join(app.getPath('temp'), 'ci-ocr.png'), file = path.join(app.getPath('userData'), 'ocr.ps1');
  try { fs.writeFileSync(png, img.toPNG()); fs.writeFileSync(file, '\ufeff' + fs.readFileSync(path.join(__dirname, 'ocr.ps1.txt'), 'utf8')); } catch (e) { return send('ocr', { error: e.message }); }
  send('ocr', { busy: true });
  require('node:child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file, png], { windowsHide: true, timeout: 30000, maxBuffer: 2e6 }, (err, out, serr) => {
    try { fs.unlinkSync(png); } catch {}
    const text = String(out || '').trim();
    if (err && !text) { const e = (String(serr).match(/FEL: (.*)/) || [])[1] || 'kunde inte läsa texten'; logw('ocr', e); return send('ocr', { error: e }); }
    if (text) clipboard.writeText(text);
    send('ocr', { text });
  });
}
// ---- låtigenkänning: 8 s systemljud spelas in i ön (bara när du ber om det) och skickas till AudD ----
let recogArmed = 0;
ipcMain.on('snap:ocr', () => startSnap('ocr'));
ipcMain.on('snap:color', () => startSnap('color'));
// ---- färgväljare: färgen läses ur skärmdumpen, hex hamnar i urklipp ----
function pickedColor(c) {
  const v = n => Math.max(0, Math.min(255, Math.round(+n || 0))), r = v(c.r), g = v(c.g), b = v(c.b);
  const hex = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  clipboard.writeText(hex);
  try { if (win && !win.isDestroyed()) { win.showInactive(); place(lastKind); } } catch {}
  send('color', { hex, r, g, b });
}
async function clipText() { try { const t = await clipboard.readText(); return typeof t === 'string' ? t.trim() : ''; } catch { return ''; } }
async function translateClip() { if (!win || win.isDestroyed()) return; const t = await clipText(); if (!win || win.isDestroyed()) return; win.show(); win.webContents.send('explain', { t: t.slice(0, 8000), style: 'translate' }); }
ipcMain.on('translate:clip', translateClip);
ipcMain.on('recog:arm', () => { recogArmed = Date.now() + 15000; });
ipcMain.handle('recog:send', async (_e, bytes) => {
  try {
    const buf = Buffer.from(bytes); if (buf.length < 2000 || buf.length > 3e6) return { error: 'för kort inspelning' };
    const fd = new FormData(); fd.append('api_token', getPrefs().auddToken || 'test'); fd.append('return', 'spotify,apple_music'); fd.append('file', new Blob([buf], { type: 'audio/webm' }), 'clip.webm');
    const r = await fetch('https://api.audd.io/', { method: 'POST', body: fd, signal: AbortSignal.timeout(25000) }); const j = await r.json();
    if (j.status !== 'success') return { error: j.error?.error_message || 'AudD svarade inte', limit: [900, 901, 902].includes(j.error?.error_code) || /limit|token/i.test(j.error?.error_message || '') };
    if (!j.result) return { none: true };
    const x = j.result, link = [x.spotify?.external_urls?.spotify, x.song_link, x.apple_music?.url].find(u => /^https:\/\//.test(u || '')) || '';
    return { artist: String(x.artist || '').slice(0, 80), title: String(x.title || '').slice(0, 120), album: String(x.album || '').slice(0, 80), year: String(x.release_date || '').slice(0, 4), link };
  } catch (e) { return { error: e.name === 'TimeoutError' ? 'det tog för lång tid' : e.message }; }
});
ipcMain.handle('recog:open', (_e, url) => { if (/^https:\/\/(open\.spotify\.com|lis\.tn|song\.link|music\.apple\.com|www\.song\.link)\//.test(String(url))) shell.openExternal(String(url)); });
// ---- temperaturer (temps.cjs): LibreHardwareMonitors webbserver ----
let tempMod = null;
app.whenReady().then(() => { tempMod = require('./temps.cjs')({ getPrefs, linux: LX ? LX.temps : null, onChange: s => send('temps', s), onWarn: w => send('temps:warn', w) }); tempMod.start(); });
ipcMain.handle('temps:get', () => tempMod?.state || null);
ipcMain.handle('temps:poll', () => tempMod?.poll());
ipcMain.handle('temps:download', () => shell.openExternal('https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/releases/latest'));
// ---- serverpanel (servers.cjs): Pterodactyl Client API ----
const srvKeyFile = () => path.join(app.getPath('userData'), 'servers-key.json');
function srvKey() { try { const j = JSON.parse(fs.readFileSync(srvKeyFile(), 'utf8')); return safeStorage.decryptString(Buffer.from(j.sealed, 'base64')); } catch { return ''; } }
let srvMod = null, srvPrev = new Map();
app.whenReady().then(() => {
  srvMod = require('./servers.cjs')({ getUrl: () => getPrefs().pteroUrl, getKey: srvKey, log: logw, onChange: st => {
    send('servers', st);
    if (getPrefs().srvAlert === false) return;
    for (const s of st.servers || []) { const was = srvPrev.get(s.id); srvPrev.set(s.id, s.state);
      if (was && was !== s.state && (s.state === 'offline' || (was === 'offline' && s.state === 'running'))) send('servers:alert', { name: s.name, state: s.state }); }
  } });
  if (getPrefs().pteroUrl && fs.existsSync(srvKeyFile())) srvMod.start(30000);
});
ipcMain.handle('servers:state', () => srvMod?.state || { set: false, servers: [] });
ipcMain.handle('servers:poll', () => srvMod?.poll());
ipcMain.handle('servers:power', (_e, id, sig) => srvMod ? srvMod.power(id, sig) : { ok: false, error: 'startar' });
ipcMain.handle('servers:setup', async (_e, url, key) => {
  url = String(url || '').trim().replace(/\/+$/, ''); key = String(key || '').trim();
  if (!/^https?:\/\/[^\s"'<>]{3,200}$/i.test(url)) return { ok: false, error: 'Skriv panelens adress, t.ex. https://panel.exempel.se' };
  if (!key && fs.existsSync(srvKeyFile())) key = srvKey();
  if (!/^[A-Za-z0-9_.-]{20,200}$/.test(key)) return { ok: false, error: 'Klistra in en Client API-nyckel (ptlc_…).' };
  const t = await srvMod.test(url, key); if (!t.ok) return t;
  if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: 'Kan inte spara nyckeln säkert på den här datorn.' };
  fs.writeFileSync(srvKeyFile(), JSON.stringify({ sealed: safeStorage.encryptString(key).toString('base64') }), { mode: 0o600 });
  setPrefs({ pteroUrl: url }); send('prefs', getPrefs()); srvMod.reset(); srvMod.start(30000); return { ok: true, count: t.count };
});
ipcMain.handle('servers:clear', () => { try { fs.rmSync(srvKeyFile(), { force: true }); } catch {} setPrefs({ pteroUrl: '' }); send('prefs', getPrefs()); srvMod?.stop(); srvMod?.reset(); srvMod?.poll(); return true; });
ipcMain.handle('servers:hasKey', () => fs.existsSync(srvKeyFile()));
ipcMain.handle('servers:open', () => { const u = getPrefs().pteroUrl; if (/^https?:\/\//.test(u)) shell.openExternal(u); });

// ---- fönsterlayouter (layout.ps1.txt) ----
const layFile = () => path.join(app.getPath('userData'), 'layouter.json');
const layLoad = () => { try { const x = JSON.parse(fs.readFileSync(layFile(), 'utf8')); return Array.isArray(x) ? x : []; } catch { return []; } };
const laySave = list => { try { fs.writeFileSync(layFile(), JSON.stringify(list, null, 1)); } catch {} send('layouts', layPublic()); };
const layPublic = () => layLoad().map(l => ({ id: l.id, name: l.name, launch: Boolean(l.launch), count: (l.windows || []).length, apps: [...new Set((l.windows || []).map(w => path.win32.basename(w.exe || '').replace(/\.exe$/i, '')))].slice(0, 8), at: l.at }));
function layRun(args) {
  return new Promise(res => {
    if (process.platform !== 'win32') return res({ error: 'bara på Windows' });
    const file = path.join(app.getPath('userData'), 'layout.ps1');
    try { fs.writeFileSync(file, '\ufeff' + fs.readFileSync(path.join(__dirname, 'layout.ps1.txt'), 'utf8')); } catch (e) { return res({ error: e.message }); }
    require('node:child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file, ...args], { windowsHide: true, timeout: 60000, maxBuffer: 4e6 }, (err, out, serr) => {
      if (err) { logw('layout', 'fel: ' + (serr || err.message).toString().slice(0, 300)); return res({ error: 'kunde inte läsa fönstren' }); }
      try { res({ ok: JSON.parse(String(out).trim()) }); } catch { res({ error: 'konstigt svar' }); }
    });
  });
}
ipcMain.handle('layouts:list', () => layPublic());
ipcMain.handle('layouts:save', async (_e, name, replaceId) => {
  const r = await layRun(['save']); if (r.error) return r;
  const list = layLoad(), wins = (Array.isArray(r.ok) ? r.ok : [r.ok]).filter(Boolean).slice(0, 40);
  if (!wins.length) return { error: 'hittade inga fönster' };
  const old = list.find(l => l.id === replaceId);
  if (old) { old.windows = wins; old.at = Date.now(); } else list.push({ id: crypto.randomBytes(4).toString('hex'), name: String(name || 'Layout ' + (list.length + 1)).slice(0, 40), windows: wins, launch: false, at: Date.now() });
  laySave(list.slice(0, 20)); return { ok: true, count: wins.length };
});
async function layApply(id) {
  const l = layLoad().find(x => x.id === id); if (!l) return { error: 'finns inte' };
  const tmp = path.join(app.getPath('temp'), 'ci-layout-' + id + '.json'); fs.writeFileSync(tmp, JSON.stringify(l));
  const r = await layRun(['restore', tmp]); try { fs.unlinkSync(tmp); } catch {}
  return r.error ? r : { ok: true, ...r.ok, name: l.name };
}
ipcMain.handle('layouts:apply', (_e, id) => layApply(String(id)));
ipcMain.handle('layouts:remove', (_e, id) => { laySave(layLoad().filter(l => l.id !== id)); return true; });
ipcMain.handle('layouts:update', (_e, id, part) => { const list = layLoad(), l = list.find(x => x.id === id); if (!l) return false; if (typeof part?.name === 'string' && part.name.trim()) l.name = part.name.trim().slice(0, 40); if (typeof part?.launch === 'boolean') l.launch = part.launch; laySave(list); return true; });
ipcMain.handle('phone:state', () => phoneMod?.state() || null);
ipcMain.handle('phone:pair', () => phoneMod.pair(require('./vendor/qrcode.js')));
ipcMain.handle('phone:cancel', () => phoneMod.cancelPair());
ipcMain.handle('phone:remove', (_e, id) => phoneMod.remove(String(id)));
ipcMain.handle('phone:mute', (_e, pkg, on) => phoneMod.mute(String(pkg), Boolean(on)));
ipcMain.handle('phone:clear', () => phoneMod.clear());
ipcMain.handle('phone:clearphone', () => phoneMod.clearPhone());
ipcMain.handle('phone:ring', (_e, stop) => phoneMod.ring(Boolean(stop)));
ipcMain.handle('phone:rename', (_e, id, name) => phoneMod.rename(String(id), String(name || '')));
ipcMain.handle('phone:read', (_e, key) => phoneMod.readThread(String(key)));
ipcMain.handle('phone:drop', (_e, key) => phoneMod.dropThread(String(key)));
ipcMain.handle('phone:reply', (_e, pid, rk, text) => phoneMod.reply(String(pid), String(rk), String(text || '')));
ipcMain.handle('phone:open', (_e, file, reveal) => { // bara filer som kommit från telefonen
  const dirP = path.join(app.getPath('downloads'), 'Claude Island'), f = path.resolve(String(file || ''));
  if (path.dirname(f) !== dirP || !fs.existsSync(f)) return false;
  if (reveal) shell.showItemInFolder(f); else shell.openPath(f); return true;
});
ipcMain.handle('phone:text', (_e, text) => phoneMod.sendText(String(text || '')));
// ---- laptopen (Linux-klienten laptop/ci-laptop.py) använder samma krypterade koppling som telefonen ----
ipcMain.handle('laptop:code', () => { if (!getPrefs().phone) setPrefs({ phone: true }); const c = phoneMod.laptopCode(); return { ...c, cmd: `curl -fsSL https://raw.githubusercontent.com/${UPD_REPO}/main/laptop/install.sh | bash -s -- ${c.code}` }; });
ipcMain.handle('laptop:text', (_e, text) => phoneMod.sendText(String(text || ''), 'laptop'));
ipcMain.handle('laptop:clip', async () => { const t = await clipText(); if (!t) return { ok: false, error: 'urklippet är tomt' }; return { ok: true, n: phoneMod.sendText(t, 'laptop'), text: t.slice(0, 120) }; });
ipcMain.handle('laptop:file', async (_e, file) => {
  let f = typeof file === 'string' && file ? file : null;
  if (!f) { const r = await dialog.showOpenDialog(setWin && !setWin.isDestroyed() && setWin.isFocused() ? setWin : win, { title: 'Välj fil att skicka till laptopen', properties: ['openFile'] }); if (r.canceled || !r.filePaths[0]) return { ok: false }; f = r.filePaths[0]; }
  try { return { ok: true, n: phoneMod.sendFile(f, 'laptop'), name: path.basename(f) }; } catch (e) { return { ok: false, error: e.message }; }
});
ipcMain.handle('phone:file', async (_e, file) => {
  let f = typeof file === 'string' && file ? file : null;
  if (!f) { const r = await dialog.showOpenDialog(setWin && !setWin.isDestroyed() ? setWin : win, { title: 'Välj fil att skicka till telefonen', properties: ['openFile'] }); if (r.canceled || !r.filePaths[0]) return { ok: false }; f = r.filePaths[0]; }
  try { return { ok: true, n: phoneMod.sendFile(f), name: path.basename(f) }; } catch (e) { return { ok: false, error: e.message }; }
});
ipcMain.handle('ics:get', () => ({ events: icsEvents, errors: icsErr }));
ipcMain.handle('ics:refresh', () => pollIcs().then(() => ({ events: icsEvents, errors: icsErr })));

// ---- låttext (av som standard; bara låtnamn, artist och längd skickas till lrclib.net) ----
const lyricCache = new Map();
ipcMain.handle('lyrics:get', async (_e, { title, artist, dur } = {}) => {
  if (!getPrefs().lyrics || !title) return null;
  const key = `${title}|${artist}`; if (lyricCache.has(key)) return lyricCache.get(key);
  let out = null;
  try {
    const q = new URLSearchParams({ track_name: String(title).slice(0, 200), artist_name: String(artist || '').slice(0, 200) }); if (dur) q.set('duration', String(Math.round(dur)));
    const r = await net.fetch('https://lrclib.net/api/get?' + q, { headers: { 'User-Agent': 'ClaudeIsland/0.2 (personal)' } });
    if (r.ok) { const j = await r.json(); out = { synced: j.syncedLyrics || '', plain: j.plainLyrics || '' }; }
  } catch {}
  if (lyricCache.size > 100) lyricCache.clear(); lyricCache.set(key, out); return out;
});

// ---- nätverk: bara läsning via Windows egna netsh, och genvägar till Windows inställningar ----
// execFile finns redan importerad ovan
ipcMain.handle('net:wifi', () => new Promise(r => {
  if (process.platform !== 'win32') return r({ supported: false });
  execFile('netsh.exe', ['wlan', 'show', 'interfaces'], { windowsHide: true, timeout: 4000 }, (err, out) => {
    if (err) return r({ supported: true, none: true });
    const get = k => (new RegExp('^\\s*' + k + '\\s*:\\s*(.+)$', 'mi').exec(out) || [])[1]?.trim() || '';
    const state = get('State|Tillstånd'), ssid = get('SSID'), signal = parseInt(get('Signal|Signalstyrka')) || 0;
    r({ supported: true, connected: /connected|ansluten/i.test(state) && !/dis|fr[åa]n/i.test(state), ssid, signal });
  });
}));
ipcMain.handle('net:settings', (_e, which) => shell.openExternal({ wifi: 'ms-settings:network-wifi', bt: 'ms-settings:bluetooth', sound: 'ms-settings:sound' }[which] || 'ms-settings:network'));

// ---- ikon i systemfältet ----
let tray = null, trayState = 'idle';
const trayIcon = s => nativeImage.createFromPath(path.join(__dirname, `tray-${s}.png`));
function trayMenu() {
  const P = getPrefs();
  return Menu.buildFromTemplate([
    { label: win?.isVisible() ? 'Göm ön' : 'Visa ön', click: () => { if (!win) return; win.isVisible() ? win.hide() : win.show(); tray.setContextMenu(trayMenu()); } },
    { label: 'Öppna ön', click: () => { win?.show(); win?.webContents.send('goto', 'home'); } },
    { label: 'Inställningar', click: () => openSettings() },
    { type: 'separator' },
    { label: 'Håll ön öppen', type: 'checkbox', checked: Boolean(trayPinned), click: i => { trayPinned = i.checked; win?.show(); win?.webContents.send('pin', trayPinned); } },
    { label: LX ? 'Starta vid inloggning' : 'Starta med Windows', type: 'checkbox', checked: Boolean(P.autostart), click: i => setPrefs({ autostart: i.checked, askedAutostart: true }) },
    { label: 'Laptopläge (sparar ström)', type: 'checkbox', checked: laptopNow(), click: i => { setPrefs({ laptop: i.checked ? 'on' : 'off' }); tray?.setContextMenu(trayMenu()); } },
    { label: 'Ljud', type: 'checkbox', checked: Boolean(P.sound), click: i => setPrefs({ sound: i.checked }) },
    { type: 'separator' },
    { label: 'Starta om', click: () => { relaunchApp(); app.exit(0); } },
    { label: 'Avsluta Claude Island', click: () => app.quit() },
  ]);
}
let trayPinned = false;
function makeTray() {
  if (tray) return;
  try { tray = new Tray(trayIcon('idle')); } catch { return; }
  tray.setToolTip('Claude Island · redo');
  tray.setContextMenu(trayMenu());
  tray.on('click', () => { if (!win) return; if (!win.isVisible()) { win.show(); win.webContents.send('goto', 'home'); } else win.hide(); });
  core.listeners.add(snap => {
    const s = snap.sessions.find(x => x.status === 'waiting') ? 'waiting' : snap.sessions.find(x => x.status === 'working') ? 'working' : snap.sessions[0]?.status === 'done' ? 'done' : 'idle';
    if (s === trayState) return; trayState = s;
    tray.setImage(trayIcon(s));
    tray.setToolTip('Claude Island · ' + { idle: 'redo', working: 'Claude jobbar', waiting: 'Claude väntar på dig', done: 'Claude är klar' }[s] + ` · ${snap.jobsToday} jobb idag`);
  });
}
ipcMain.on('tray:refresh', () => tray?.setContextMenu(trayMenu()));

// ---- hovring: appen kollar själv var musen är (fungerar även när ett spel eller annat fönster har fokus) ----
let hovering = false, ignoring = null, edgeSince = 0, lxIn = false, lxShape = '';
// Linux (X11/XWayland): muspekarens position är inte pålitlig över andra Wayland-fönster, så ön säger själv när musen är över den
ipcMain.on('lx:hover', (_e, v) => { lxIn = Boolean(v); updateHit(true); });
function updateHit(force) {
  if (!win || win.isDestroyed()) return;
  if (editingPos) { if (ignoring !== false) { ignoring = false; win.setIgnoreMouseEvents(false); } return; }
  const P = getPrefs(), p = screen.getCursorScreenPoint(), r = activeRect(), pad = hovering ? 8 : 0;
  const hidden = hideNow() && lastKind === 'small' && !hovering, ghost = ghostNow() && lastKind === 'small' && !hovering;
  // gömd ö: bara en kant högst upp räknas, och den släpper igenom alla klick
  const rr = hidden ? { x: r.x, y: r.y, width: r.width, height: 3 } : r;
  let inside = win.isVisible() && p.x >= rr.x - pad && p.x < rr.x + rr.width + pad && p.y >= rr.y - pad && p.y < rr.y + rr.height + pad;
  if (LX) inside = win.isVisible() && lxIn; // Linux: ön rapporterar själv (se lx:hover)
  if (hidden) {
    if (inside) { edgeSince = edgeSince || Date.now(); inside = Date.now() - edgeSince >= P.showDelay; } else edgeSince = 0;
  } else edgeSince = 0;
  if (ghost && !hidden) { if (inside) { edgeSince = edgeSince || Date.now(); inside = Date.now() - edgeSince >= Math.max(300, P.showDelay); } else edgeSince = 0; }
  const br = lastKind === 'small' && !hovering ? bubbleRect() : null, inBub = Boolean(br) && p.x >= br.x && p.x < br.x + br.width && p.y >= br.y && p.y < br.y + br.height;
  if (LX) { // bara öns egen yta (och bubblan) tar emot musen; resten av fönstret släpper igenom allt
    const wb = win.getBounds(), M = hidden ? 0 : 6, rects = [rr, br].filter(Boolean).map(q => ({ x: Math.max(0, Math.round(q.x - wb.x - M)), y: Math.max(0, Math.round(q.y - wb.y - M)), width: Math.round(q.width + 2 * M), height: Math.round(q.height + 2 * M) }));
    const key = JSON.stringify(rects); if (key !== lxShape || force) { lxShape = key; try { win.setShape(rects); } catch {} }
    if (ignoring !== false) { ignoring = false; win.setIgnoreMouseEvents(false); }
  } else {
  const ig = inBub ? false : (hidden || ghost) ? true : !inside; if (ig !== ignoring || force) { ignoring = ig; win.setIgnoreMouseEvents(ig, { forward: true }); }
  }
  if (inside !== hovering) { hovering = inside; win.webContents.send('hover', inside); }
}
every(() => updateHit(false), 60, 110);

// ---- flytta ön: bara i redigeringsläge (Inställningar > Ön > Flytta ön) ----
let editingPos = false;
function setEditPos(on) {
  if (!win || win.isDestroyed()) return;
  if (on === editingPos) return;
  if (on) { editingPos = true; win.setIgnoreMouseEvents(false); win.setMovable(true); win.show(); win.webContents.send('editpos', true); }
  else {
    const b = win.getBounds(), disp = screen.getDisplayMatching(b), area = disp.workArea;
    editingPos = false; win.setMovable(false); win.webContents.send('editpos', false);
    setPrefs({ pos: 'custom', display: String(disp.id), customX: b.x - area.x, customY: b.y - area.y });
  }
  send('editpos:state', editingPos);
}
ipcMain.handle('editpos', (_e, on) => { setEditPos(Boolean(on)); return editingPos; });
ipcMain.handle('editpos:get', () => editingPos);
app.whenReady().then(() => setTimeout(() => { try { win?.setMovable(false); } catch {} }, 500));

// ---- egna appar (Spotify, Discord …) + start vid uppstart ----
ipcMain.handle('startapps:all', () => new Promise(r => {
  if (LX) return r(LX.apps().map(a => ({ name: a.name, target: a.exec })));
  if (process.platform !== 'win32') return r([]);
  require('node:child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Get-StartApps | Select-Object Name, AppID | ConvertTo-Json -Compress'], { windowsHide: true, timeout: 20000, maxBuffer: 8e6 },
    (err, out) => { if (err) return r([]); try { const j = JSON.parse(String(out || '[]')); r((Array.isArray(j) ? j : [j]).filter(a => a && a.Name && a.AppID).map(a => ({ name: a.Name, target: 'appid:' + a.AppID })).sort((a, b) => a.name.localeCompare(b.name, 'sv'))); } catch { r([]); } });
}));
ipcMain.handle('apps:pickfile', async () => {
  const r = await dialog.showOpenDialog(setWin && !setWin.isDestroyed() ? setWin : win, { title: 'Välj ett program', properties: ['openFile'], filters: LX ? [{ name: 'Program (.desktop, AppImage, skript)', extensions: ['desktop', 'AppImage', 'appimage', 'sh', '*'] }] : [{ name: 'Program och genvägar', extensions: ['exe', 'lnk', 'url', 'bat', 'cmd'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  return { name: path.basename(r.filePaths[0]).replace(/\.(exe|lnk|url|bat|cmd)$/i, ''), target: r.filePaths[0] };
});
const iconCache = new Map();
ipcMain.handle('apps:icons', async () => {
  const out = {};
  for (const a of getPrefs().apps) {
    if (a.target.startsWith('appid:')) continue;
    if (!iconCache.has(a.target)) { try { const img = await app.getFileIcon(a.target, { size: 'large' }); iconCache.set(a.target, img.isEmpty() ? '' : img.toDataURL()); } catch { iconCache.set(a.target, ''); } }
    out[a.id] = iconCache.get(a.target);
  }
  return out;
});
ipcMain.handle('apps:launch', async (_e, id) => { const a = getPrefs().apps.find(x => x.id === id); if (!a) return { ok: false }; const err = await openTarget(a.target); return { ok: !err, error: err || undefined }; });
app.whenReady().then(() => setTimeout(() => { for (const a of getPrefs().apps) if (a.startup) openTarget(a.target).catch(() => {}); }, 4000));

// ---- autostart: egen genväg "Claude Island" i Windows Autostart-mapp (syns med rätt namn och ikon) ----
const startupLnk = () => path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'Claude Island.lnk');
function applyAutostart(on) {
  if (LX) return LX.autostart(on);
  if (process.platform !== 'win32') return;
  try { app.setLoginItemSettings({ openAtLogin: false }); } catch {}          // ta bort ev. gammal registerpost ("Electron")
  try {
    if (on) shell.writeShortcutLink(startupLnk(), 'create', { target: process.execPath, cwd: path.dirname(process.execPath), description: 'Claude Island', icon: path.join(__dirname, 'icon.ico'), iconIndex: 0 });
    else fs.rmSync(startupLnk(), { force: true });
  } catch {}
}
const autostartOn = () => LX ? LX.autostartOn() : process.platform === 'win32' && fs.existsSync(startupLnk());
ipcMain.handle('autostart:get', () => ({ on: autostartOn(), asked: Boolean(getPrefs().askedAutostart) || !getPrefs().askedSetup }));
ipcMain.handle('autostart:set', (_e, on) => { setPrefs({ autostart: Boolean(on), askedAutostart: true }); return autostartOn(); });
// håll inställningen i synk med verkligheten (t.ex. om genvägen tagits bort manuellt), och uppdatera sökvägen efter ominstallation
app.whenReady().then(() => setTimeout(() => {
  if (process.platform !== 'win32' && !LX) return;
  const P = getPrefs();
  if (P.autostart) applyAutostart(true);
  else if (autostartOn()) prefs.autostart = true;
}, 1000));

// ---- vad täcker skärmen? (fast skript fg.ps1.txt: bara aktiva fönstrets storlek) ----
let fp = null, fpBuf = '', fpWait = null, fpFails = 0, fgState = { max: false, fs: false };
function fgProc() {
  if (process.platform !== 'win32' || fpFails > 3) return null;
  if (fp && !fp.killed) return fp;
  const script = fs.readFileSync(path.join(__dirname, 'fg.ps1.txt'), 'utf8');
  fp = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
  fp.stdout.on('data', d => { fpBuf += d; let i; while ((i = fpBuf.indexOf('\n')) >= 0) { const l = fpBuf.slice(0, i).trim(); fpBuf = fpBuf.slice(i + 1); const r = fpWait; fpWait = null; try { r?.(JSON.parse(l)); } catch { r?.(null); } } });
  fp.on('exit', () => { fp = null; fpFails++; fpWait?.(null); fpWait = null; });
  return fp;
}
const needFg = () => { const P = getPrefs(); return P.autoHide === 'covered' || P.fsMode !== 'show'; };
async function pollFg() {
  if (!needFg() || !win || win.isDestroyed()) { if (fgState.max || fgState.fs) { fgState = { max: false, fs: false }; pushLook(); } return; }
  const p = fgProc(); if (!p || fpWait) return;
  const r = await new Promise(res => { const t = setTimeout(() => { fpWait = null; res(null); }, 3000); fpWait = v => { clearTimeout(t); res(v); }; p.stdin.write('q\n'); });
  let st = { max: false, fs: false };
  if (r && !r.none && r.w > 0 && r.h > 0) {
    const ours = new Set(app.getAppMetrics().map(x => x.pid));
    if (!ours.has(r.pid) && !/^(Progman|WorkerW|Shell_TrayWnd|Shell_SecondaryTrayWnd)$/.test(r.cls)) {
      let rect = { x: r.x, y: r.y, width: r.w, height: r.h }; try { rect = screen.screenToDipRect(null, rect); } catch {}
      const myDisp = screen.getDisplayMatching(win.getBounds()), d = screen.getDisplayMatching(rect);
      if (d.id === myDisp.id) {
        const b = d.bounds, wa = d.workArea, tol = 3;
        st.fs = rect.x <= b.x + tol && rect.y <= b.y + tol && rect.x + rect.width >= b.x + b.width - tol && rect.y + rect.height >= b.y + b.height - tol;
        st.max = !st.fs && rect.x <= wa.x + 10 && rect.y <= wa.y + 10 && rect.width >= wa.width - 20 && rect.height >= wa.height - 20;
      }
    }
  }
  if (st.max !== fgState.max || st.fs !== fgState.fs) { fgState = st; pushLook(); }
}
every(pollFg, 700, 1500);
let peekUntil = 0; // ön visas en stund trots helskärm/spel (t.ex. telefonnotis)
function hideNow() { const P = getPrefs(); if (Date.now() < peekUntil) return false; return P.autoHide === 'always' || (P.autoHide === 'covered' && (fgState.max || (fgState.fs && P.fsMode === 'hide'))) || (fgState.fs && P.fsMode === 'hide'); }
function ghostNow() { const P = getPrefs(); if (Date.now() < peekUntil) return false; return fgState.fs && P.fsMode === 'ghost'; }
function pushLook() { if (win && !win.isDestroyed()) win.webContents.send('look', { hidden: hideNow(), ghost: ghostNow() && !hideNow(), fs: fgState.fs, max: fgState.max }); updateHit(true); }
ipcMain.handle('look:get', () => ({ hidden: hideNow(), ghost: ghostNow() && !hideNow() }));
app.on('before-quit', () => { try { fp?.kill(); } catch {} });

// ================= chatt med Claude Code direkt i ön (claude -p, din vanliga inloggning) =================
// Claude får ALDRIG köra kommandon härifrån (inget Bash). Läge: chat = inga verktyg, read = läsa filer, edit = läsa + ändra filer i vald mapp.
const CHAT_TOOLS = { chat: '', read: 'Read,Glob,Grep', edit: 'Read,Glob,Grep,Edit,Write' };
// ---- godkänna filändringar som Claude Code nekades (den kan inte visa sin fråga när den körs från ön) ----
const FILE_TOOLS = new Set(['Edit', 'Write', 'MultiEdit']), denied = new Map(); let denySeq = 0;
const clip = (t, n) => { t = String(t ?? ''); return t.length > n ? t.slice(0, n) + '…' : t; };
// Claude Code i ön har ingen Bash, så den kan inte radera. Den ber i stället om det med en markering i svaret,
// och ön visar ett kort där du godkänner. Det som tas bort hamnar i papperskorgen (går att ångra).
const DEL_PROMPT = 'Du körs inifrån Claude Island och kan inte radera filer själv. Om användaren vill att filer eller mappar tas bort: skriv en rad per sak, exakt så här: [[TA-BORT: fullständig sökväg]] . Ön visar då en knapp där användaren godkänner, och det flyttas till papperskorgen. Använd fullständiga sökvägar. Säg inte att något är borttaget förrän användaren har bekräftat.';
const DEL_RE = /\[\[TA-BORT:\s*([^\]\r\n]{1,400})\]\]/g;
function delInfo(p) {
  try { const st = fs.statSync(p); if (!st.isDirectory()) return (st.size < 1024 ? st.size + ' B' : st.size < 1048576 ? (st.size / 1024).toFixed(1) + ' kB' : (st.size / 1048576).toFixed(1) + ' MB');
    let n = 0; const walk = (d, depth) => { if (n > 5000 || depth > 8) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { n++; if (e.isDirectory()) walk(path.join(d, e.name), depth + 1); } }; walk(p, 0);
    return 'mapp, ' + (n > 5000 ? 'över 5000' : n) + ' saker'; } catch { return 'finns inte'; }
}
function delBlocked(f) {
  if (!path.isAbsolute(f)) return 'sökvägen är inte fullständig';
  const n = path.resolve(f).replace(/[\\/]+$/, '').toLowerCase(), h = os.homedir().toLowerCase();
  const no = [path.parse(n).root.replace(/[\\/]+$/, '').toLowerCase(), h, path.join(h, 'desktop'), path.join(h, 'documents'), path.join(h, 'downloads'), path.join(h, 'appdata'), path.join(h, '.claude'), process.env.SystemRoot, process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.ProgramData].filter(Boolean).map(x => x.toLowerCase());
  if (no.includes(n)) return 'den här mappen raderar ön aldrig';
  const app_ = path.dirname(process.execPath).toLowerCase(), ud = app.getPath('userData').toLowerCase();
  if (n === app_ || n.startsWith(app_ + path.sep) || n === ud || n.startsWith(ud + path.sep)) return 'det är Claude Islands egna filer';
  if ([process.env.SystemRoot, process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean).some(x => n.startsWith(x.toLowerCase() + path.sep))) return 'systemmapp';
  return '';
}
function denyPreview(tool, inp) {
  if (tool === 'Delete') { const f = String(inp.file_path), b = delBlocked(f); return { kind: 'delete', info: b ? '⛔ ' + b : delInfo(f) }; }
  if (tool === 'Write') return { kind: 'write', text: clip(inp.content, 600) };
  const eds = tool === 'MultiEdit' ? (inp.edits || []) : [inp];
  return { kind: 'edit', edits: eds.slice(0, 4).map(e => ({ old: clip(e.old_string, 300), neu: clip(e.new_string, 300) })), more: Math.max(0, eds.length - 4) };
}
async function applyDenied(d) {
  const f = path.resolve(String(d.input.file_path)), exists = fs.existsSync(f);
  if (d.tool === 'Delete') { const b = delBlocked(String(d.input.file_path)); if (b) throw new Error(b); if (!exists) throw new Error('finns inte'); await shell.trashItem(f); return f; }
  if (d.tool === 'Write') {
    if (exists) fs.copyFileSync(f, f + '.island-backup-' + Date.now()); else fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, String(d.input.content ?? '')); return f;
  }
  if (!exists) throw new Error('filen finns inte');
  let txt = fs.readFileSync(f, 'utf8');
  for (const e of (d.tool === 'MultiEdit' ? d.input.edits || [] : [d.input])) {
    const o = String(e.old_string ?? ''), n = String(e.new_string ?? '');
    if (!o) throw new Error('tom ändring');
    const cnt = txt.split(o).length - 1;
    if (!cnt) throw new Error('texten som skulle ändras finns inte längre i filen');
    if (cnt > 1 && !e.replace_all) throw new Error('texten finns på flera ställen, så det är oklart vilket som menas');
    txt = e.replace_all ? txt.split(o).join(n) : txt.replace(o, () => n);
  }
  if (/\.json$/i.test(f)) { try { JSON.parse(txt); } catch { throw new Error('filen skulle bli trasig JSON, så ändringen gjordes inte'); } }
  fs.copyFileSync(f, f + '.island-backup-' + Date.now()); fs.writeFileSync(f, txt); return f;
}
ipcMain.handle('chat:approve', async (_e, id, yes) => {
  const list = denied.get(+id); if (!list) return { ok: false, error: 'Hittar inte ändringen längre (starta om chatten och be igen).' };
  denied.delete(+id);
  const msg = chat.msgs.find(m => m.denied?.id === +id), res = [];
  for (const [i, d] of list.entries()) {
    let st; if (!yes) st = 'nej'; else { try { await applyDenied(d); st = 'ok'; } catch (e) { st = 'fel: ' + e.message; } }
    if (msg) msg.denied.items[i].st = st; res.push({ file: d.input.file_path, tool: d.tool, st });
  }
  logw('chat', 'godkännande ' + JSON.stringify(res.map(r => [path.basename(String(r.file)), r.st])));
  chatSend({ type: 'done', msgs: chat.msgs }); return { ok: true, res };
});
let chat = { msgs: [], session: null, busy: false }, chatProc = null, claudeBin = null;
// ---- lokal AI (local.cjs): samma chatt i ön, men svaret kommer från LM Studio/Ollama på datorn ----
const LOCAL_SYS = 'Du är en hjälpsam AI-assistent som körs helt lokalt på användarens dator, inne i appen Claude Island. Svara på samma språk som användaren skriver på (oftast svenska). Du kan inte läsa eller ändra filer och inte söka på internet. Var tydlig och konkret, och säg ärligt när du är osäker.';
async function localChat(text, shown) {
  const P = getPrefs(), L = require('./local.cjs');
  const img = pendingImage; pendingImage = null; if (img) send('chat', { type: 'attach', data: null });
  let model = P.localModel;
  if (!model) { try { model = (await L.models(P.localUrl))[0]; } catch {} }
  const hist = chat.msgs.filter(m => m.text && !/^⚠/.test(m.text)).slice(-20).map(m => ({ role: m.role, content: m.text }));
  let budget = 60000; for (let i = hist.length - 1; i >= 0; i--) { budget -= hist[i].content.length; if (budget < 0) { hist.splice(0, i + 1); break; } }
  chat.msgs.push({ role: 'user', text: shown, img: img ? 'data:image/png;base64,' + img : undefined, at: Date.now() }, { role: 'assistant', text: '', tools: [], at: Date.now(), via: 'lokal' + (model ? ' · ' + model : '') });
  const cur = chat.msgs[chat.msgs.length - 1];
  chat.busy = true; chatSend({ type: 'start', msgs: chat.msgs });
  if (!model) { cur.text = '⚠ Hittar ingen lokal modell. Starta LM Studio, ladda en modell och slå på servern (Developer → Start Server), eller kolla adressen under Inställningar → Lokal AI.'; chat.busy = false; chatSend({ type: 'done', msgs: chat.msgs }); return { ok: false }; }
  const ac = new AbortController(); chatProc = { kill: () => ac.abort() };
  const content = img ? [{ type: 'text', text }, { type: 'image_url', image_url: { url: 'data:image/png;base64,' + img } }] : text;
  try {
    await L.stream({ url: P.localUrl, model, signal: ac.signal, maxTokens: 8192, messages: [{ role: 'system', content: LOCAL_SYS + (!P.localThink && /qwen/i.test(model) ? ' /no_think' : '') }, ...hist, { role: 'user', content }],
      onDelta: t => { cur.text += t; chatSend({ type: 'delta', text: t }); },
      onThink: t => { cur.think = (cur.think || '') + t; chatSend({ type: 'think', text: t }); } });
    if (!cur.text.trim()) cur.text = cur.think ? '(modellen tänkte men skrev inget svar, prova igen eller stäng av tänkandet)' : '(tomt svar)';
  } catch (e) {
    if (e.name === 'AbortError') cur.text += cur.text ? '\n\n(stoppad)' : '(stoppad)';
    else cur.text += (cur.text ? '\n\n' : '') + '⚠ Den lokala modellen svarade inte: ' + (/fetch failed|ECONNREFUSED/i.test(e.message + (e.cause?.code || '')) ? 'kommer inte åt servern. Är LM Studio igång med servern påslagen (Developer → Start Server)?' : e.message);
  }
  chat.busy = false; chatProc = null; chatSend({ type: 'done', msgs: chat.msgs }); return { ok: true };
}
ipcMain.handle('local:models', async (_e, url) => { try { return { ok: true, models: await require('./local.cjs').models(url || getPrefs().localUrl) }; } catch (e) { return { ok: false, error: /fetch failed|ECONNREFUSED|timeout/i.test(e.message + (e.cause?.code || '') + e.name) ? 'Kommer inte åt servern. Starta LM Studio och slå på servern (Developer → Start Server).' : e.message }; } });
// Glimt pratar: kort svar i Glimts stil från den lokala modellen (historiken finns bara i minnet)
let petTalk = [], petAbort = null;
ipcMain.handle('pet:talk', async (_e, text, info) => {
  text = String(text || '').trim().slice(0, 1000); if (!text) return { ok: false };
  const P = getPrefs(), L = require('./local.cjs'); let model = P.localModel;
  if (!model) { try { model = (await L.models(P.localUrl))[0]; } catch {} }
  if (!model) return { ok: false, error: 'Ingen lokal modell. Starta LM Studio och slå på servern.' };
  const name = String(P.petName || 'Glimt').slice(0, 30), st = info && typeof info === 'object' ? info : {};
  const sys = `Du är ${name}, ett litet lila glödande husdjur som bor i "ön" (Claude Island) längst upp på användarens skärm. Du är glad, nyfiken, lite busig och snäll. Svara ALLTID kort (1–3 meningar), på svenska, som ${name} själv i jag-form. Du får gärna använda en emoji ibland. Hur du mår just nu: mätt ${Math.round(+st.full || 50)}/100, glad ${Math.round(+st.happy || 50)}/100, energi ${Math.round(+st.energy || 50)}/100, nivå ${Math.round(+st.level || 1)}. Låt det märkas (hungrig, trött, pigg). Du är ingen assistent som skriver långa svar eller kod. Ber användaren om hjälp med något stort, säg glatt att Claude-fliken är bättre för det.`;
  petTalk.push({ role: 'user', content: text }); petTalk = petTalk.slice(-12);
  try { petAbort?.abort(); } catch {} petAbort = new AbortController();
  try {
    const r = await L.stream({ url: P.localUrl, model, signal: petAbort.signal, maxTokens: 1200, temperature: 0.8, messages: [{ role: 'system', content: sys + (/qwen/i.test(model) ? ' /no_think' : '') }, ...petTalk] });
    const out = r.text.trim().slice(0, 600) || '…'; petTalk.push({ role: 'assistant', content: out }); return { ok: true, text: out };
  } catch (e) { petTalk.pop(); return { ok: false, error: /fetch failed|ECONNREFUSED/i.test(e.message + (e.cause?.code || '')) ? 'Kommer inte åt LM Studio. Är servern igång?' : e.message }; }
});
ipcMain.handle('pet:forget', () => { petTalk = []; return true; });
function findClaude() {
  return new Promise(res => {
    if (claudeBin && fs.existsSync(claudeBin)) return res(claudeBin);
    const cands = process.platform === 'win32'
      ? [path.join(os.homedir(), '.local', 'bin', 'claude.exe'), path.join(process.env.APPDATA || '', 'npm', 'claude.cmd'), path.join(process.env.LOCALAPPDATA || '', 'Programs', 'claude', 'claude.exe')]
      : [path.join(os.homedir(), '.local', 'bin', 'claude'), '/usr/local/bin/claude', '/usr/bin/claude'];
    const hit = cands.find(p => { try { return fs.existsSync(p); } catch { return false; } });
    if (hit) { claudeBin = hit; return res(hit); }
    require('node:child_process').execFile(process.platform === 'win32' ? 'where.exe' : 'which', ['claude'], { windowsHide: true, timeout: 5000 }, (err, out) => {
      const lines = String(out || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      claudeBin = lines.find(l => /\.exe$/i.test(l)) || lines.find(l => /\.cmd$/i.test(l)) || lines[0] || null; res(claudeBin);
    });
  });
}
const chatSend = (ev) => send('chat', ev);
ipcMain.handle('chat:get', async () => ({ ...chat, bin: await findClaude(), mode: getPrefs().chatMode, dir: getPrefs().chatDir || os.homedir(), model: getPrefs().chatModel }));
ipcMain.handle('chat:new', () => { if (chatProc) try { chatProc.kill(); } catch {} chat = { msgs: [], session: null, busy: false }; chatSend({ type: 'reset' }); return true; });
ipcMain.handle('chat:stop', () => { if (chatProc) try { chatProc.kill(); } catch {} return true; });
ipcMain.handle('chat:send', async (_e, text, opt) => {
  text = String(text || '').trim().slice(0, 20000); if (!text || chat.busy) return { ok: false };
  const useLocal = getPrefs().chatModel === 'local' || Boolean(opt?.local);
  let shown = text;
  if (pendingFile) { const f = pendingFile; pendingFile = null; send('chat', { type: 'file', data: null }); shown = `📄 ${f.name}\n${text}`;
    text = `${text}\n\nFilen "${f.name}"${f.cut ? ` (bara de sista ${Math.round(f.text.length / 1000)} 000 tecknen av ${Math.round(f.size / 1000)} kB)` : ''}:\n"""\n${f.text}\n"""`; }
  if (useLocal) return localChat(text, shown);
  const bin = await findClaude(); if (!bin) { chatSend({ type: 'error', text: 'Hittar inte Claude Code. Installera det först (claude i terminalen ska fungera).' }); return { ok: false, error: 'no-claude' }; }
  const P = getPrefs(), mode = CHAT_TOOLS[P.chatMode] !== undefined ? P.chatMode : 'chat', dir = P.chatDir && fs.existsSync(P.chatDir) ? P.chatDir : os.homedir();
  const img = pendingImage; pendingImage = null; if (img) send('chat', { type: 'attach', data: null });
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', ...(img ? ['--input-format', 'stream-json'] : []), '--tools', CHAT_TOOLS[mode], '--disallowedTools', 'Bash', '--permission-mode', mode === 'edit' ? 'acceptEdits' : 'default'];
  if (mode === 'edit') args.push('--append-system-prompt', DEL_PROMPT);
  if (P.chatModel && P.chatModel !== 'default') args.push('--model', P.chatModel);
  if (P.chatEffort && P.chatEffort !== 'auto') args.push('--effort', P.chatEffort);
  if (P.chatThinking !== 'auto') { const f = path.join(app.getPath('userData'), 'chat-settings.json'); fs.writeFileSync(f, JSON.stringify({ alwaysThinkingEnabled: P.chatThinking === 'on' })); args.push('--settings', f); }
  if (chat.session) args.push('--resume', chat.session);
  chat.msgs.push({ role: 'user', text: shown, img: img ? 'data:image/png;base64,' + img : undefined, at: Date.now() }, { role: 'assistant', text: '', tools: [], at: Date.now() });
  chat.busy = true; chatSend({ type: 'start', msgs: chat.msgs });
  const isCmd = /\.cmd$/i.test(bin);
  // prompten skickas via stdin, aldrig som del av en kommandorad
  const opts = { cwd: dir, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, CLAUDE_ISLAND_CHAT: '1' } };
  // .cmd (npm-installation) måste gå via cmd.exe; argumenten är fasta värden, din text går via stdin
  chatProc = isCmd ? require('node:child_process').spawn('cmd.exe', ['/d', '/s', '/c', `"\"${bin}\" ${args.map(a => a === '' ? '""' : /^[\w.,:\-]+$/.test(a) ? a : '"' + a.replace(/"/g, '') + '"').join(' ')}"`], { ...opts, windowsVerbatimArguments: true })
    : require('node:child_process').spawn(bin, args, opts);
  const cur = chat.msgs[chat.msgs.length - 1]; let buf = '', err = '', sawDelta = false;
  chatProc.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line) continue; let j; try { j = JSON.parse(line); } catch { continue; }
    if (j.session_id) chat.session = j.session_id;
    if (j.type === 'stream_event' && j.event?.type === 'content_block_delta' && j.event.delta?.type === 'thinking_delta') { cur.think = (cur.think || '') + (j.event.delta.thinking || ''); chatSend({ type: 'think', text: j.event.delta.thinking || '' }); }
    else if (j.type === 'stream_event' && j.event?.type === 'content_block_delta' && j.event.delta?.type === 'text_delta') { sawDelta = true; cur.text += j.event.delta.text; chatSend({ type: 'delta', text: j.event.delta.text }); }
    else if (j.type === 'assistant' && Array.isArray(j.message?.content)) {
      for (const c of j.message.content) {
        if (c.type === 'tool_use') { const t = `${c.name}${c.input?.file_path ? ': ' + path.basename(c.input.file_path) : c.input?.pattern ? ': ' + c.input.pattern : ''}`; cur.tools.push(t); chatSend({ type: 'tool', text: t }); }
        if (c.type === 'text' && !sawDelta) { cur.text += c.text; chatSend({ type: 'delta', text: c.text }); }
      }
      sawDelta = false;
    }
    else if (j.type === 'result') { if (j.is_error && j.result) { if (cur.text.trim() === String(j.result).trim()) cur.text = ''; cur.text += (cur.text ? '\n\n' : '') + '⚠ ' + j.result + (/login|logged in|api key|auth/i.test(j.result) ? '\n\nKlicka Logga in nedan (öppnar Claude Code i PowerShell) och följ inloggningen en gång.' : ''); if (/login|logged in|api key|auth/i.test(j.result)) cur.needLogin = true; } cur.cost = j.total_cost_usd;
      // ändringar Claude Code inte fick göra (i -p-läget kan den inte fråga dig): spara dem så att du kan godkänna i ön
      const den = (Array.isArray(j.permission_denials) ? j.permission_denials : []).filter(d => FILE_TOOLS.has(d.tool_name) && d.tool_input?.file_path).slice(0, 6);
      if (mode === 'edit') { const seen = new Set(); cur.text = cur.text.replace(DEL_RE, (_m, p) => { p = p.trim(); if (!seen.has(p) && seen.size < 10) { seen.add(p); den.push({ tool_name: 'Delete', tool_input: { file_path: p } }); } return ''; }).replace(/\n{3,}/g, '\n\n').trim(); }
      if (den.length) { const id = ++denySeq; denied.set(id, den.map(d => ({ tool: d.tool_name, input: d.tool_input }))); cur.denied = { id, items: den.map(d => ({ tool: d.tool_name, file: String(d.tool_input.file_path), preview: denyPreview(d.tool_name, d.tool_input), st: '' })) }; }
    }
  } });
  chatProc.stderr.on('data', d => { err += d; if (err.length > 4000) err = err.slice(-4000); });
  chatProc.on('error', e => { cur.text += `⚠ Kunde inte starta Claude Code: ${e.message}`; });
  chatProc.on('close', code => { chat.busy = false; chatProc = null; if (!cur.text && !cur.tools.length) cur.text = code ? `⚠ Claude Code avslutades (kod ${code}). ${err.trim().split('\n').slice(-2).join(' ').slice(0, 300)}` : '(tomt svar)';
    chatSend({ type: 'done', msgs: chat.msgs }); });
  if (img) chatProc.stdin.end(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: img } }, { type: 'text', text }] } }) + '\n');
  else chatProc.stdin.end(text);
  return { ok: true };
});
ipcMain.handle('chat:pickdir', async () => { const r = await dialog.showOpenDialog(setWin && !setWin.isDestroyed() ? setWin : win, { title: 'Välj mapp Claude får arbeta i', properties: ['openDirectory'] }); if (r.canceled || !r.filePaths[0]) return null; setPrefs({ chatDir: r.filePaths[0] }); return r.filePaths[0]; });
app.on('before-quit', () => { try { chatProc?.kill(); } catch {} });

// ---- uppgradera gamla curl-hooks till Claude Codes inbyggda http-hooks (med säkerhetskopia) ----
app.whenReady().then(() => setTimeout(() => {
  try {
    const raw = fs.existsSync(settingsPath()) ? fs.readFileSync(settingsPath(), 'utf8') : '';
    if (raw.includes(`127.0.0.1:${core.PORT}/hook`) && raw.includes('curl')) {
      fs.copyFileSync(settingsPath(), settingsPath() + '.island-backup-' + Date.now());
      fs.writeFileSync(settingsPath(), JSON.stringify(core.withHooks(JSON.parse(raw), token()), null, 2));
    }
  } catch {}
}, 1500));
ipcMain.handle('hooks:asked', () => Boolean(getPrefs().askedHooks) || !getPrefs().askedSetup);
ipcMain.handle('hooks:quick', (_e, yes) => {
  setPrefs({ askedHooks: true });
  if (!yes) return false;
  const p = settingsPath(); fs.mkdirSync(path.dirname(p), { recursive: true });
  if (fs.existsSync(p)) fs.copyFileSync(p, p + '.island-backup-' + Date.now());
  fs.writeFileSync(p, JSON.stringify(core.withHooks(readSettings(), token()), null, 2)); return true;
});

// öppna Claude Code i ett eget PowerShell-fönster för inloggning (bara när du klickar)
ipcMain.handle('chat:login', async () => {
  const bin = await findClaude(); if (!bin) return false;
  if (LX) return LX.terminal(`'${bin.replace(/'/g, `'\\''`)}'`, os.homedir());
  if (process.platform !== 'win32') return false;
  require('node:child_process').spawn('cmd.exe', ['/d', '/c', 'start', '""', 'powershell.exe', '-NoExit', '-Command', `& '${bin.replace(/'/g, "''")}'`], { detached: true, stdio: 'ignore', windowsHide: false }).unref();
  return true;
});

ipcMain.on('win:tall', (_e, v) => { const nv = v && typeof v === 'object' ? { w: Math.round(+v.w || 0), h: Math.round(+v.h || 0) } : v ? { w: 0, h: getPrefs().chatTallH } : null; if (JSON.stringify(nv) !== JSON.stringify(tallNow)) { tallNow = nv; place(lastKind); } });
// snedstreckskommandon: dina egna (~/.claude/commands, skills) + öns egna
function readCmds(dir, kind) {
  const out = []; let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    try {
      let file = null, name = null;
      if (kind === 'cmd' && e.isFile() && e.name.endsWith('.md')) { file = path.join(dir, e.name); name = e.name.slice(0, -3); }
      if (kind === 'cmd' && e.isDirectory()) { for (const s of readCmds(path.join(dir, e.name), 'cmd')) out.push({ ...s, name: e.name + ':' + s.name }); continue; }
      if (kind === 'skill' && e.isDirectory() && fs.existsSync(path.join(dir, e.name, 'SKILL.md'))) { file = path.join(dir, e.name, 'SKILL.md'); name = e.name; }
      if (!file) continue;
      const head = fs.readFileSync(file, 'utf8').slice(0, 2000), d = /^description:\s*(.+)$/m.exec(head);
      out.push({ name, desc: d ? d[1].replace(/^["']|["']$/g, '').slice(0, 140) : '', kind });
    } catch {}
  }
  return out;
}
ipcMain.handle('chat:commands', () => {
  const P = getPrefs(), home = path.join(os.homedir(), '.claude'), proj = P.chatDir ? path.join(P.chatDir, '.claude') : null;
  const list = [...readCmds(path.join(home, 'commands'), 'cmd'), ...readCmds(path.join(home, 'skills'), 'skill')];
  if (proj) list.push(...readCmds(path.join(proj, 'commands'), 'cmd'), ...readCmds(path.join(proj, 'skills'), 'skill'));
  const seen = new Set(); return list.filter(c => !seen.has(c.name) && seen.add(c.name)).slice(0, 200);
});

ipcMain.handle('sess:remove', (_e, id) => { core.remove(String(id)); return true; });
ipcMain.handle('sess:seen', (_e, ids) => core.seen(Array.isArray(ids) ? ids.map(String) : null));
ipcMain.handle('sess:clear', () => { for (const s of core.snapshot().sessions) core.remove(s.id); return true; });

// ---- konfetti över hela skärmen (eget genomskinligt fönster, klick går igenom) ----
let fxWin = null;
ipcMain.on('fx:confetti', () => {
  if (fxWin && !fxWin.isDestroyed()) return;
  const d = win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  fxWin = new BrowserWindow({ ...d.bounds, frame: false, transparent: true, alwaysOnTop: true, skipTaskbar: true, focusable: false, resizable: false, movable: false, hasShadow: false, backgroundColor: '#00000000',
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } });
  fxWin.setIgnoreMouseEvents(true); fxWin.setAlwaysOnTop(true, 'screen-saver');
  fxWin.loadFile(path.join(__dirname, 'confetti.html'), { hash: encodeURIComponent(getPrefs().accent || '#d4733a') });
  setTimeout(() => { try { fxWin?.destroy(); } catch {} fxWin = null; }, 5200);
});

// ================= statistik per dag (sparas lokalt i stats.json) =================
const statsFile = () => path.join(app.getPath('userData'), 'stats.json');
let stats = null, statsDirty = false;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function getStats() { if (!stats) { try { stats = JSON.parse(fs.readFileSync(statsFile(), 'utf8')); } catch { stats = {}; } } return stats; }
function bump(field, n = 1, sub) {
  const s = getStats(), k = dayKey(); const d = s[k] = s[k] || { jobs: 0, prompts: 0, tools: 0, focus: 0, games: 0, chat: 0, gamesBy: {} };
  if (sub) d[field][sub] = (d[field][sub] || 0) + n; else d[field] = (d[field] || 0) + n;
  const keys = Object.keys(s).sort(); while (keys.length > 120) delete s[keys.shift()];
  statsDirty = true;
}
setInterval(() => { if (statsDirty) { statsDirty = false; try { fs.writeFileSync(statsFile(), JSON.stringify(stats)); } catch {} send('stats', stats); } }, 3000);
core.eventListeners.add(ev => {
  if (ev.hook_event_name === 'Stop') bump('jobs');
  if (ev.hook_event_name === 'UserPromptSubmit') bump('prompts');
  if (ev.hook_event_name === 'PreToolUse') bump('tools');
});
ipcMain.on('stat', (_e, kind, v) => {
  if (kind === 'game') { bump('games'); bump('gamesBy', 1, String(v).slice(0, 20)); }
  if (kind === 'focus') bump('focus', Math.max(0, Math.min(86400, Math.round(+v || 0))));
  if (kind === 'chat') bump('chat');
  if (kind === 'remind') bump('reminders');
});
ipcMain.handle('stats:get', () => getStats());
ipcMain.handle('stats:clear', () => { stats = {}; statsDirty = true; return stats; });

// ================= skärmdump till Claude =================
let snapWin = null, snapImg = null, snapDisp = null;
let snapMode = 'claude';
async function startSnap(mode) {
  if (snapWin && !snapWin.isDestroyed()) return;
  snapMode = ['ocr', 'color'].includes(mode) ? mode : 'claude';
  snapDisp = win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  const wasVisible = win && !win.isDestroyed() && win.isVisible(); try { if (wasVisible) win.hide(); } catch {}
  await new Promise(r => setTimeout(r, 220));
  try {
    const sf = snapDisp.scaleFactor || 1;
    const srcs = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(snapDisp.size.width * sf), height: Math.round(snapDisp.size.height * sf) } });
    const src = srcs.find(s => String(s.display_id) === String(snapDisp.id)) || srcs[0];
    snapImg = src?.thumbnail;
  } catch { snapImg = null; }
  const restore = () => { try { if (wasVisible && win && !win.isDestroyed()) { win.showInactive(); win.setAlwaysOnTop(true, 'screen-saver'); place(lastKind); } } catch {} };
  restore();
  if (!snapImg || snapImg.isEmpty()) { send('chat', { type: 'error', text: 'Kunde inte ta en skärmdump. Windows kan ha blockerat skärminspelning för appen.' }); return; }
  snapWin = new BrowserWindow({ ...snapDisp.bounds, frame: false, transparent: false, alwaysOnTop: true, skipTaskbar: true, resizable: false, movable: false, fullscreenable: false, backgroundColor: '#000000', show: false,
    webPreferences: { preload: path.join(__dirname, 'snap-preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
  snapWin.setAlwaysOnTop(true, 'screen-saver');
  snapWin.loadFile(path.join(__dirname, 'snap.html'), { query: { mode: snapMode } }); snapWin.once('ready-to-show', () => { snapWin.show(); snapWin.focus(); });
  snapWin.on('closed', () => { snapWin = null; setTimeout(() => { if (win && !win.isDestroyed()) { win.setAlwaysOnTop(true, 'screen-saver'); place(lastKind); } }, 150); });
}
ipcMain.handle('snap:image', () => snapImg ? snapImg.toDataURL() : '');
ipcMain.on('snap:done', (_e, r) => {
  try { snapWin?.close(); } catch {}
  if (snapMode === 'color') return r?.color && pickedColor(r.color);
  if (!r || !snapImg) return;
  const full = snapImg.getSize(), kx = full.width / snapDisp.bounds.width, ky = full.height / snapDisp.bounds.height;
  let img = snapImg.crop({ x: Math.round(r.x * kx), y: Math.round(r.y * ky), width: Math.max(1, Math.round(r.w * kx)), height: Math.max(1, Math.round(r.h * ky)) });
  const s = img.getSize(), max = 1600; if (Math.max(s.width, s.height) > max) img = img.resize(s.width >= s.height ? { width: max } : { height: max });
  if (snapMode === 'ocr') return ocrImage(img);
  const png = img.toPNG().toString('base64');
  pendingImage = png;
  if (win && !win.isDestroyed()) { win.showInactive(); place(lastKind); win.webContents.send('goto', 'claude'); }
  send('chat', { type: 'attach', data: png, w: img.getSize().width, h: img.getSize().height });
});
let pendingImage = null;
ipcMain.handle('snap:start', () => { startSnap(); return true; });
ipcMain.handle('snap:clear', () => { pendingImage = null; send('chat', { type: 'attach', data: null }); return true; });

// ---- håll ön på rätt plats: om Windows flyttar den (skalning, ny skärm, helskärmsfönster) läggs den tillbaka ----
setInterval(() => { if (win && !win.isDestroyed() && win.isVisible() && !editingPos) place(lastKind); }, 2000);
app.whenReady().then(() => { for (const ev of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(ev, () => setTimeout(() => place(lastKind), 300)); });
