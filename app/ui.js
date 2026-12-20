const artUrl = b => `data:image/${String(b || '').startsWith('/9j/') ? 'jpeg' : 'png'};base64,${b}`;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n = x => (x || 0).toLocaleString('sv-SE');
const ago = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? s + ' s' : s < 3600 ? Math.round(s / 60) + ' min' : Math.round(s / 3600) + ' h'; };
const LBL = { working: 'Jobbar', waiting: 'Väntar på dig', done: 'Klar', idle: 'Redo', ended: 'Avslutad' };
const ICON = {
  servers: '<rect x="4" y="4" width="16" height="6.5" rx="2"/><rect x="4" y="13.5" width="16" height="6.5" rx="2"/><circle cx="7.5" cy="7.25" r=".9"/><circle cx="7.5" cy="16.75" r=".9"/><path d="M11 7.25h5M11 16.75h5"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  fivem: '<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 10.5v4M6 12.5h4"/><circle cx="15.5" cy="11.5" r=".9"/><circle cx="17.5" cy="13.5" r=".9"/>',
  mix: '<path d="M6 4v16M12 4v16M18 4v16"/><rect x="4" y="13" width="4" height="3" rx="1"/><rect x="10" y="7" width="4" height="3" rx="1"/><rect x="16" y="11" width="4" height="3" rx="1"/>',
  net: '<path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  jul: '<path d="M12 2.5l1.2 2.6 2.8.3-2.1 1.9.6 2.8L12 8.7l-2.5 1.4.6-2.8L8 5.4l2.8-.3z"/><path d="M12 10.5l-5 7h3.2L7 21.5h10l-3.2-4H17z"/>',
  home: '<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  claude: '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>',
  proton: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
  focus: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M10 2.5h4"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M4 7l8 6 8-6"/>',
  pass: '<circle cx="8" cy="14" r="4.5"/><path d="M11.2 10.8L20 2M16 6l3 3M14 8l2 2"/>',
  auth: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><circle cx="12" cy="11" r="2.2"/><path d="M12 13.2V16"/>',
  vpn: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  tray: '<path d="M3 13l2.5-7.5A2 2 0 0 1 7.4 4h9.2a2 2 0 0 1 1.9 1.5L21 13v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>',
  clips: '<rect x="7" y="4" width="13" height="16" rx="2.5"/><path d="M4 8v11a2 2 0 0 0 2 2h9"/>',
  notes: '<path d="M5 4h10l4 4v12H5z"/><path d="M14 4v5h5M8.5 13h7M8.5 16.5h5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  music: '<circle cx="7" cy="18" r="2.6"/><circle cx="18" cy="16" r="2.6"/><path d="M9.6 18V6l11-2.3v12.3"/>',
  pet: '<path d="M5 15c0-5 3.1-9 7-9s7 4 7 9c0 3.5-3 5.5-7 5.5S5 18.5 5 15z"/><circle cx="9.7" cy="13.5" r=".9"/><circle cx="14.3" cy="13.5" r=".9"/><path d="M12 6V3.2"/><circle cx="12" cy="2.6" r="1"/>',
  games: '<path d="M6.5 8h11a4 4 0 0 1 4 4v1.5a3.5 3.5 0 0 1-6.3 2.1L14 14h-4l-1.2 1.6A3.5 3.5 0 0 1 2.5 13.5V12a4 4 0 0 1 4-4z"/><path d="M7.5 10.5v3M6 12h3"/><circle cx="16" cy="11" r=".9"/><circle cx="17.5" cy="13.2" r=".9"/>',
  apps: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21"/>',
};
const ic = k => `<svg class="i" viewBox="0 0 24 24">${ICON[k]}</svg>`;
const TABS = [['home', 'Hem'], ['claude', 'Claude'], ['music', 'Musik'], ['pet', 'Glimt'], ['jul', 'Jul'], ['games', 'Spel'], ['fivem', 'FiveM'], ['servers', 'Servrar'], ['phone', 'Telefon'], ['net', 'Nät'], ['focus', 'Fokus'], ['tray', 'Fack'], ['clips', 'Klipp'], ['notes', 'Anteckn.'], ['cal', 'Kalender'], ['proton', 'Proton'], ['set', 'Inställn.']];
const GLOW = { servers: '#3b82f6', phone: '#19b37a', fivem: '#f08c00', mix: '#4dabf7', net: '#2fb380', jul: '#c92a2a', pet: '#7a5cff', games: '#7a5cff', apps: '#19b37a', tray: '#8a8a96', clips: '#3a3a48', notes: '#c9a227', cal: '#2f8cff', music: '#e0457b', home: '#d4733a', claude: '#d4733a', proton: '#6d4aff', focus: '#5b3fd6', set: '#3a3a48', waiting: '#ff3d5a', working: '#d4733a', done: '#1fbf75' };
let HOOKED = null, TALL = null;
let P = { pill: { status: true, cpu: true, ram: true }, accent: '#d4733a', peek: true, delay: 700 }, SYS = { cpu: 0, ram: 0 };
let tab = 'home', snap = { sessions: [], feed: [], jobsToday: 0 }, pinned = '', prot = {};

// ---------- öppna / stäng ön ----------
let small = true, leaveTimer = null, peekTimer = null;
function setSmall(v) { if (pinned) v = false; if (small === v) return; small = v; setTimeout(() => updateTall?.(), 0); document.body.classList.toggle('small', v); island.size(v ? 'small' : 'big'); if (v) requestAnimationFrame(measure); }
const root = document.documentElement;
document.addEventListener('mousedown', e => { if (small && P.open === 'click') setSmall(false); });
// (hovring sköts av appen själv via island.onHover)

// ---------- flikar ----------
function nav() {
  const vis = (P.tabs || TABS.map(x => x[0])).map(k => TABS.find(x => x[0] === k)).filter(Boolean);
  const allProton = Object.values(P.slotApps || {}).every(v => v === 'proton') && (P.vpnApp || 'proton') === 'proton';
  $('nav').innerHTML = vis.map(([k, l]) => (l = k === 'proton' && !allProton ? 'Appar' : l, `<button data-t="${k}" class="${k === tab ? 'on' : ''}" title="${l}">${ic(k)}<span>${l.toUpperCase()}</span></button>`)).join('');
  // får inte alla flikar plats: först utan text på den valda, sedan tätare, sist går raden att scrolla
  navFit();
}
$('nav').onclick = e => { const b = e.target.closest('[data-t]'); if (b) show(b.dataset.t); };
// högerklick på en flik: göm den eller öppna flikinställningarna
$('nav').oncontextmenu = e => { const b = e.target.closest('[data-t]'); if (!b) return; e.preventDefault(); const k = b.dataset.t, r = b.getBoundingClientRect(), l = TABS.find(x => x[0] === k)?.[1] || k;
  let m = $('navmenu'); if (!m) { m = document.createElement('div'); m.id = 'navmenu'; m.className = 'pop'; document.getElementById('big').appendChild(m); }
  m.innerHTML = `${k === 'set' ? '' : `<button class="nmi" data-navhide="${k}">🙈 Göm ${esc(l)}</button>`}<button class="nmi" data-navset>⚙ Välj flikar…</button>`;
  m.style.left = Math.max(8, Math.min(r.left - 8, innerWidth - 190)) + 'px'; m.style.top = 'auto'; m.style.bottom = '48px'; closePops(); m.classList.add('on'); };
document.addEventListener('click', e => {
  const h = e.target.closest('[data-navhide]'); if (h) { const k = h.dataset.navhide; $('navmenu')?.classList.remove('on'); if (tab === k) show('home'); island.setPrefs({ tabs: P.tabs.filter(x => x !== k) }); return; }
  if (e.target.closest('[data-navset]')) { $('navmenu')?.classList.remove('on'); island.openSettings?.('tabs'); return; }
  if (!e.target.closest('#navmenu')) $('navmenu')?.classList.remove('on');
});
function show(t) { tab = t; setTimeout(updateTall, 0); document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.id === 't-' + t)); nav(); draw(); }

// ---------- klocka ----------
function clock() {
  const d = new Date();
  $('date').textContent = d.toLocaleDateString('sv-SE', { weekday: 'short', day: '2-digit', month: 'short' }).replace(/\./g, '').toUpperCase();
  $('time').textContent = fmtClock(d);
}

// ---------- fokus-timer ----------
let fSec = 25 * 60, fLeft = 25 * 60, fRun = null, fEnd = 0, fMode = 'free';
const MODES = { free: ['Fritt', 25, false], work: ['Jobb', 50, false], study: ['Plugg', 45, true], sleep: ['Sömn', 20, true], game: ['Spel', 90, true] };
const quiet = () => Boolean(fRun && MODES[fMode][2]);
const mmss = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = v => String(v).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(x)}` : `${p(m)}:${p(x)}`; };
let focusAcc = 0, focusLast = 0;
function fTick() { const nowT = Date.now(); if (focusLast) { focusAcc += (nowT - focusLast) / 1000; if (focusAcc >= 30) { island.stat('focus', Math.round(focusAcc)); focusAcc = 0; } } focusLast = nowT; fLeft = Math.max(0, Math.round((fEnd - Date.now()) / 1000)); if (!fLeft) { clearInterval(fRun); fRun = null; if (focusAcc > 1) island.stat('focus', Math.round(focusAcc)); focusAcc = 0; focusLast = 0; startAlarm(); } draw(); }
function fStart() { focusLast = 0; if (fRun) { if (focusAcc > 1) island.stat('focus', Math.round(focusAcc)); focusAcc = 0; clearInterval(fRun); fRun = null; } else { fEnd = Date.now() + fLeft * 1000; fRun = setInterval(fTick, 500); } draw(); }
function fSetSec(s) { s = Math.min(24 * 3600 - 1, Math.max(1, Math.round(+s || 1500))); clearInterval(fRun); fRun = null; fSec = s; fLeft = s; draw(); }
function fSet(m) { fSetSec(Math.round(+m * 60)); }

// ---------- rita ----------
const top1 = () => snap.sessions.find(s => s.status === 'waiting') || snap.sessions.find(s => s.status === 'working') || snap.sessions[0];
function draw() {
  const s = top1(), st = s ? s.status : 'idle';
  document.documentElement.style.setProperty('--glow', st === 'waiting' ? GLOW.waiting : (P.musicColor && ARTC && music && (tab === 'music' || (tab === 'home' && music.playing))) ? ARTC : (P.tabColors?.[tab] || (['home', 'claude'].includes(tab) ? P.accent : GLOW[tab])));
  // pill
  $('pr').className = 'ring ' + st; petTick(st);
  $('pt').textContent = fRun ? `Fokus ${mmss(fLeft)}` : s ? LBL[st] : 'Redo';
  $('pt').style.display = P.pill.status || fRun ? '' : 'none';
  const items = [], pi = {
    music: () => P.pill.music && music?.playing && music.title && `♪ ${esc(music.title.length > 16 ? music.title.slice(0, 15) + '…' : music.title)}`,
    lyrics: () => P.pill.lyrics && lyricLine() && `♪ ${esc(lyricLine().length > 26 ? lyricLine().slice(0, 25) + '…' : lyricLine())}`,
    mail: () => P.pill.mail && mail?.ok && `✉ ${mail.unread}`,
    clock: () => P.pill.clock && fmtClock(new Date()),
    jobs: () => P.pill.jobs && `${snap.jobsToday} jobb`,
    cpu: () => P.pill.cpu && `<span class="${SYS.cpu >= 85 ? 'hot' : ''}">CPU ${SYS.cpu}%</span>`,
    ram: () => P.pill.ram && `<span class="${SYS.ram >= 85 ? 'hot' : ''}">RAM ${SYS.ram}%</span>`,
    gpu: () => P.pill.gpu && SYS.gpu != null && `<span class="${SYS.gpu >= 85 ? 'hot' : ''}">GPU ${SYS.gpu}%</span>`,
    fivem: () => P.pill.fivem && window.FX?.set && `<span class="${FX.online ? '' : 'hot'}">${FX.online ? '🎮 ' + FX.clients + '/' + (FX.max || '?') : '🎮 nere'}</span>`,
    vpn: () => P.pill.vpn && window.VPNS && `<span class="${VPNS.on ? 'vpnon' : 'hot'}">${VPNS.on ? '🛡 VPN' : '⚠ Ingen VPN'}</span>`,
    devbat: () => P.pill.devbat && (window.DEVBAT || [])[0] && `<span class="${DEVBAT[0].level <= 15 ? 'hot' : ''}">${devIcon(DEVBAT[0])} ${DEVBAT[0].level}%</span>`,
    phonebat: () => P.pill.phonebat && window.PHONEBAT && `<span class="${PHONEBAT.level <= 15 && !PHONEBAT.plugged ? 'hot' : ''}">📱 ${PHONEBAT.level}%${PHONEBAT.plugged ? '⚡' : ''}</span>`,
    ping: () => P.pill.ping && P.netPing && window.PINGV !== undefined && (PINGV == null ? '<span class="hot">Ping –</span>' : `<span class="${PINGV > 120 ? 'hot' : ''}">${Math.round(PINGV)} ms</span>`),
    servers: () => P.pill.servers && window.SRV?.set && SRV.servers?.length && (() => { const s = SRV.servers, down = s.filter(x => x.state !== 'running').length, pl = s.reduce((a, x) => a + (x.players?.online || 0), 0);
      return `<span class="${down ? 'hot' : ''}">🖥 ${down ? down + ' nere' : pl + ' inne'}</span>`; })(),
    temp: () => P.pill.temp && window.TEMP?.ok && `<span class="${TEMP.hot ? 'hot' : ''}">🌡 ${[TEMP.cpu != null ? 'CPU ' + TEMP.cpu + '°' : '', TEMP.gpu != null ? 'GPU ' + TEMP.gpu + '°' : ''].filter(Boolean).join(' ')}</span>`,
    battery: () => P.pill.battery && BAT && `${BAT.charging ? '⚡' : ''}${Math.round(BAT.level * 100)}%` };
  const po = P.pillOrder || []; for (const k of [...po, ...Object.keys(pi).filter(k => !po.includes(k))]) { const v = pi[k]?.(); if (v) items.push(v); }
  if (P.quiet) items.unshift('<span title="Stör ej">🔕</span>'); else if (P.sound === false) items.unshift('<span title="Ljudet är av">🔇</span>');
  $('pr2').innerHTML = items.join('<span class="sep">·</span>');
  requestAnimationFrame(measure);
  if (tab === 'home') drawHome(s, st);
  if (tab === 'claude') drawClaude();
  if (tab === 'proton') {
    const vis = [['mail', 'Mail'], ['pass', 'Lösenord'], ['auth', 'Koder'], ['vpn', 'VPN']].filter(([k]) => !prot[k]?.hide);
    $('t-proton').innerHTML = vis.length ? vis.map(([k, l]) => `<div class="card pt" data-p="${k}"><span class="g" data-q="set" title="Välj program i inställningarna">${ic('gear')}</span>${ic(k)}<div><b>${esc(prot[k]?.name || 'Proton ' + l)}</b><div class="muted">${prot[k]?.app ? 'Öppnar appen' : prot[k]?.choice === 'other' ? 'Välj program' : 'Hittades inte'}</div></div></div>`).join('')
      : '<div class="chint"><b>Inga appar valda</b><div class="muted">Välj program under Inställningar → Mail, lösenord och VPN.</div></div>';
  }
  if (tab === 'focus' && !window.ALARM_VIEW) {
    $('t-focus').innerHTML = `<div class="row"><div class="modes">${Object.entries(MODES).map(([k, m]) => `<button data-mode="${k}" class="${k === fMode ? 'on' : ''}">${m[0]}</button>`).join('')}</div><span style="display:flex;gap:8px;align-items:center"><span class="muted" style="font-size:12px">${MODES[fMode][2] ? 'Tyst ö medan timern går' : 'Ön säger till när Claude behöver dig'}</span>${window.alarmBtn ? window.alarmBtn() : ''}</span></div><div class="row"><div id="clock">${mmss(fLeft)}</div><div style="display:flex;gap:8px"><button class="btn ghost" data-f="reset">Nollställ</button><button class="btn" data-f="go">${fRun ? 'Pausa' : 'Starta'}</button></div></div>
    <div class="bar"><i style="width:${100 - (fLeft / fSec) * 100}%"></i></div>
    <div class="row"><div class="chips">${[15, 25, 45, 60, 90].map(m => `<button class="chip ${m * 60 === fSec ? 'on' : ''}" data-m="${m}">${m}</button>`).join('')}
      <span class="fown"><input id="fh" type="number" min="0" max="23" value="${Math.floor(fSec / 3600)}" title="Timmar"><span class="muted mono">h</span><input id="fm" type="number" min="0" max="59" value="${Math.floor(fSec % 3600 / 60)}" title="Minuter"><span class="muted mono">m</span><input id="fs" type="number" min="0" max="59" value="${fSec % 60}" title="Sekunder"><span class="muted mono">s</span></span></div><span class="muted mono">${fRun ? 'Klar ' + new Date(fEnd).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }) : ''}</span></div>`;
  }
  drawAfter();
}
function drawAfter() { try { drawExtra(); } catch (e) { console.error(e); } }
async function drawSet() {
  const h = await island.hooksState();
  $('t-set').innerHTML = `<div class="card set"><div><b>Claude Code-hooks</b><div class="muted">${h.installed ? 'Kopplad' : 'Inte kopplad'} · ${esc(h.file)}</div></div><button class="btn ${h.installed ? 'ghost' : ''}" data-s="hooks">${h.installed ? 'Koppla från' : 'Koppla'}</button></div>
  <div class="card set"><div><b>Alla inställningar</b><div class="muted">Välj vad ön visar, färg, placering, Proton och mer.</div></div><button class="btn" data-s="open">Öppna</button></div>
  <div class="card set"><div><b>Visa / dölj ön</b><div class="muted mono">Ctrl + Alt + C</div></div><button class="btn ghost" data-s="pin">${pinned ? 'Lossa' : 'Håll öppen'}</button></div>
  <div class="card set"><div><b>Avsluta Claude Island</b><div class="muted">Hookarna ligger kvar men gör inget när appen är stängd.</div></div><button class="btn ghost" data-s="quit">Avsluta</button></div>`;
  $('t-set').dataset.inst = h.installed ? '1' : '';
}
function peek() { if (!P.peek || quiet()) return; clearTimeout(peekTimer); setSmall(false); peekTimer = setTimeout(() => { if (!document.querySelector(':hover')) setSmall(true); }, 4500); }

// ---------- klick ----------
document.addEventListener('click', async e => {
  const t = e.target;
  const go = !t.closest('[data-mc],[data-f],[data-app]') && t.closest('[data-go]'); if (go) return show(go.dataset.go);
  const g = t.closest('[data-g]'); if (g) { e.stopPropagation(); const k = g.dataset.g; prot[k]?.chosen ? await island.proton.clear(k) : await island.proton.pick(k); prot = await island.proton.state(); return draw(); }
  const p = t.closest('[data-p]'); if (p) { const r = await island.proton.open(p.dataset.p); if (!r.ok) { const el = p.querySelector('.muted'); if (el) el.textContent = r.error === 'not-found' ? 'Hittades inte · klicka ⚙ och välj appen' : 'Kunde inte öppna'; } return; }
  const f = t.closest('[data-f]'); if (f) return f.dataset.f === 'go' ? fStart() : fSetSec(fSec);
  const m = t.closest('[data-m]'); if (m) return fSet(+m.dataset.m);
  const md = t.closest('[data-mode]'); if (md) { fMode = md.dataset.mode; return fSet(MODES[fMode][1]); }
  const s = t.closest('[data-s]');
  if (s) { const k = s.dataset.s;
    if (k === 'hooks') { $('t-set').dataset.inst ? await island.remove() : await island.install(); }
    if (k === 'pin') { pinned = pinned ? '' : 'pin'; setSmall(!pinned); }
    if (k === 'quit') return island.close();
    if (k === 'open') return island.openSettings();
    drawSet(); }
});

// ---------- bredd på ihopfälld ö ----------
function measure() {
  const l = document.querySelector('#pill .l'), r = $('pr2');
  const w = l.scrollWidth + (r.textContent ? r.scrollWidth + 14 : 0) + 30;
  document.documentElement.style.setProperty('--pw', Math.round(w) + 'px');
  island.pillWidth(w);
}

// ---------- CPU / RAM ----------
async function sys() { try { SYS = await island.sys(); if (small) draw(); } catch {} }
sys(); setInterval(sys, 2000);

// ---------- start ----------
(async () => {
  prot = await island.proton.state();
  P = await island.prefs(); island.onPrefs(p => { P = p; draw(); }); island.onPrefs(async () => { prot = await island.proton.state(); draw(); });
  const open = await island.startOpen();
  if (open) { pinned = open; small = true; setSmall(false); tab = TABS.some(x => x[0] === open) ? open : 'home'; }
  clock(); setInterval(clock, 10000);
  snap = await island.snapshot(); show(tab); drawSet();
  let last = '';
  island.onSnapshot(x => { snap = x; const s = top1(), key = s ? s.id + s.status : ''; if (s?.status === 'waiting' && key !== last) peek(); last = key; draw(); });
  setInterval(() => island.snapshot().then(x => { snap = x; draw(); }), 15000);
})();

// ================= fack, klipp, anteckningar, kalender, musik =================
let D = { notes: [], events: [], tray: [] }, trayInfo = [], clips = [], noteId = '', music = null, mail = null;
const kb = b => b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : b > 1e3 ? Math.round(b / 1e3) + ' kB' : b + ' B';
const ext = nm => (nm.includes('.') ? nm.split('.').pop() : 'fil').slice(0, 4).toUpperCase();
const fmtT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function drawExtra() {
  if (tab === 'tray') {
    $('t-tray').innerHTML = `<div class="drop" id="dz">${ic('tray')}<b style="color:#fff">Släpp filer här</b>Ligger kvar tills du drar ut dem</div>
    <div class="list">${trayInfo.length ? trayInfo.map(f => `<div class="item" draggable="true" data-drag="${esc(f.path)}" title="${esc(f.path)}"><span class="tag">${f.dir ? 'MAPP' : esc(ext(f.name))}</span><div class="nm ell">${esc(f.name)}<div class="muted mono" style="font-size:11px">${f.dir ? 'mapp' : kb(f.size)}</div></div><span class="x" data-topen="${esc(f.path)}" title="Öppna">↗</span><span class="x" data-tshow="${esc(f.path)}" title="Visa i mappen">⋯</span><span class="x" data-tdel="${esc(f.path)}" title="Ta bort ur facket">✕</span></div>`).join('')
      : '<div class="muted" style="margin:auto">Facket är tomt. Dra filer hit från Utforskaren, eller dra ut dem till en annan app.</div>'}</div>`;
  }
  if (tab === 'clips') {
    $('t-clips').innerHTML = !P.clips ? `<div class="empty"><b>Urklippshistorik är avstängd</b><div class="muted">Den sparas bara i minnet och försvinner när appen stängs. Den är avstängd från början så att lösenord du kopierar inte hamnar här.</div><div style="margin-top:10px"><button class="btn" data-clipon>Slå på</button></div></div>`
      : clips.length ? clips.map((c, i) => `<div class="item" data-clip="${i}" style="cursor:pointer"><span class="tag">TEXT</span><div class="nm ell">${esc(c.text.replace(/\s+/g, ' '))}</div><span class="muted mono" style="font-size:11px">${ago(c.at)}</span></div>`).join('') + '<div><span class="lnk" data-clipclear>Rensa historiken</span> · <span class="lnk" data-clipoff style="color:#8b8b95">Stäng av</span></div>'
      : '<div class="empty muted">Kopiera något så hamnar det här. Klicka på en rad för att kopiera den igen.</div>';
  }
  if (tab === 'notes') {
    const cur = D.notes.find(x => x.id === noteId) || D.notes[0]; noteId = cur?.id || '';
    const ta = document.activeElement?.id === 'nt';
    if (ta) { $('t-notes').querySelector('.nlist').innerHTML = noteList(cur); return; }
    $('t-notes').innerHTML = `<div class="nlist">${noteList(cur)}</div><textarea id="nt" placeholder="Skriv en anteckning…">${esc(cur?.text || '')}</textarea>`;
  }
  if (tab === 'cal') {
    const now = new Date(), y = now.getFullYear(), mo = now.getMonth(), first = (new Date(y, mo, 1).getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate();
    const ALL = [...D.events, ...ICS].sort((a, b) => a.at - b.at);
    const evDays = new Set(ALL.filter(e => { const d = new Date(e.at); return d.getFullYear() === y && d.getMonth() === mo; }).map(e => new Date(e.at).getDate()));
    let g = ['M', 'T', 'O', 'T', 'F', 'L', 'S'].map(x => `<span class="wd">${x}</span>`).join('');
    for (let i = 0; i < first; i++) g += '<span class="o">·</span>';
    for (let d = 1; d <= days; d++) g += `<span class="${d === now.getDate() ? 'td' : ''} ${evDays.has(d) ? 'ev' : ''}">${d}</span>`;
    const up = ALL.filter(e => e.at > Date.now() - 3600e3).slice(0, P.calBig !== false ? 30 : 6);
    if (document.activeElement?.closest?.('#t-cal')) return;
    $('t-cal').innerHTML = `<div class="month"><div class="mh"><span>${now.toLocaleDateString('sv-SE', { month: 'long' }).toUpperCase()}</span><span>${y}</span></div><div class="grid">${g}</div></div>
    <div class="evs"><div style="flex:1;overflow:auto;display:flex;flex-direction:column;gap:4px">${up.length ? up.map(e => { const dd = new Date(e.at), tdy = new Date(), tmw = new Date(Date.now() + 86400e3), same = (a, b) => a.toDateString() === b.toDateString(); return `<div class="item cev" style="cursor:default"><span class="tag" style="width:74px">${same(dd, tdy) ? 'IDAG' : same(dd, tmw) ? 'IMORGON' : dd.toLocaleDateString('sv-SE', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '').toUpperCase()}</span><span class="ctime mono">${e.allDay ? 'heldag' : fmtClock(dd)}</span><div class="nm ell" title="${esc(e.title)}"><b>${esc(e.title)}</b></div>${e.ext ? (e.src === 'google' ? '<span class="tag" style="width:auto;color:#4c8bf5">GOOGLE</span>' : '<span class="tag" style="width:auto;color:#7a5cff">PROTON</span>') : `<span class="x" data-edel="${e.id}">✕</span>`}</div>`; }).join('') : '<div class="muted" style="padding:6px 2px">Inga kommande händelser.</div>'}</div>
    <div class="add"><input type="text" id="et" placeholder="Ny händelse" maxlength="120"><input type="datetime-local" id="ed"><button class="btn sm" data-eadd>Lägg till</button></div></div>`;
    const d0 = new Date(Date.now() + 3600e3); d0.setMinutes(0, 0, 0); $('ed').value = new Date(d0 - d0.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  }
  if (tab === 'music') drawMusic();
  if (tab === 'apps') drawApps();
  if (tab === 'pet') drawPetTab();
  if (tab === 'games' && !ISLAND_GAMES.playing() && !$('t-games').querySelector('.gmenu2,.gtop')) ISLAND_GAMES.menu($('t-games'));
  if (tab === 'proton') drawProtonCounts();
}
const noteList = cur => `<div class="item" data-nnew style="justify-content:center">${ic('plus')} Ny</div>` + D.notes.map(x => `<div class="item ${x.id === cur?.id ? 'on' : ''}" data-note="${x.id}"><div class="nm ell">${esc(x.text.split('\n')[0] || 'Tom anteckning')}<div class="muted mono" style="font-size:10.5px">${ago(x.at)} sedan</div></div><span class="x" data-ndel="${x.id}">✕</span></div>`).join('');
let noteTimer = null;
document.addEventListener('input', e => {
  if (e.target.id !== 'nt') return;
  clearTimeout(noteTimer); const text = e.target.value;
  noteTimer = setTimeout(async () => {
    let notes = D.notes.slice(); const i = notes.findIndex(x => x.id === noteId);
    if (i < 0) { noteId = String(Date.now()); notes.unshift({ id: noteId, text, at: Date.now() }); } else notes[i] = { ...notes[i], text, at: Date.now() };
    D = await island.setData('notes', notes); drawExtra();
  }, 400);
});
// drag & drop till facket
const anyFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
document.addEventListener('dragenter', e => { if (!anyFiles(e)) return; setSmall(false); if (tab === 'claude') { document.body.classList.add('cdrop'); return; } if (tab !== 'tray') show('tray'); $('dz')?.classList.add('hot'); });
document.addEventListener('dragover', e => { if (anyFiles(e)) e.preventDefault(); });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) { $('dz')?.classList.remove('hot'); document.body.classList.remove('cdrop'); } });
document.addEventListener('drop', async e => {
  if (!anyFiles(e)) return; e.preventDefault(); document.body.classList.remove('cdrop');
  const paths = [...e.dataTransfer.files].map(f => island.pathOf(f)).filter(Boolean);
  if (tab === 'claude') { if (paths[0]) chatAttachFile(paths[0]); return; }
  if (paths.length) { D = await island.setData('tray', [...new Set([...paths, ...D.tray])]); trayInfo = await island.tray.info(); drawExtra(); }
});
document.addEventListener('dragstart', e => { const d = e.target.closest?.('[data-drag]'); if (d) { e.preventDefault(); island.tray.drag(d.dataset.drag); } });
document.addEventListener('click', async e => {
  const t = e.target, a = (k) => t.closest(`[data-${k}]`);
  let x;
  if ((x = a('topen'))) return island.tray.open(x.dataset.topen);
  if ((x = a('tshow'))) return island.tray.show(x.dataset.tshow);
  if ((x = a('tdel'))) { D = await island.setData('tray', D.tray.filter(p => p !== x.dataset.tdel)); trayInfo = await island.tray.info(); return drawExtra(); }
  if (a('clipon')) return island.setPrefs({ clips: true });
  if (a('clipoff')) { await island.setPrefs({ clips: false }); clips = []; return drawExtra(); }
  if (a('clipclear')) { clips = await island.clips.clear(); return drawExtra(); }
  if ((x = a('clip'))) { await island.clips.copy(+x.dataset.clip); x.style.background = 'rgba(75,227,155,.18)'; return; }
  if ((x = a('ndel'))) { e.stopPropagation(); D = await island.setData('notes', D.notes.filter(n => n.id !== x.dataset.ndel)); return drawExtra(); }
  if (a('nnew')) { noteId = String(Date.now()); D = await island.setData('notes', [{ id: noteId, text: '', at: Date.now() }, ...D.notes]); drawExtra(); return $('nt')?.focus({ preventScroll: true }); }
  if ((x = a('note'))) { noteId = x.dataset.note; document.activeElement?.blur(); return drawExtra(); }
  if ((x = a('edel'))) { D = await island.setData('events', D.events.filter(n => n.id !== x.dataset.edel)); document.activeElement?.blur(); return drawExtra(); }
  if (a('eadd')) { const title = $('et').value.trim(), at = new Date($('ed').value).getTime(); if (!title || !at) return; D = await island.setData('events', [...D.events, { id: String(Date.now()), title, at }]); document.activeElement?.blur(); return drawExtra(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'et') document.querySelector('[data-eadd]')?.click(); });
(async () => {
  D = await island.data(); trayInfo = await island.tray.info(); clips = await island.clips.get();
  island.onData(async d => { D = d; trayInfo = await island.tray.info(); drawExtra(); });
  island.clips.on(c => { clips = c; if (tab === 'clips') drawExtra(); });
  setInterval(() => { if (tab === 'cal') drawExtra(); }, 60000);
  drawExtra();
})();

// ================= musik + mail =================
const SVG = { prev: '<svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14l-10-7z"/></svg>', next: '<svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l10-7z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>' };
const musicPos = () => !music ? 0 : Math.min(music.dur || 0, (music.pos || 0) + (music.playing ? (Date.now() - (music.upd || music.at)) / 1000 : 0));
function drawMusic() {
  if (!music) { $('t-music').innerHTML = `<div class="art">${ic('music')}</div><div class="mus"><div class="tt">Inget spelas</div><div class="muted">Starta musik i Spotify, YouTube i webbläsaren eller någon annan app så syns den här. (Fungerar på Windows.)</div></div>`; return; }
  const pos = musicPos(), dur = music.dur || 0;
  $('t-music').innerHTML = `<div class="art" style="${music.art ? `background-image:url(${artUrl(music.art)})` : ''}">${music.art ? '' : ic('music')}</div>
  <div class="mus"><div class="tt ell" data-copysong title="Klicka för att kopiera artist och låt">${esc(music.title || 'Okänd låt')}</div><div class="ar ell">${esc(music.artist || '')}${music.album ? ` <span class="muted">· ${esc(music.album)}</span>` : ''}</div>${P.lyrics ? `<div class="lyr ell ${lyricLine() ? '' : 'dim'}">${esc(lyricLine() || (LYR.loading ? 'Hämtar låttext…' : LYR.none ? 'Ingen låttext hittades' : ''))}</div>` : ''}
  ${dur ? `<div class="prog"><span>${fmtT(pos)}</span><div class="bar"><i style="width:${(pos / dur) * 100}%"></i></div><span>-${fmtT(Math.max(0, dur - pos))}</span></div>` : ''}
  <div class="ctl"><button data-mc="prev" title="Föregående">${SVG.prev}</button><button class="pp" data-mc="toggle" title="Spela/pausa">${music.playing ? SVG.pause : SVG.play}</button><button data-mc="next" title="Nästa">${SVG.next}</button>
  <span class="muted mono" style="font-size:11px;margin-left:auto">${esc((music.app || '').split('!').pop().split('.')[0])}</span></div></div>`;
}
function drawProtonCounts() {
  const el = document.querySelector('[data-p="mail"] .muted'); if (!el) return;
  if (mail?.set && mail.ok) el.outerHTML = `<div class="cnt">${mail.unread}</div><div class="muted">olästa i inkorgen</div>`;
  else if (mail?.set) el.textContent = mail.error === 'bridge-off' ? 'Starta Proton Mail Bridge' : 'Kunde inte läsa antal';
}
document.addEventListener('click', async e => { const b = e.target.closest('[data-mc]'); if (b) { music = await island.music.cmd(b.dataset.mc); drawExtra(); draw(); } });
(async () => {
  music = await island.music.get(); mail = await island.mail.get();
  island.music.on(x => { music = x; if (tab === 'music' || tab === 'home' || small) { draw(); } });
  island.mail.on(x => { mail = x; draw(); });
  setInterval(() => { if (tab === 'music' && music?.playing && !small) drawMusic(); }, 1000);
  draw();
})();

// ================= utseende, ljud, konfetti, låttext, väder, meny =================
ICON.wifi = '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.2" r="1"/>';
let BAT = null, ARTC = '', LYR = { key: '', lines: [], none: false, loading: false }, ICS = [], WX = null, artKey = '';
function fmtClock(d) { const h12 = P.clock === '12' || (P.clock === 'auto' && /AM|PM/i.test(new Date(2000, 0, 1, 15).toLocaleTimeString())); return d.toLocaleTimeString(h12 ? 'en-US' : 'sv-SE', { hour: '2-digit', minute: '2-digit', hour12: h12 }); }
function applyLook() {
  const z = (P.scale || 100) / 100, R = document.documentElement.style;
  document.body.style.zoom = z;
  const BW = Math.max(P.width || 600, TALL?.w || 0), BH = Math.max(P.height || 236, TALL?.h || 0);
  R.setProperty('--bw', (BW / z).toFixed(1) + 'px'); R.setProperty('--bh', (BH / z).toFixed(1) + 'px');
  R.setProperty('--ph', (P.pillH || 28) + 'px'); R.setProperty('--clk', (P.clockSize || 96) + 'px'); R.setProperty('--crad', (P.cardRadius ?? 16) + 'px');
  R.setProperty('--glowA', String((P.glow ?? 55) / 100)); R.setProperty('--txt', P.textColor || '#f2f2f5');
  const a = Math.round((1 - (P.glass || 0) / 100) * 100), mix = c => `color-mix(in srgb, ${c} ${a}%, transparent)`;
  R.setProperty('--isl-bg', P.bgMode === 'gradient' ? `linear-gradient(160deg, ${mix(P.bg || '#000')}, ${mix(P.bg2 || '#1a1030')})` : mix(P.bg || '#000'));
  document.body.classList.toggle('noline', P.hideLine === false); document.documentElement.style.setProperty('--ghostA', String((P.ghostOpacity || 30) / 100));
  document.body.classList.toggle('nav-small', P.navSize === 'small'); document.body.classList.toggle('nav-large', P.navSize === 'large');
  document.body.classList.toggle('pos-left', P.pos === 'left'); document.body.classList.toggle('pos-right', P.pos === 'right'); document.body.classList.toggle('float', P.style === 'floating');
  document.documentElement.style.setProperty('--alpha', String(1 - (P.glass || 0) / 100));
  document.documentElement.style.setProperty('--dur', P.speed === 'normal' ? '.55s' : '.4s');
  requestAnimationFrame(measure);
}
// skivomslagets färg
function artColor() {
  const key = music?.art ? music.title + music.artist : ''; if (key === artKey) return; artKey = key; ARTC = '';
  if (!key) return;
  const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 24, 24);
    const d = g.getImageData(0, 0, 24, 24).data; let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); const w = (mx - mn) + 10; r += d[i] * w; gg += d[i + 1] * w; b += d[i + 2] * w; n += w; }
    ARTC = `rgb(${Math.round(r / n)},${Math.round(gg / n)},${Math.round(b / n)})`; draw(); };
  img.src = artUrl(music.art);
}
// låttext (LRC)
async function loadLyrics() {
  const key = music ? music.title + '|' + music.artist : ''; if (!P.lyrics || key === LYR.key) return;
  LYR = { key, lines: [], none: false, loading: Boolean(key) }; if (!key) return;
  const r = await island.lyrics({ title: music.title, artist: music.artist, dur: music.dur });
  if (LYR.key !== key) return;
  const lines = []; for (const l of String(r?.synced || '').split('\n')) { const m = /^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/.exec(l.trim()); if (m) lines.push({ t: +m[1] * 60 + +m[2], text: m[3].trim() }); }
  LYR = { key, lines, none: !lines.length, loading: false }; draw(); if (tab === 'music') drawMusic();
}
function lyricLine() { if (!P.lyrics || !LYR.lines.length || !music) return ''; const p = musicPos(); let cur = ''; for (const l of LYR.lines) { if (l.t <= p + 0.3) cur = l.text; else break; } return cur; }
// ljud (genereras här, inga filer)
let actx = null;
function sound(kind) {
  if (kind !== 'alarm' && (!P.sound || !P.volume)) return;
  try { actx = actx || new AudioContext(); if (actx.state !== 'running') actx.resume(); } catch { return; }
  const notes = { done: [660, 880], ask: [880, 740, 880], error: [300, 220], alarm: [880, 1175, 880, 1175] }[kind] || [660];
  const wave = { classic: 'sine', '8bit': 'square', soft: 'triangle', bells: 'sine' }[P.pack] || 'sine';
  const vol = ((kind === 'alarm' && !P.volume ? 60 : P.volume) / 100) * (P.pack === '8bit' ? 0.06 : 0.18);
  notes.forEach((f, i) => { const t = actx.currentTime + i * 0.13, o = actx.createOscillator(), g = actx.createGain(); o.type = wave; o.frequency.value = P.pack === 'soft' ? f * 0.75 : f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + (P.pack === 'bells' ? 0.9 : 0.22));
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1); });
}
// konfetti
function confetti() { if (P.confetti && !document.body.classList.contains('lite')) island.confetti(); }
// meny + nätverk
function closePops() { $('menu').classList.remove('on'); $('netp').classList.remove('on'); $('mixp')?.classList.remove('on'); $('navmenu')?.classList.remove('on'); }
const QI = { lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/><path d="M4 4l16 16"/>', mute: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>', pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', set: ICON.set, pin: '<path d="M9 4h6l-1 5 3 3H7l3-3zM12 12v8"/>', fold: '<path d="M6 15l6-6 6 6"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', re: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>', off: '<path d="M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0"/>' };
const qi = k => `<svg class="i" viewBox="0 0 24 24">${QI[k]}</svg>`;
$('menub').onclick = async e => { e.stopPropagation(); const on = $('menu').classList.contains('on'); closePops(); if (on) return; const h = await island.hooksState();
  $('menu').innerHTML = `<div class="qgrid"><button class="q" data-q="set">${qi('set')}Inställningar</button><button class="q" data-q="pin">${qi('pin')}${pinned ? 'Lossa' : 'Håll öppen'}</button><button class="q" data-q="cust">${qi('pen')}Anpassa</button><button class="q" data-q="snap">📷<span>Skärmdump</span></button>
  <button class="q ${P.quiet ? 'onq' : ''}" data-q="quiet">${qi('bell')}${P.quiet ? 'Stör ej på ✓' : 'Stör ej'}</button><button class="q ${P.sound === false ? 'onq' : ''}" data-q="mute">${qi('mute')}${P.sound === false ? 'Ljudet är av ✓' : 'Stäng av ljud'}</button><button class="q" data-q="hooks">${qi('link')}${h.installed ? 'Koppla från' : 'Koppla Claude'}</button><button class="q ${P.autostart ? 'onq' : ''}" data-q="auto">${qi('re')}${P.autostart ? 'Startar med Windows ✓' : 'Starta med Windows'}</button><button class="q" data-q="lock">${qi('lock')}Lås datorn</button><button class="q red" data-q="quit">${qi('off')}Avsluta</button></div>`;
  $('menu').classList.add('on'); };
$('netb').onclick = async e => { e.stopPropagation(); const on = $('netp').classList.contains('on'); closePops(); if (on) return; const w = await island.net.wifi();
  $('netp').innerHTML = `<div class="nrow">${ic('wifi')}<div class="t"><b>Wi-Fi</b><small>${!w.supported ? 'Bara på Windows' : w.connected ? `${esc(w.ssid)} · ${w.signal}%` : w.none ? 'Ingen Wi-Fi-adapter' : 'Inte ansluten'}</small></div></div>
  <div class="nlink" data-nset="wifi"><span>Wi-Fi-nätverk</span><span>›</span></div><div class="nlink" data-nset="bt"><span>Bluetooth-enheter</span><span>›</span></div><div class="nlink" data-nset="sound"><span>Ljud och volym</span><span>›</span></div>`;
  $('netp').classList.add('on'); };
document.addEventListener('click', async e => {
  const q = e.target.closest('[data-q]'), ns = e.target.closest('[data-nset]');
  if (ns) { closePops(); return island.net.settings(ns.dataset.nset); }
  if (!q) { if (!e.target.closest('.pop')) closePops(); return; }
  closePops(); const k = q.dataset.q;
  if (k === 'set') island.openSettings(q.dataset.sp || undefined);
  if (k === 'pin') { pinned = pinned ? '' : 'pin'; setSmall(!pinned); drawSet(); }
  if (k === 'fold') { pinned = ''; setSmall(true); }
  if (k === 'cust') setCust(true);
  if (k === 'snap') { pinned = ''; setSmall(true); island.snap.start(); }
  if (k === 'hooks') { const h = await island.hooksState(); h.installed ? await island.remove() : await island.install(); drawSet(); }
  if (k === 're') island.restart();
  if (k === 'auto') await island.autostart.set(!P.autostart);
  if (k === 'quiet') { await island.setPrefs({ quiet: !P.quiet }); if (P.quiet) { bubQ = []; if (bubCur) nextBubble(); } }
  if (k === 'mute') await island.setPrefs({ sound: P.sound === false });
  if (k === 'lock') { closePops(); island.lockPc(); }
  if (k === 'quit') island.close();
});
function drawWx() { $('wx').textContent = WX && !WX.error ? `${wxIcon(WX.code, WX.day)} ${WX.temp}°` : ''; $('wx').title = WX?.city ? `${WX.city} · ${WX.min}° / ${WX.max}°` : ''; }
const wxIcon = (c, day) => c === 0 ? (day ? '☀' : '☾') : c <= 3 ? '⛅' : c <= 48 ? '🌫' : c <= 67 ? '🌧' : c <= 77 ? '❄' : c <= 82 ? '🌦' : '⛈';
(async () => {
  P = await island.prefs(); applyLook(); island.onPrefs(p => { const lyrOn = !P.lyrics && p.lyrics; P = p; applyLook(); if (lyrOn) { LYR.key = ''; loadLyrics(); } clock(); draw(); });
  try { const b = await navigator.getBattery?.(); if (b) { const up = () => { BAT = { level: b.level, charging: b.charging }; }; up(); b.onlevelchange = b.onchargingchange = () => { up(); draw(); }; } } catch {}
  ICS = (await island.ics.get()).events || []; island.ics.on(x => { ICS = x.events || []; if (tab === 'cal') drawExtra(); });
  WX = await island.weather.get(); drawWx(); island.weather.on(w => { WX = w; drawWx(); });
  island.onGoto(t => { setSmall(false); show(TABS.some(x => x[0] === t) ? t : 'home'); clearTimeout(peekTimer); peekTimer = setTimeout(() => { if (!document.querySelector(':hover') && !pinned) setSmall(true); }, 4000); });
  island.music.on(() => { artColor(); loadLyrics(); });
  artColor(); loadLyrics();
  setInterval(() => { if (P.lyrics && music?.playing) { if (P.pill.lyrics && small) draw(); else if (tab === 'music' && !small) drawMusic(); } }, 500);
  let lastJobs = null, lastWait = '';
  island.onSnapshot(x => {
    if (lastJobs !== null && x.jobsToday > lastJobs) { sound('done'); if (!quiet()) { peek(); setTimeout(confetti, 150); } }
    lastJobs = x.jobsToday;
    const w = x.sessions.find(s => s.status === 'waiting'); const wk = w ? w.id + w.updated : '';
    if (w && wk !== lastWait && !lastWait.startsWith(w.id)) sound('ask'); lastWait = w ? w.id + w.updated : '';
  });
  lastJobs = snap.jobsToday;
})();

// ================= hemvyer + anpassa =================
const FONTS = { display: '"Segoe UI Variable Display","Segoe UI",Inter,sans-serif', mono: '"Cascadia Mono",Consolas,"DejaVu Sans Mono",monospace', rounded: '"Arial Rounded MT Bold",Nunito,"Segoe UI Variable Display",sans-serif', serif: 'Georgia,"Times New Roman",serif', condensed: 'Bahnschrift,"Arial Narrow","DejaVu Sans Condensed",sans-serif' };
const UIF = { segoe: '"Segoe UI Variable Display","Segoe UI",Inter,system-ui,sans-serif', mono: '"Cascadia Mono",Consolas,monospace', serif: 'Georgia,serif' };
const CARD_NAMES = { claude: 'Claude Code', music: 'Musik', focus: 'Fokus', mail: 'Proton Mail', next: 'Nästa händelse', weather: 'Väder', system: 'Dator', proton: 'Proton' };
function cardData(k, s, st) {
  if (k.startsWith('app:')) { const a = (P.apps || []).find(x => x.id === k.slice(4)); if (!a) return null; return { k: 'APP', v: (a.name[0] || '?').toUpperCase(), s: a.name, big: a.name, sub: 'Klicka för att starta', launch: a.id, icon: APPICONS?.[a.id] || '', p: 0, c: P.accent }; }
  const nx = [...(D?.events || []), ...(ICS || [])].filter(e => e.at > Date.now()).sort((a, b) => a.at - b.at)[0];
  switch (k) {
    case 'claude': return { k: 'CLAUDE', v: String(snap.jobsToday), s: s ? LBL[st] : 'jobb idag', big: s ? LBL[st] : 'Ingen session', sub: s ? s.last || s.cwd : 'Starta Claude Code', go: 'claude', p: Math.min(1, snap.jobsToday / 10), c: { waiting: '#ff5d73', working: '#ffb547', done: '#4be39b' }[st] || P.accent };
    case 'music': return music ? { k: music.playing ? 'SPELAS' : 'PAUSAD', v: '♪', s: music.title, big: music.title, sub: music.artist, go: 'music', p: music.dur ? musicPos() / music.dur : 0, c: ARTC || '#e0457b', art: music.art }
      : { k: 'MUSIK', v: '–', s: 'Inget spelas', big: 'Inget spelas', sub: 'Starta musik', go: 'music', p: 0, c: '#e0457b' };
    case 'focus': return { k: 'FOKUS', v: mmss(fLeft), s: fRun ? MODES[fMode][0] + ' pågår' : 'Redo', big: mmss(fLeft), sub: fRun ? 'Pågår' : 'Redo', go: 'focus', p: fRun ? 1 - fLeft / fSec : 0, c: '#7a5cff', mono: true };
    case 'mail': return { k: 'MAIL', v: mail?.ok ? String(mail.unread) : '–', s: mail?.ok ? 'olästa' : mail?.set ? 'Bridge av' : 'Inte kopplad', big: mail?.ok ? `${mail.unread} olästa` : 'Proton Mail', sub: mail?.ok ? 'i inkorgen' : 'Koppla i inställningar', go: 'proton', p: mail?.ok ? Math.min(1, mail.unread / 50) : 0, c: '#6d4aff' };
    case 'next': return nx ? { k: 'NÄSTA', v: fmtClock(new Date(nx.at)), s: nx.title, big: nx.title, sub: new Date(nx.at).toLocaleDateString('sv-SE', { weekday: 'short', day: 'numeric', month: 'short' }) + ' ' + fmtClock(new Date(nx.at)), go: 'cal', p: Math.max(0, 1 - (nx.at - Date.now()) / 864e5), c: '#2f8cff', mono: true }
      : { k: 'KALENDER', v: '–', s: 'Inget inbokat', big: 'Inget inbokat', sub: 'Lägg till en händelse', go: 'cal', p: 0, c: '#2f8cff' };
    case 'weather': return WX && !WX.error ? { k: 'VÄDER', v: `${WX.temp}°`, s: WX.city, big: `${wxIcon(WX.code, WX.day)} ${WX.temp}°`, sub: `${WX.city} · ${WX.min}°/${WX.max}°`, go: 'home', p: Math.min(1, Math.max(0, (WX.temp + 20) / 55)), c: '#e8b22d', mono: true }
      : { k: 'VÄDER', v: '–', s: 'Av', big: 'Väder av', sub: 'Slå på i inställningar', go: 'home', p: 0, c: '#e8b22d' };
    case 'system': return { k: 'DATOR', v: `${SYS.cpu}%`, s: `RAM ${SYS.ram}%`, big: `CPU ${SYS.cpu}%`, sub: `RAM ${SYS.ram}%${SYS.gpu != null ? ` · GPU ${SYS.gpu}%` : ''}`, go: 'home', p: SYS.cpu / 100, c: SYS.cpu > 85 ? '#ff5d73' : '#19b37a', mono: true };
    default: return { k: 'PROTON', v: '🛡', s: 'Mail · Pass · VPN', big: 'Mail · Pass · VPN', sub: 'Ett klick bort', go: 'proton', p: 0, c: '#6d4aff' };
  }
}
function clockStyle() { const g = P.clockGrad ? P.clockGrad.split(',') : null;
  return `font-family:${(FONTS[P.clockFont] || FONTS.display).replace(/"/g, "'")};font-weight:${P.clockWeight || 800};${g ? `background-image:linear-gradient(90deg,${g[0]},${g[1]});-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent` : `color:${P.clockColor || '#fff'}`}`; }
function drawHome(s, st) {
  const el = $('t-home'), cards = (P.cards || ['claude', 'music', 'mail']).map(k => cardData(k, s, st)).filter(Boolean);
  const dockApps = P.homeDock ? (P.apps || []).filter(a => a.dock && !(P.cards || []).includes('app:' + a.id)).slice(0, 6) : [];
  const dock = dockApps.length ? `<div class="dock">${dockApps.map(a => `<div class="dk" data-app="${esc(a.id)}" title="${esc(a.name)}">${APPICONS?.[a.id] ? `<img src="${APPICONS[a.id]}">` : `<span>${esc((a.name[0] || '?').toUpperCase())}</span>`}</div>`).join('')}</div>` : '';
  const goAttr = c => c.launch ? `data-app="${esc(c.launch)}"` : `data-go="${c.go}"`;
  const mark = c => c.icon ? `<img src="${c.icon}" style="width:26px;height:26px;border-radius:7px;flex:none">` : c.launch ? `<span class="av2">${esc(c.v)}</span>` : c.art ? `<span style="width:28px;height:28px;border-radius:7px;flex:none;background:center/cover url(${artUrl(c.art)})"></span>` : `<i class="ring" style="--c:${c.c};animation:none"></i>`;
  el.className = 'tab lay-' + (P.home || 'cards') + (tab === 'home' ? ' on' : '');
  if (P.home === 'widgets') { el.style.gridTemplateRows = `repeat(${P.widgetRows === 2 ? 2 : 1}, minmax(0,1fr))`; el.innerHTML = (P.widgets || []).map(w => widgetHtml(w, s, st)).join(''); return; }
  el.style.gridTemplateRows = '';
  if (P.home === 'clock') {
    el.innerHTML = `<div class="bigclock" style="${clockStyle()}">${fmtClock(new Date()).replace(/ ?[AP]M/i, '')}</div>
    <div class="hrow"><div class="chips2">${cards.map(c => `<div class="chip2" ${goAttr(c)}>${mark(c)}<div class="ell" style="min-width:0"><b class="${c.mono ? 'mono' : ''}">${esc(c.big)}</b><small class="ell">${esc(c.sub)}</small></div></div>`).join('')}</div>${dock}</div>`;
  } else if (P.home === 'dials') {
    el.innerHTML = cards.slice(0, 3).map(c => `<div class="dial" ${goAttr(c)} style="--p:${c.p.toFixed(3)};--c:${c.c}"><div class="in"><div class="k">${c.k}</div><div class="v">${c.icon ? `<img src="${c.icon}" style="width:30px;height:30px">` : esc(c.v)}</div><div class="s ell">${esc(c.s)}</div></div></div>`).join('') + (dock ? `<div style="display:flex;flex-direction:column;gap:6px">${dock}</div>` : '');
  } else {
    el.innerHTML = `<div class="who"><i class="ring big-ring ${st}"></i><div class="n">${snap.jobsToday}</div><small>JOBB IDAG</small></div>
    <div class="cards" style="grid-template-columns:repeat(${Math.min(4, cards.length)},1fr)">${cards.slice(0, 4).map(c => `<div class="card" ${goAttr(c)}><div class="k" style="display:flex;justify-content:space-between;align-items:center">${c.k}${c.launch ? mark(c) : ''}</div><div><div class="v ell ${c.mono ? 'mono' : ''}">${esc(c.big)}</div><div class="muted ell">${esc(c.sub)}</div></div></div>`).join('')}</div>${dock ? `<div style="display:flex;flex-direction:column;gap:6px">${dock}</div>` : ''}`;
  }
}
// anpassa direkt i ön
const CLR = ['#ffffff', '#ffc2d4', '#ff6b81', '#ffa94d', '#ffd43b', '#69db7c', '#66d9e8', '#91a7ff', '#d0bfff'];
const GRADS = ['#ff6b81,#ffd43b', '#66d9e8,#91a7ff', '#d4733a,#e0457b', '#69db7c,#66d9e8'];
let custOn = false;
function drawCust() {
  $('cust').innerHTML = `<div class="crow"><span class="muted mono" style="font-size:10px;letter-spacing:.14em;width:62px">HEMVY</span>${[['widgets', 'Widgets'], ['cards', 'Kort'], ['clock', 'Stor klocka'], ['dials', 'Mätare']].map(([k, l]) => `<button class="lbtn ${P.home === k ? 'on' : ''}" data-cu="home" data-cv="${k}">${l}</button>`).join('')}</div>
  <div class="crow"><span class="muted mono" style="font-size:10px;letter-spacing:.14em;width:62px">KLOCKA</span>${Object.keys(FONTS).map(k => `<button class="fbtn ${P.clockFont === k ? 'on' : ''}" data-cu="clockFont" data-cv="${k}" style="font-family:${FONTS[k].replace(/"/g, "'")};font-weight:${P.clockWeight}">12</button>`).join('')}
    <input type="range" min="0" max="4" step="1" id="cw" value="${[300, 500, 700, 800, 900].indexOf(P.clockWeight)}" title="Tjocklek"></div>
  ${P.home === 'widgets' ? `<div class="crow"><span class="muted mono" style="font-size:10px;letter-spacing:.14em;width:62px">WIDGETS</span>${(P.widgets || []).map((w, i) => `<span class="lbtn sm2 on" style="display:inline-flex;gap:6px;align-items:center;padding:3px 6px"><b data-wmv="${i}:-1" style="cursor:pointer;opacity:.6">‹</b><b data-wsz="${i}" style="cursor:pointer" title="Klicka för storlek">${esc(WNAMES[w.t] || (P.apps || []).find(a => 'app:' + a.id === w.t)?.name || '?')} · ${'SML'[w.w - 1]}</b><b data-wmv="${i}:1" style="cursor:pointer;opacity:.6">›</b><b data-wdel="${i}" style="cursor:pointer;opacity:.6">✕</b></span>`).join('')}
    <button class="lbtn sm2" data-wrows>${P.widgetRows === 2 ? '2 rader' : '1 rad'}</button></div>
    <div class="crow"><span class="muted mono" style="font-size:10px;letter-spacing:.14em;width:62px">LÄGG TILL</span>${[...Object.entries(WNAMES), ...(P.apps || []).map(a => ['app:' + a.id, a.name])].filter(([k]) => !(P.widgets || []).some(w => w.t === k)).map(([k, l]) => `<button class="lbtn sm2" data-wadd="${esc(k)}">+ ${esc(l)}</button>`).join('')}</div>` : `
  <div class="crow"><span class="muted mono" style="font-size:10px;letter-spacing:.14em;width:62px">KORT</span>${[...Object.entries(CARD_NAMES), ...(P.apps || []).map(a => ['app:' + a.id, a.name])].map(([k, l]) => { const i = (P.cards || []).indexOf(k); return `<button class="lbtn sm2 ${i >= 0 ? 'on' : ''}" data-ctog="${esc(k)}">${i >= 0 ? (i + 1) + ' · ' : ''}${esc(l)}</button>`; }).join('')}</div>
  ${(P.apps || []).length ? `<div class="crow"><span class="muted mono" style="font-size:10px;letter-spacing:.14em;width:62px">APPAR</span><button class="lbtn sm2 ${P.homeDock ? 'on' : ''}" data-dockall>${P.homeDock ? 'Visas på Hem' : 'Dolda på Hem'}</button>${P.homeDock ? P.apps.map(a => `<button class="lbtn sm2 ${a.dock ? 'on' : ''}" data-dtog="${esc(a.id)}">${esc(a.name)}</button>`).join('') : ''}</div>` : `<div class="crow"><span class="muted mono" style="font-size:10px;letter-spacing:.14em;width:62px">APPAR</span><span class="muted" style="font-size:12px">Lägg till appar under Fler val → Appar</span></div>`}
  `}
  <div class="crow"><span class="muted mono" style="font-size:10px;letter-spacing:.14em;width:62px">FÄRG</span>${CLR.map(c => `<span class="dot ${!P.clockGrad && P.clockColor === c ? 'on' : ''}" data-cu="clockColor" data-cv="${c}" style="background:${c}"></span>`).join('')}
    ${GRADS.map(g => `<span class="dot ${P.clockGrad === g ? 'on' : ''}" data-cu="clockGrad" data-cv="${g}" style="background:linear-gradient(135deg,${g})"></span>`).join('')}
    <span style="flex:1"></span><button class="btn ghost sm" data-cu="more">Fler val</button><button class="btn sm" data-cu="done">Klar</button></div>`;
  $('cw').oninput = e => island.setPrefs({ clockWeight: [300, 500, 700, 800, 900][+e.target.value] });
}
function setCust(on) { custOn = on; $('cust').classList.toggle('on', on); document.body.classList.toggle('cust', on); if (on) { pinned = pinned || 'cust'; setSmall(false); show('home'); drawCust(); } else if (pinned === 'cust') pinned = ''; }
document.addEventListener('click', async e => {
  const ct = e.target.closest('[data-ctog]'); if (ct) { const k = ct.dataset.ctog, c = [...(P.cards || [])], i = c.indexOf(k); if (i >= 0) { if (c.length > 1) c.splice(i, 1); } else { if (c.length >= 4) c.shift(); c.push(k); } return island.setPrefs({ cards: c }); }
  const dt = e.target.closest('[data-dtog]'); if (dt) return island.setPrefs({ apps: P.apps.map(a => a.id === dt.dataset.dtog ? { ...a, dock: !a.dock } : a) });
  if (e.target.closest('[data-dockall]')) return island.setPrefs({ homeDock: !P.homeDock });
  const W = [...(P.widgets || [])];
  const wsz = e.target.closest('[data-wsz]'); if (wsz) { const i = +wsz.dataset.wsz; W[i] = { ...W[i], w: W[i].w % 3 + 1 }; return island.setPrefs({ widgets: W }); }
  const wmv = e.target.closest('[data-wmv]'); if (wmv) { const [i, d] = wmv.dataset.wmv.split(':').map(Number), j = i + d; if (j >= 0 && j < W.length) { [W[i], W[j]] = [W[j], W[i]]; return island.setPrefs({ widgets: W }); } return; }
  const wdel = e.target.closest('[data-wdel]'); if (wdel) { if (W.length > 1) W.splice(+wdel.dataset.wdel, 1); return island.setPrefs({ widgets: W }); }
  const wadd = e.target.closest('[data-wadd]'); if (wadd) { W.push({ t: wadd.dataset.wadd, w: wadd.dataset.wadd === 'clock' ? 2 : 1 }); return island.setPrefs({ widgets: W }); }
  if (e.target.closest('[data-wrows]')) return island.setPrefs({ widgetRows: P.widgetRows === 2 ? 1 : 2 });
  const c = e.target.closest('[data-cu]'); if (!c) return;
  const k = c.dataset.cu, v = c.dataset.cv;
  if (k === 'done') return setCust(false);
  if (k === 'more') { setCust(false); return island.openSettings(); }
  if (k === 'clockColor') return island.setPrefs({ clockColor: v, clockGrad: '' });
  island.setPrefs({ [k]: v });
});
function applyLook2() {
  document.documentElement.style.setProperty('--rad', (P.radius || 30) + 'px');
  document.documentElement.style.setProperty('--ui', UIF[P.uiFont] || UIF.segoe);
  document.body.classList.toggle('border', Boolean(P.border));
  if (custOn) drawCust(); nav();
  if (!(P.tabs || []).includes(tab)) show((P.tabs || ['home'])[0]);
}
island.onPrefs(() => setTimeout(applyLook2, 0)); island.prefs().then(p => { P = p; applyLook2(); });
setInterval(() => { if (tab === 'home' && !small && P.home !== 'cards') draw(); }, 1000);

island.onPin(v => { pinned = v ? 'pin' : ''; setSmall(!v); drawSet(); });

island.onHover(v => {
  clearTimeout(leaveTimer);
  if (v) { if (P.open !== 'click') setSmall(false); }
  else leaveTimer = setTimeout(() => { if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '') || custOn) return; closePops(); setSmall(true); }, P.delay);
});

// flytta-läge
let editPos = false;
island.onEditPos(v => { editPos = v; document.body.classList.toggle('editpos', v); if (v) { pinned = 'edit'; setSmall(false); } else if (pinned === 'edit') { pinned = ''; } });
$('editdone').onclick = () => island.editPos(false);

// appar
let APPICONS = {};
let APPEDIT = false;
function drawApps() {
  const list = P.apps || [];
  $('t-apps').innerHTML = (list.length ? `<div class="apptop"><button class="lbtn ${APPEDIT ? 'on' : ''}" data-appedit>${APPEDIT ? 'Klar' : 'Redigera'}</button>${APPEDIT ? '<button class="lbtn" data-q="set">+ Lägg till</button>' : ''}</div>` : '') + (list.length ? list.map(a => `<div class="app ${APPEDIT ? 'edit' : ''}" ${APPEDIT ? '' : `data-app="${esc(a.id)}"`} title="${esc(a.name)}">${APPEDIT ? `<span class="appx" data-appdel="${esc(a.id)}" title="Ta bort">✕</span>` : ''}${APPICONS[a.id] ? `<img src="${APPICONS[a.id]}">` : `<div class="av">${esc((a.name || '?')[0].toUpperCase())}</div>`}<span>${esc(a.name)}</span></div>`).join('')
    : '<div class="empty"><b>Inga appar än</b><div class="muted">Lägg till Spotify, Discord, Steam eller vad du vill under Inställningar → Appar. Där kan du också välja att de startar automatiskt.</div><div style="margin-top:10px"><button class="btn" data-q="set">Öppna inställningar</button></div></div>');
}
async function loadIcons() { try { APPICONS = await island.apps.icons(); } catch {} if (tab === 'apps') drawApps(); }
document.addEventListener('click', async e => { const a = e.target.closest('[data-app]'); if (a) { const r = await island.apps.launch(a.dataset.app); if (r.ok) { a.style.background = 'rgba(75,227,155,.2)'; setTimeout(() => { pinned = ''; setSmall(true); }, 350); } } });
island.onPrefs(() => setTimeout(loadIcons, 50)); loadIcons();

// ================= widgets =================
const WNAMES = { clock: 'Klocka', music: 'Musik', claude: 'Claude', focus: 'Fokus', mail: 'Proton Mail', weather: 'Väder', next: 'Nästa händelse', system: 'Dator', note: 'Anteckning', apps: 'Appar' };
function widgetHtml(w, s, st) {
  const cls = `wg w${w.w} ${w.t.startsWith('app:') ? 'app' : w.t}`;
  if (w.t.startsWith('app:')) { const a = (P.apps || []).find(x => x.id === w.t.slice(4)); if (!a) return '';
    return `<div class="${cls}" data-app="${esc(a.id)}" title="${esc(a.name)}">${APPICONS?.[a.id] ? `<img src="${APPICONS[a.id]}">` : `<span class="av2">${esc((a.name[0] || '?').toUpperCase())}</span>`}<div class="sub" style="max-width:100%">${esc(a.name)}</div></div>`; }
  switch (w.t) {
    case 'clock': { const d = new Date(); return `<div class="${cls}"><div class="t" style="${clockStyle()}">${fmtClock(d).replace(/ ?[AP]M/i, '')}</div>${w.w > 1 ? `<div class="d">${d.toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}</div>` : ''}</div>`; }
    case 'music': { if (!music) return `<div class="${cls}" data-go="music"><div class="k">MUSIK</div><div class="sub">Inget spelas</div></div>`;
      const p = music.dur ? Math.min(1, musicPos() / music.dur) : 0, cov = music.art ? `background-image:url(${artUrl(music.art)})` : '';
      return `<div class="${cls}" data-go="music"><div class="mcov" style="${cov}"></div><div class="mbody"><div class="k">${music.playing ? 'SPELAS' : 'PAUSAD'}</div><div class="big ell" title="${esc(music.title || '')}">${esc(music.title || 'Okänd låt')}</div><div class="sub ell">${esc(music.artist || (music.app || '').replace(/\.exe$/i, '') || '')}</div>
        <div class="mctl"><div class="mini" style="--c:${ARTC || '#fff'}"><i style="width:${(p * 100).toFixed(1)}%"></i></div><button class="pbtn" data-mc="toggle">${music.playing ? SVG.pause : SVG.play}</button></div></div></div>`; }
    case 'claude': return `<div class="${cls}" data-go="claude"><div class="k">CLAUDE</div><div class="row2"><i class="ring ${st}"></i><div class="big">${s ? LBL[st] : 'Redo'}</div></div><div class="sub">${s ? esc(s.last || s.cwd) : snap.jobsToday + ' jobb idag'}</div></div>`;
    case 'focus': return `<div class="${cls}" data-go="focus"><div class="k">FOKUS${fRun ? ' · ' + MODES[fMode][0].toUpperCase() : ''}</div><div class="row2"><div class="big mono">${mmss(fLeft)}</div><span style="flex:1"></span><button class="pbtn" data-f="go">${fRun ? SVG.pause : SVG.play}</button></div><div class="mini" style="--c:#7a5cff"><i style="width:${fRun ? (100 - fLeft / fSec * 100).toFixed(1) : 0}%"></i></div></div>`;
    case 'mail': return `<div class="${cls}" data-go="proton"><div class="k">PROTON MAIL</div><div class="big mono">${mail?.ok ? mail.unread : '–'}</div><div class="sub">${mail?.ok ? 'olästa' : mail?.set ? 'Starta Bridge' : 'Inte kopplad'}</div></div>`;
    case 'weather': return `<div class="${cls}"><div class="k">VÄDER</div>${WX && !WX.error ? `<div class="big">${wxIcon(WX.code, WX.day)} ${WX.temp}°</div><div class="sub">${esc(WX.city)} · ${WX.min}°/${WX.max}°</div>` : '<div class="sub">Slå på i inställningar</div>'}</div>`;
    case 'next': { const nx = [...(D?.events || []), ...(ICS || [])].filter(e => e.at > Date.now()).sort((a, b) => a.at - b.at)[0];
      return `<div class="${cls}" data-go="cal"><div class="k">NÄSTA</div>${nx ? `<div class="big ell" style="font-size:min(17px,16cqh,9cqw)">${esc(nx.title)}</div><div class="sub">${new Date(nx.at).toLocaleDateString('sv-SE', { weekday: 'short', day: 'numeric' })} · ${nx.allDay ? 'heldag' : fmtClock(new Date(nx.at))}</div>` : '<div class="sub">Inget inbokat</div>'}</div>`; }
    case 'system': { const bar = (l, v, c) => `<div class="sysr"><span>${l}</span><div class="mini" style="--c:${v > 85 ? '#ff5d73' : c}"><i style="width:${v}%"></i></div><b>${v}%</b></div>`;
      return `<div class="${cls}"><div class="k">DATOR</div><div class="sysg">${bar('CPU', SYS.cpu, '#19b37a')}${bar('RAM', SYS.ram, '#2f8cff')}${SYS.gpu != null ? bar('GPU', SYS.gpu, '#e8b22d') : ''}${window.TEMP?.ok ? `<div class="devb"><span class="${TEMP.hot ? 'hot' : ''}">🌡 ${[TEMP.cpu != null ? 'CPU ' + TEMP.cpu + '°' : '', TEMP.gpu != null ? 'GPU ' + TEMP.gpu + '°' : ''].filter(Boolean).join(' · ')}</span></div>` : ''}${(window.DEVBAT || []).length ? `<div class="devb">${DEVBAT.slice(0, 3).map(d => `<span class="${d.level <= 15 ? 'hot' : ''}" title="${esc(d.name)}">${devIcon(d)} ${d.level}%</span>`).join('')}</div>` : ''}</div></div>`; }
    case 'note': { const n = (D?.notes || [])[0]; return `<div class="${cls}" data-go="notes"><div class="k">ANTECKNING</div><div class="sub" style="white-space:normal;max-height:70%;overflow:hidden">${n ? esc(n.text.slice(0, 160)) : 'Ingen anteckning än'}</div></div>`; }
    case 'apps': { const list = (P.apps || []).filter(a => a.dock).slice(0, 12); return `<div class="${cls}" style="cursor:default">${list.length ? `<div class="appg">${list.map(a => `<div class="dk" data-app="${esc(a.id)}" title="${esc(a.name)}">${APPICONS?.[a.id] ? `<img src="${APPICONS[a.id]}">` : `<span>${esc((a.name[0] || '?').toUpperCase())}</span>`}</div>`).join('')}</div>` : '<div class="k">APPAR</div><div class="sub">Lägg till i inställningar</div>'}</div>`; }
  }
  return '';
}
// sys-uppdatering ritar om widgets med CPU/RAM
setInterval(() => { if (tab === 'home' && !small && P.home === 'widgets') draw(); }, 2000);

// fråga en gång om autostart
(async () => {
  const a = await island.autostart.get(); if (a.asked || !/Win/.test(navigator.platform)) return;
  setTimeout(() => {
    const box = document.createElement('div'); box.className = 'pop on'; box.id = 'askauto';
    box.style.cssText = 'left:50%;transform:translateX(-50%);top:38px;width:300px;text-align:center;padding:14px';
    box.innerHTML = '<b>Starta Claude Island med Windows?</b><div class="muted" style="font-size:12px;margin:6px 0 10px">Då finns ön där varje gång du loggar in. Du kan ändra det senare i ⋯-menyn.</div><div style="display:flex;gap:8px;justify-content:center"><button class="btn ghost sm" data-aa="0">Inte nu</button><button class="btn sm" data-aa="1">Ja, starta med Windows</button></div>';
    $('big').appendChild(box); pinned = 'ask'; setSmall(false);
    box.onclick = async e => { const b = e.target.closest('[data-aa]'); if (!b) return; await island.autostart.set(b.dataset.aa === '1'); box.remove(); pinned = ''; };
  }, 2500);
})();

const applyLookState = v => { document.body.classList.toggle('autohide', Boolean(v?.hidden)); document.body.classList.toggle('ghost', Boolean(v?.ghost)); };
island.look.get().then(applyLookState); island.look.on(applyLookState);

// fråga en gång om att koppla Claude Code (om det inte redan är kopplat)
(async () => {
  const h = await island.hooksState(); if (h.installed || await island.hooksAsked()) return;
  setTimeout(() => {
    if (document.getElementById('askauto')) return setTimeout(arguments.callee, 4000);
    const box = document.createElement('div'); box.className = 'pop on'; box.id = 'askhooks';
    box.style.cssText = 'left:50%;transform:translateX(-50%);top:38px;width:320px;text-align:center;padding:14px';
    box.innerHTML = '<b>Koppla Claude Code?</b><div class="muted" style="font-size:12px;margin:6px 0 10px">Då visar ön vad Claude Code gör, i terminalen och i Claude-appen på datorn. En rad läggs till i ~/.claude/settings.json (med säkerhetskopia). Kan tas bort i inställningarna.</div><div style="display:flex;gap:8px;justify-content:center"><button class="btn ghost sm" data-hq="0">Inte nu</button><button class="btn sm" data-hq="1">Ja, koppla</button></div>';
    $('big').appendChild(box); pinned = 'ask'; setSmall(false);
    box.onclick = async e => { const b = e.target.closest('[data-hq]'); if (!b) return; await island.hooksQuick(b.dataset.hq === '1'); box.remove(); pinned = ''; drawSet(); if (tab === 'claude') draw(); };
  }, 5000);
})();

island.hooksState().then(h => { HOOKED = h.installed; draw(); });
document.addEventListener('click', async e => { if (e.target.closest('[data-hookit]')) { await island.hooksQuick(true); HOOKED = (await island.hooksState()).installed; draw(); drawSet(); } });

// ================= chatt med Claude i Claude-fliken =================
let CH = { msgs: [], busy: false, bin: undefined, mode: 'chat', dir: '' }, cview = 'chat';
const MODEL_LBL = { chat: 'Bara chatt', read: 'Läsa filer', edit: 'Ändra filer' };
function md(t) {
  let s = esc(t);
  s = s.replace(/```[\w-]*\n?([\s\S]*?)```/g, (_, c) => `<pre><code>${c}</code></pre>`);
  s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
  return s;
}
function sessionsHtml() {
  return snap.sessions.length ? (snap.sessions.length > 1 ? '<div style="text-align:right"><span class="lnk" data-sclear style="color:#8b8b95">Ta bort alla</span></div>' : '') + snap.sessions.slice(0, 8).map(x => `<div class="card sess" style="position:relative"><i class="ring ${x.status}"></i><span class="x" data-sdel="${esc(x.id)}" title="Ta bort ur listan" style="position:absolute;right:8px;top:6px;opacity:.55;cursor:pointer;padding:2px 6px;border-radius:6px">✕</span><div class="t">
      <div class="ell"><b>${LBL[x.status]}</b> <span class="muted">· ${esc(x.cwd.split(/[\\/]/).slice(-2).join('/'))} · ${ago(x.updated)}</span></div>
      <div class="ell">${esc(x.last)}</div>
      <div class="meta ell">${x.prompts} prompter · ${x.tools} verktyg${x.usage ? ` · in ${n(x.usage.input)} · ut ${n(x.usage.output)} · ${esc(x.usage.model)}` : ''}</div></div></div>`).join('')
    : '<div class="chint muted">Inga Claude Code-sessioner just nu.</div>';
}
function drawClaude() {
  const el = $('t-claude'); el.className = 'tab chatmode' + (tab === 'claude' ? ' on' : '');
  const keepInput = document.getElementById('cinp'), val = keepInput ? keepInput.value : '', focused = document.activeElement === keepInput;
  const ML = { default: 'Standard', opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku', fable: 'Fable', local: '💻 Lokal' }, EL = { auto: 'auto', low: 'låg', medium: 'medel', high: 'hög', xhigh: 'x-hög', max: 'max' };
  const bar = `<div class="cbar"><button class="lbtn ${cview === 'chat' ? 'on' : ''}" data-cv2="chat">Chatt</button><button class="lbtn ${cview === 'sess' ? 'on' : ''}" data-cv2="sess">Sessioner${snap.sessions.length ? ' (' + snap.sessions.length + ')' : ''}</button><button class="lbtn ${cview === 'tid' ? 'on' : ''}" data-cv2="tid">Tidslinje</button><span class="sp"></span>
    ${cview === 'chat' ? `<button class="lbtn ${COPTS ? 'on' : ''}" data-copts title="Modell, tänkande, ansträngning och läge">${P.chatModel === 'local' ? '💻 ' + esc((P.localModel || 'Lokal').split('/').pop().slice(0, 22)) : (ML[P.chatModel] || 'Standard') + ' · ' + (EL[P.chatEffort] || 'auto') + (P.chatThinking === 'on' ? ' · tänk' : '')} ▾</button><button class="lbtn ${P.chatTall ? 'on' : ''}" data-ctall title="Större chatt">⤢</button><button class="lbtn" data-cnew>Ny</button>` : ''}</div>
    ${cview === 'chat' && COPTS ? `<div class="copts">
      <div><span>MODELL</span>${Object.entries(ML).map(([k, l]) => `<button class="lbtn ${P.chatModel === k ? 'on' : ''}" data-cset="chatModel" data-cval="${k}">${l}</button>`).join('')}</div>
      <div><span>ANSTRÄNG.</span>${Object.entries(EL).map(([k, l]) => `<button class="lbtn ${P.chatEffort === k ? 'on' : ''}" data-cset="chatEffort" data-cval="${k}">${l}</button>`).join('')}</div>
      <div><span>TÄNKA</span>${[['auto', 'Standard'], ['on', 'På'], ['off', 'Av']].map(([k, l]) => `<button class="lbtn ${P.chatThinking === k ? 'on' : ''}" data-cset="chatThinking" data-cval="${k}">${l}</button>`).join('')}<em>Av fungerar inte på de nyaste modellerna</em></div>
      ${P.chatModel === 'local' ? `<div><em>Lokal AI körs på din dator via LM Studio${P.localModel ? ' (' + esc(P.localModel) + ')' : ''}. Bara chatt: den kan inte läsa eller ändra filer. Byt modell under Inställningar → Lokal AI.</em></div>` : ''}
      <div><span>LÄGE</span>${Object.entries(MODEL_LBL).map(([k, l]) => `<button class="lbtn ${CH.mode === k ? 'on' : ''}" data-cset="chatMode" data-cval="${k}">${l}</button>`).join('')}</div></div>` : ''}`;
  if (cview === 'sess') { el.innerHTML = bar + `<div class="cmsgs">${sessionsHtml()}</div>`; return; }
  if (cview === 'tid') { el.innerHTML = bar + `<div class="cmsgs" id="tlbox">${timelineHtml()}</div>`; return; }
  let body;
  if (CH.bin === null && P.chatModel !== 'local') body = `<div class="chint"><b>Claude Code behövs för chatten</b><div class="muted">Den använder ditt vanliga Claude-konto (Pro eller högre). Installera med Anthropics kommando i PowerShell, öppna sedan ett nytt PowerShell-fönster och skriv <code>claude</code> en gång för att logga in.</div>
    <div style="margin-top:8px;display:flex;gap:6px;justify-content:center"><button class="btn sm" data-ccopy>Kopiera installationskommandot</button><button class="btn ghost sm" data-crecheck>Kolla igen</button></div></div>`;
  else if (!CH.msgs.length && P.chatModel === 'local') body = `<div class="chint"><b>💻 Fråga din lokala AI</b><div class="muted">Svaren kommer från ${esc(P.localModel || 'modellen i LM Studio')} på din dator. Inget skickas till internet. Den kan inte röra dina filer.</div></div>`;
  else if (!CH.msgs.length) body = `<div class="chint"><b>Fråga Claude vad som helst</b><div class="muted">${CH.mode === 'chat' ? 'Bara chatt: Claude kan inte röra dina filer' : CH.mode === 'read' ? 'Claude får läsa filer i ' + esc(CH.dir) : 'Claude får läsa och ändra filer i ' + esc(CH.dir)}. Kommandon körs aldrig härifrån.</div></div>`;
  else body = CH.msgs.map((m, i) => m.role === 'user' ? `<div class="cm u">${m.img ? `<img class="cimg" src="${m.img}">` : ''}${esc(m.text)}</div>`
    : `<div class="cm a ${CH.busy && i === CH.msgs.length - 1 ? 'typing' : ''}">${m.via ? `<div class="cvia">💻 ${esc(m.via)}</div>` : ''}${m.think ? `<details class="thk" ${CH.busy && i === CH.msgs.length - 1 && !m.text ? 'open' : ''}><summary>${CH.busy && i === CH.msgs.length - 1 && !m.text ? 'Tänker…' : 'Tankar'}</summary>${esc(m.think)}</details>` : ''}${m.tools?.length ? `<div class="tl">${m.tools.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}${md(m.text || '')}${m.needLogin ? '<div style="margin-top:8px"><button class="btn sm" data-clogin>Logga in</button></div>' : ''}${m.denied ? denyCard(m.denied) : ''}</div>`).join('');
  el.innerHTML = bar + `<div class="cmsgs" id="cmsgs">${body}</div>
    <div class="slash" id="slash"></div>${CH.file ? `<div class="catt"><span class="cfile">${CH.file.kind === 'image' ? '🖼' : '📄'}</span><span><b>${esc(CH.file.name)}</b> bifogad${CH.file.cut ? ' (bara sista delen, filen är stor)' : ''} · tryck Skicka eller skriv en fråga</span><button class="lbtn" data-cfilex>✕</button></div>` : ''}${CH.attach ? `<div class="catt"><img src="data:image/png;base64,${CH.attach}"><span>Skärmdump bifogad · skickas med nästa meddelande</span><button class="lbtn" data-cattx>✕</button></div>` : ''}<div class="cin"><button class="btn ghost" data-csnap title="Skärmdump till Claude (Ctrl+Alt+S)" ${CH.bin === null ? 'disabled' : ''}>📷</button><textarea id="cinp" placeholder="${CH.bin === null ? 'Installera Claude Code först' : 'Skriv till Claude… (Enter skickar, Shift+Enter ny rad)'}" ${CH.bin === null ? 'disabled' : ''}></textarea>${CH.busy ? '<button class="btn ghost" data-cstop>Stoppa</button>' : `<button class="btn" data-csend ${CH.bin === null ? 'disabled' : ''}>Skicka</button>`}</div>`;
  const ni = $('cinp'); ni.value = val; if (focused) { ni.focus({ preventScroll: true }); ni.setSelectionRange(val.length, val.length); }
  const box = $('cmsgs'); box.scrollTop = box.scrollHeight;
  updateTall(); drawSlash();
}
async function chatSendNow() { const i = $('cinp'); let t = i?.value.trim(); if (!t && CH.file && CH.file.kind === 'text') t = CH.file.log ? 'Det här är en loggfil. Sammanfatta på svenska: vilka fel och varningar finns, vad betyder de och hur fixar man dem? Börja med det viktigaste.' : 'Förklara kort på svenska vad den här filen gör, och peka ut fel, risker eller saker som kan göras bättre.'; if (!t && CH.attach) t = 'Vad ser du på bilden?'; if (CH.file) CH.file = null; if (!t || CH.busy) return;
  if (/^\/login\b/i.test(t)) { i.value = ''; await island.chat.login(); return; } i.value = ''; pinned = 'chat'; await island.chat.send(t); }
document.addEventListener('keydown', e => { if (e.target.id === 'cinp' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); chatSendNow(); } });
document.addEventListener('click', async e => {
  const t = e.target; let x;
  if ((x = t.closest('[data-cv2]'))) { cview = x.dataset.cv2; return drawClaude(); }
  if (t.closest('[data-csend]')) return chatSendNow();
  if (t.closest('[data-csnap]')) { pinned = ''; setSmall(true); return island.snap.start(); }
  if (t.closest('[data-cattx]')) { await island.snap.clear(); return; }
  if (t.closest('[data-cstop]')) return island.chat.stop();
  if (t.closest('[data-cnew]')) { await island.chat.reset(); return; }
  if (t.closest('[data-cmode]')) { const order = ['chat', 'read', 'edit'], nx = order[(order.indexOf(CH.mode) + 1) % 3]; await island.setPrefs({ chatMode: nx }); CH.mode = nx; return drawClaude(); }
  if (t.closest('[data-ccopy]')) { navigator.clipboard?.writeText('irm https://claude.ai/install.ps1 | iex'); t.textContent = 'Kopierat! Klistra in i PowerShell'; return; }
  if ((x = t.closest('[data-allow],[data-deny]'))) { const yes = 'allow' in x.dataset, r = await island.chat.approve(x.dataset.allow || x.dataset.deny, yes);
    if (!r?.ok) { x.textContent = r?.error || 'Gick inte'; return; }
    const okN = r.res.filter(q => q.st === 'ok').length;
    if (yes && !CH.busy) { pinned = 'chat'; await island.chat.send(okN === r.res.length ? (r.res.every(q => q.tool === 'Delete') ? 'Jag godkände. Ön har flyttat det till papperskorgen: ' + r.res.map(q => q.file).join(', ') + '. Fortsätt där du var.' : 'Jag godkände ändringen och ön har gjort den åt dig, exakt som du skrev den. Fortsätt där du var (läs filen igen om du behöver kontrollera).') : 'Jag godkände, men ön kunde inte göra alla ändringar: ' + r.res.map(q => `${q.file}: ${q.st}`).join('; ') + '. Läs filen igen och föreslå en ny ändring.'); }
    return; }
  if (t.closest('[data-clogin]')) { const ok = await island.chat.login(); t.textContent = ok ? 'Följ inloggningen i PowerShell-fönstret' : 'Öppna PowerShell och skriv claude'; return; }
  if (t.closest('[data-crecheck]')) { Object.assign(CH, await island.chat.get()); return drawClaude(); }
});
// kort när Claude Code inte fick ändra en fil: du ser exakt vad och godkänner, sedan gör ön ändringen
function denyCard(d) {
  const pend = d.items.some(x => !x.st), stTxt = (st, tool) => st === 'ok' ? `<span class="dok">✓ ${tool === 'Delete' ? 'I papperskorgen' : 'Ändrad'}</span>` : st === 'nej' ? '<span class="muted">Nekad</span>' : st ? `<span class="dbad">⚠ ${esc(st.replace(/^fel: /, ''))}</span>` : '';
  return `<div class="deny"><div class="dh">${d.items.every(x => x.tool === 'Delete') ? `🗑 Claude vill ta bort ${d.items.length === 1 ? 'en sak' : d.items.length + ' saker'}` : `🔒 Claude vill ändra ${d.items.length === 1 ? 'en fil' : d.items.length + ' filer'} men fick inte fråga dig`}</div>${d.items.map(x => `<div class="di"><div class="df"><b>${x.tool === 'Delete' ? '🗑 Ta bort' : x.tool === 'Write' ? 'Skriv' : 'Ändra'}</b> <code>${esc(x.file)}</code> ${stTxt(x.st, x.tool)}</div>${x.preview.kind === 'delete' ? `<div class="muted" style="margin-top:2px">${esc(x.preview.info)}</div>` : x.preview.kind === 'write' ? `<pre class="dn">${esc(x.preview.text)}</pre>` : x.preview.edits.map(e => `${e.old ? `<pre class="do">${esc(e.old)}</pre>` : ''}<pre class="dn">${esc(e.neu) || '<i>(tas bort)</i>'}</pre>`).join('') + (x.preview.more ? `<div class="muted">+ ${x.preview.more} ändringar till</div>` : '')}</div>`).join('')}${pend ? `<div class="db"><span class="muted">${d.items.some(x => x.tool === 'Delete') ? 'Det som tas bort hamnar i papperskorgen.' : 'En säkerhetskopia sparas bredvid filen.'}</span><span style="flex:1"></span><button class="btn ghost sm" data-deny="${d.id}">Neka</button><button class="btn sm" data-allow="${d.id}">${d.items.every(x => x.tool === 'Delete') ? 'Flytta till papperskorgen' : 'Tillåt ändringen'}</button></div>` : ''}</div>`;
}
island.chat.on(ev => {
  if (ev.type === 'reset') { CH.msgs = []; CH.busy = false; }
  if (ev.type === 'file' && !ev.data) { CH.file = null; }
  if (ev.type === 'attach') { CH.attach = ev.data; cview = 'chat'; setTimeout(() => $('cinp')?.focus({ preventScroll: true }), 50); }
  if (ev.type === 'start') { CH.msgs = ev.msgs; CH.busy = true; }
  if (ev.type === 'delta') { const m = CH.msgs[CH.msgs.length - 1]; if (m) m.text += ev.text; }
  if (ev.type === 'tool') { const m = CH.msgs[CH.msgs.length - 1]; if (m) (m.tools = m.tools || []).push(ev.text); }
  if (ev.type === 'done') { CH.msgs = ev.msgs; CH.busy = false; if (pinned === 'chat') pinned = ''; }
  if (ev.type === 'error') { CH.msgs.push({ role: 'assistant', text: '⚠ ' + ev.text }); CH.busy = false; }
  if (tab === 'claude') drawClaude();
});
island.chat.get().then(c => { Object.assign(CH, c); if (tab === 'claude') drawClaude(); });
island.onPrefs(p => { CH.mode = p.chatMode || CH.mode; });

// större chatt
let COPTS = false;
function updateTall() {
  let v = null;
  if (!small && tab === 'claude' && (cview === 'chat' || cview === 'tid') && P.chatTall) v = { w: P.chatTallW || 0, h: P.chatTallH || 520 };
  if (!small && tab === 'games' && P.gameBig !== false) v = { w: P.gameW || 760, h: P.gameH || 440 };
  if (!small && tab === 'cal' && P.calBig !== false) v = { w: 760, h: 430 };
  if (!small && tab === 'phone' && P.phoneBig !== false) v = { w: 820, h: 470 };
  if (!small && tab === 'pet' && P.petBig !== false) v = { w: 880, h: 400 };
  if (!small && tab === 'servers' && P.srvBig !== false) { const n = window.SRV?.servers?.length || 1, rows = Math.ceil(n / 3); v = { w: 820, h: Math.min(720, 170 + rows * 210) }; }
  if (!small && tab === 'music' && P.musicBig !== false) v = { w: 820, h: 330 };
  if (!small && tab === 'home' && P.homeBig !== false && !v) v = { w: 820, h: 330 };
  if (document.body.classList.contains('mixopen')) v = { w: Math.max(v?.w || 0, 760), h: Math.max(v?.h || 0, 560) };
  if (document.body.classList.contains('qsopen')) v = { w: Math.max(v?.w || 0, 640), h: Math.max(v?.h || 0, 460) }; // snabbsöket behöver plats för listan
  document.body.classList.toggle('phbig', Boolean(v && tab === 'phone'));
  document.body.classList.toggle('calbig', Boolean(v && tab === 'cal'));
  document.body.classList.toggle('petbig', Boolean(v && tab === 'pet'));
  document.body.classList.toggle('musbig', Boolean(v && tab === 'music'));
  if (JSON.stringify(v) !== JSON.stringify(TALL)) { TALL = v; applyLook(); island.chat.tall(v || false); if (tab === 'games' && ISLAND_GAMES.playing()) setTimeout(() => window.dispatchEvent(new Event('resize')), 450); }
}
// snedstreckskommandon
let CMDS = [], slashSel = 0;
const BUILTIN = [
  { name: 'ny', desc: 'Starta en ny chatt', run: () => island.chat.reset() },
  { name: 'stopp', desc: 'Stoppa svaret', run: () => island.chat.stop() },
  { name: 'login', desc: 'Logga in i Claude Code (öppnar PowerShell)', run: () => island.chat.login() },
  { name: 'skärmdump', desc: 'Markera en del av skärmen och visa Claude', run: () => island.snap.start() },
  { name: 'stor', desc: 'Växla stor/liten chatt', run: () => island.setPrefs({ chatTall: !P.chatTall }) },
  ...['opus', 'sonnet', 'haiku', 'fable', 'default', 'local'].map(m => ({ name: 'modell ' + m, desc: 'Byt modell till ' + (m === 'default' ? 'standard' : m === 'local' ? 'din lokala AI (LM Studio)' : m), run: () => island.setPrefs({ chatModel: m }) })),
  ...['low', 'medium', 'high', 'xhigh', 'max', 'auto'].map(e => ({ name: 'ansträngning ' + e, desc: 'Ansträngningsnivå ' + e, run: () => island.setPrefs({ chatEffort: e }) })),
  { name: 'tänk på', desc: 'Utökat tänkande på', run: () => island.setPrefs({ chatThinking: 'on' }) },
  { name: 'tänk av', desc: 'Utökat tänkande av (fungerar inte på de nyaste modellerna)', run: () => island.setPrefs({ chatThinking: 'off' }) },
  { name: 'läge chatt', desc: 'Bara chatt, inga verktyg', run: () => island.setPrefs({ chatMode: 'chat' }) },
  { name: 'läge läsa', desc: 'Får läsa filer i vald mapp', run: () => island.setPrefs({ chatMode: 'read' }) },
  { name: 'läge ändra', desc: 'Får läsa och ändra filer i vald mapp', run: () => island.setPrefs({ chatMode: 'edit' }) },
];
function slashItems() { const i = $('cinp'); const v = i ? i.value : ''; if (!v.startsWith('/') || v.includes('\n')) return []; const q = v.slice(1).toLowerCase();
  return [...BUILTIN.map(b => ({ ...b, tag: 'ön' })), ...CMDS.map(c => ({ name: c.name, desc: c.desc, tag: c.kind === 'skill' ? 'skill' : 'ditt' }))].filter(c => c.name.toLowerCase().startsWith(q) || (q && c.name.toLowerCase().includes(q))).slice(0, 40); }
function drawSlash() { const el = $('slash'); if (!el) return; const it = slashItems(); if (!it.length) { el.classList.remove('on'); el.innerHTML = ''; return; }
  slashSel = Math.min(slashSel, it.length - 1); el.classList.add('on');
  el.innerHTML = it.map((c, k) => `<div class="si ${k === slashSel ? 'sel' : ''}" data-si="${k}"><b>/${esc(c.name)}</b><span>${esc(c.desc || '')}</span><em>${c.tag}</em></div>`).join('');
  el.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); }
async function pickSlash(k) { const it = slashItems()[k]; if (!it) return; const i = $('cinp');
  if (it.run) { i.value = ''; await it.run(); } else { i.value = '/' + it.name + ' '; i.focus({ preventScroll: true }); }
  drawSlash(); }
document.addEventListener('input', e => { if (e.target.id === 'cinp') { slashSel = 0; drawSlash(); } });
document.addEventListener('keydown', e => {
  if (e.target.id !== 'cinp') return; const it = slashItems(); if (!it.length) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); slashSel = (slashSel + 1) % it.length; drawSlash(); }
  if (e.key === 'ArrowUp') { e.preventDefault(); slashSel = (slashSel - 1 + it.length) % it.length; drawSlash(); }
  if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey && it[slashSel] && !$('cinp').value.trim().includes(' ')) || (e.key === 'Enter' && it[slashSel]?.run)) { e.preventDefault(); e.stopImmediatePropagation(); pickSlash(slashSel); }
}, true);
document.addEventListener('click', async e => {
  const t = e.target; let x;
  if ((x = t.closest('[data-si]'))) return pickSlash(+x.dataset.si);
  if (t.closest('[data-copts]')) { COPTS = !COPTS; return drawClaude(); }
  if (t.closest('[data-ctall]')) return island.setPrefs({ chatTall: !P.chatTall });
  if ((x = t.closest('[data-cset]'))) { await island.setPrefs({ [x.dataset.cset]: x.dataset.cval }); if (x.dataset.cset === 'chatMode') CH.mode = x.dataset.cval; return; }
});
island.chat.on(ev => { if (ev.type === 'think') { const m = CH.msgs[CH.msgs.length - 1]; if (m) { m.think = (m.think || '') + ev.text; if (tab === 'claude') drawClaude(); } } });
island.onPrefs(() => setTimeout(() => { if (tab === 'claude') drawClaude(); else updateTall(); }, 0));
const loadCmds = async () => { try { CMDS = await island.chat.commands(); } catch {} }; loadCmds(); setInterval(loadCmds, 60000);

// sessioner: ta bort, och "sett" => tillbaka till Redo
document.addEventListener('click', async e => {
  const d = e.target.closest('[data-sdel]'); if (d) { e.stopPropagation(); await island.sess.remove(d.dataset.sdel); return; }
  if (e.target.closest('[data-sclear]')) { await island.sess.clear(); return; }
});
let seenTimer = null;
function markSeenSoon() { clearTimeout(seenTimer); seenTimer = setTimeout(() => { if (!small && tab === 'claude' && cview === 'sess' && snap.sessions.some(s => s.status === 'done' || s.status === 'ended')) island.sess.seen(); }, 2500); }
island.onSnapshot(() => { if (!small && tab === 'claude' && cview === 'sess') markSeenSoon(); });
document.addEventListener('click', e => { if (e.target.closest('[data-cv2="sess"]')) markSeenSoon(); });
// klick på en klar session på Hem/widget räknas också som "sett"
document.addEventListener('click', e => { if (e.target.closest('[data-go="claude"]')) { cview = 'sess'; markSeenSoon(); } }, true);

// egen fokustid
document.addEventListener('click', e => { const a = e.target.closest('[data-fadj]'); if (a && !fRun) fSetSec(fSec + 60 * +a.dataset.fadj); });
const readHMS = () => (+$('fh')?.value || 0) * 3600 + (+$('fm')?.value || 0) * 60 + (+$('fs')?.value || 0);
document.addEventListener('change', e => { if (['fh', 'fm', 'fs'].includes(e.target.id)) fSetSec(readHMS()); });
document.addEventListener('keydown', e => { if (['fh', 'fm', 'fs'].includes(e.target.id) && e.key === 'Enter') { e.preventDefault(); fSetSec(readHMS()); e.target.blur(); } });
document.addEventListener('wheel', e => { if (tab !== 'focus' || fRun || !e.target.closest('#clock')) return; e.preventDefault(); fSetSec(fSec + (e.deltaY < 0 ? 60 : -60)); }, { passive: false });

// ================= alarm: plingar tills du stänger av =================
let alarmT = null, alarmEnd = 0;
function startAlarm() {
  stopAlarm(true); alarmEnd = Date.now() + 10 * 60000;
  const ring = () => { if (Date.now() > alarmEnd) return stopAlarm(); sound('alarm'); };
  ring(); alarmT = setInterval(ring, 1600); confetti(); island.alert();
  pinned = 'alarm'; setSmall(false); show('focus');
  const box = document.createElement('div'); box.className = 'pop on'; box.id = 'alarmbox';
  box.style.cssText = 'left:50%;transform:translateX(-50%);top:38px;width:300px;text-align:center;padding:16px';
  box.innerHTML = '<div style="font-size:26px">⏰</div><b style="font-size:15px">Tiden är slut!</b><div class="muted" style="font-size:12px;margin:4px 0 12px">Fokus ' + mmss(fSec) + ' är klar.</div><div style="display:flex;gap:8px;justify-content:center"><button class="btn ghost sm" data-al="snooze">+5 min</button><button class="btn sm" data-al="off">Stäng av</button></div>';
  $('big').appendChild(box);
  box.onclick = e => { const b = e.target.closest('[data-al]'); if (!b) return; stopAlarm(); if (b.dataset.al === 'snooze') { fSetSec(300); fStart(); } };
}
function stopAlarm(silent) { clearInterval(alarmT); alarmT = null; document.getElementById('alarmbox')?.remove(); if (pinned === 'alarm') pinned = ''; if (!silent && !fRun) { fLeft = fSec; draw(); } }

// spel: starta, tillbaka, pausa när ön fälls ihop eller fliken byts
document.addEventListener('click', e => {
  const g = e.target.closest('[data-game]'); if (g) { ISLAND_GAMES.start($('t-games'), g.dataset.game, on => { pinned = on ? 'game' : (pinned === 'game' ? '' : pinned); }); return; }
  if (e.target.closest('[data-gback]')) { ISLAND_GAMES.menu($('t-games')); if (pinned === 'game') pinned = ''; }
  if (e.target.closest('[data-gtop]')) ISLAND_GAMES.toplist($('t-games'));
});
const _show0 = show; show = function (t) { if (t !== 'games' && ISLAND_GAMES.playing()) { ISLAND_GAMES.stop(); $('t-games').innerHTML = ''; if (pinned === 'game') pinned = ''; } return _show0(t); };

// ================= husdjuret Glimt =================
let PET_ST = 'idle', lastPetHtml = '';
function petTick(st) {
  if (!P.pet) { const old = document.getElementById('petpill'); if (old) old.remove(); $('pr').style.display = ''; return; }
  PET_ST = ISLAND_PET.compute({ claude: st, music: Boolean(music?.playing), active: st === 'working' || st === 'waiting' || !small });
  let el = document.getElementById('petpill');
  if (!el) { el = document.createElement('span'); el.id = 'petpill'; $('pr').after(el); }
  $('pr').style.display = 'none';
  const html = ISLAND_PET.svg(24, P.petColor || '#7a5cff', PET_ST) + (P.buddy ? ISLAND_PET.buddy(P.buddy, 15) : ''); if (html !== lastPetHtml) { el.innerHTML = html; lastPetHtml = html; }
}
// widget
const _wh0 = widgetHtml; widgetHtml = function (w, s, st) {
  if (w.t === 'stats') { const d = STATS[new Date().toLocaleDateString('sv-SE')] || {}; const days = Object.keys(STATS).sort().slice(-7), mx = Math.max(1, ...days.map(k => STATS[k].jobs || 0));
    return `<div class="wg w${w.w}" data-q="set"><div class="k">IDAG</div><div class="row2" style="gap:12px;flex-wrap:wrap"><div><div class="big mono">${d.jobs || 0}</div><div class="sub">jobb</div></div><div><div class="big mono">${Math.round((d.focus || 0) / 60)}</div><div class="sub">fokusmin</div></div>${w.w > 1 ? `<div><div class="big mono">${d.games || 0}</div><div class="sub">spel</div></div>` : ''}</div>
      ${w.w > 1 ? `<div style="display:flex;gap:3px;align-items:flex-end;height:22px">${days.map(k => `<i style="flex:1;border-radius:3px;background:var(--glow);opacity:.8;height:${Math.max(8, (STATS[k].jobs || 0) / mx * 100)}%"></i>`).join('')}</div>` : ''}</div>`; }
  if (w.t !== 'pet') return _wh0(w, s, st);
  return `<div class="wg w${w.w} pet-w" data-petpoke>${ISLAND_PET.svg(70, P.petColor || '#7a5cff', PET_ST)}${w.w > 1 ? `<b style="font-size:13px">${esc(P.petName || 'Glimt')}</b><div class="sub">${esc(ISLAND_PET.mood(PET_ST).replace('Glimt', P.petName || 'Glimt'))}</div>` : ''}</div>`;
};
WNAMES.pet = 'Husdjur'; WNAMES.stats = 'Statistik';
let STATS = {}; island.stats.get().then(s => STATS = s || {}); island.stats.on(s => { STATS = s || {}; });
// klappa: klick på djuret ger hjärtan
document.addEventListener('click', e => { const p = e.target.closest('#petpill,[data-petpoke]'); if (!p) return; e.stopPropagation(); ISLAND_PET.poke(); draw();
  const r = p.getBoundingClientRect(); for (let i = 0; i < 3; i++) { const hh = document.createElement('div'); hh.className = 'heart'; hh.textContent = '💜'; hh.style.left = (r.left + r.width / 2 - 8 + (i - 1) * 10) + 'px'; hh.style.top = (r.top) + 'px'; hh.style.animationDelay = i * 0.15 + 's'; document.body.appendChild(hh); setTimeout(() => hh.remove(), 1600); } }, true);
// firar när Claude är klar eller fokus/spel lyckas
island.onSnapshot(x => { if (x.jobsToday > (window.__petJobs ?? x.jobsToday)) ISLAND_PET.celebrate(); window.__petJobs = x.jobsToday; });
setInterval(() => { if (P.pet) { petTick(top1()?.status || 'idle'); if (tab === 'home' && !small && (P.widgets || []).some(w => w.t === 'pet')) draw(); } }, 1000);

document.addEventListener('click', async e => {
  if (e.target.closest('[data-appedit]')) { APPEDIT = !APPEDIT; return drawApps(); }
  const d = e.target.closest('[data-appdel]'); if (d) { e.stopPropagation(); const a = (P.apps || []).find(x => x.id === d.dataset.appdel);
    if (a && confirm(`Ta bort ${a.name} från ön?`)) await island.setPrefs({ apps: P.apps.filter(x => x.id !== a.id), cards: (P.cards || []).filter(c => c !== 'app:' + a.id), widgets: (P.widgets || []).filter(w => w.t !== 'app:' + a.id) }); }
});

// ================= Glimt-fliken: mata, leka, klappa, sova =================
const PN = () => { try { return JSON.parse(localStorage.getItem('pet-needs') || 'null') || { full: 80, happy: 80, energy: 80, xp: 0, t: Date.now() }; } catch { return { full: 80, happy: 80, energy: 80, xp: 0, t: Date.now() }; } };
const savePN = n => { try { localStorage.setItem('pet-needs', JSON.stringify(n)); } catch {} };
function decay() { const n = PN(), h = (Date.now() - n.t) / 3600000; if (h <= 0) return n; const sleeping = PET_ST === 'sleep';
  n.full = Math.max(0, n.full - h * 6); n.happy = Math.max(0, n.happy - h * 4); n.energy = sleeping ? Math.min(100, n.energy + h * 30) : Math.max(0, n.energy - h * 3); n.t = Date.now(); savePN(n); return n; }
const lvl = xp => 1 + Math.floor(Math.sqrt(xp / 20));
let petMsg = '';
function drawPetTab() {
  const n = decay(), L = lvl(n.xp), nextXp = 20 * L * L, prevXp = 20 * (L - 1) * (L - 1), name = esc(P.petName || 'Glimt');
  const bar = (lab, v, c) => `<div class="pbar"><span>${lab}</span><div class="mini" style="--c:${c}"><i style="width:${Math.round(v)}%"></i></div><b class="mono">${Math.round(v)}</b></div>`;
  const mood = n.full < 25 ? `${name} är hungrig…` : n.energy < 20 ? `${name} är trött` : n.happy < 25 ? `${name} vill leka` : ISLAND_PET.mood(PET_ST).replace('Glimt', P.petName || 'Glimt');
  $('t-pet').innerHTML = `<div class="ptab"><div class="pbig" data-petpoke>${ISLAND_PET.svg(150, P.petColor || '#7a5cff', PET_ST)}${P.buddy ? `<span class="pbud" data-budpoke>${ISLAND_PET.buddy(P.buddy, 60)}</span>` : ''}</div>
    <div class="pinfo"><div class="phead"><b>${name}</b><span class="muted mono">NIVÅ ${L}</span><span style="flex:1"></span><button class="lbtn pwbtn" data-pw title="Kläder">👕 Kläder</button></div>
      <div class="muted" style="font-size:12px;margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(petMsg || mood)}</div>
      ${bar('Mätt', n.full, '#ffa94d')}${bar('Glad', n.happy, '#e0457b')}${bar('Energi', n.energy, '#4dabf7')}
      <div class="pbar"><span>XP</span><div class="mini" style="--c:#ffd43b"><i style="width:${Math.min(100, (n.xp - prevXp) / Math.max(1, nextXp - prevXp) * 100)}%"></i></div><b class="mono pxp">${n.xp - prevXp}/${nextXp - prevXp}</b></div>
      <div class="pact"><button class="lbtn" data-pa="feed">🍪 Mata</button><button class="lbtn" data-pa="play">🎾 Leka</button><button class="lbtn" data-pa="pet">💜 Klappa</button><button class="lbtn" data-pa="sleep">🌙 Sova</button></div>
      <div class="muted phint">${name} får XP när Claude blir klar med jobb, när du fokuserar och när du tar hand om ${name}.</div></div></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pa]'); if (!b) return; const n = decay(), a = b.dataset.pa, name = P.petName || 'Glimt';
  if (a === 'feed') { if (n.full > 95) petMsg = `${name} är redan mätt!`; else { n.full = Math.min(100, n.full + 25); n.xp += 2; petMsg = `Mums! ${name} gillar pepparkakor.`; ISLAND_PET.celebrate(1500); } }
  if (a === 'play') { if (n.energy < 15) petMsg = `${name} orkar inte, låt ${name} sova lite.`; else { n.happy = Math.min(100, n.happy + 20); n.energy = Math.max(0, n.energy - 12); n.full = Math.max(0, n.full - 5); n.xp += 3; petMsg = `${name} jagar bollen!`; ISLAND_PET.celebrate(2500); } }
  if (a === 'pet') { n.happy = Math.min(100, n.happy + 8); n.xp += 1; petMsg = `${name} spinner nöjt.`; ISLAND_PET.poke(); }
  if (a === 'sleep') { n.energy = Math.min(100, n.energy + 35); petMsg = `${name} tog en tupplur. Zzz…`; ISLAND_PET.state = 'sleep'; }
  const before = lvl(n.xp - 0); savePN(n); if (lvl(n.xp) > lvl(n.xp - 3)) {} clearTimeout(window.__pmT); window.__pmT = setTimeout(() => { petMsg = ''; if (tab === 'pet') drawPetTab(); }, 3500); drawPetTab(); });
// XP när Claude blir klar och vid fokus
island.onSnapshot(x => { if (x.jobsToday > (window.__petJobs2 ?? x.jobsToday)) { const n = decay(); const L0 = lvl(n.xp); n.xp += 10; n.happy = Math.min(100, n.happy + 5); savePN(n); if (lvl(n.xp) > L0) { confetti(); petMsg = `${P.petName || 'Glimt'} nådde nivå ${lvl(n.xp)}!`; } } window.__petJobs2 = x.jobsToday; });
setInterval(() => { if (tab === 'pet' && !small) drawPetTab(); }, 1000);

// ön får aldrig scrollas (webbläsaren scrollar annars ön när en ruta får fokus medan ön växer)
(() => { const isl = document.querySelector('.island'), fix = el => { if (el.scrollTop || el.scrollLeft) { el.scrollTop = 0; el.scrollLeft = 0; } };
  isl.addEventListener('scroll', () => fix(isl)); document.querySelectorAll('.island > *').forEach(c => { if (!c.classList.contains('tab')) c.addEventListener('scroll', () => fix(c)); });
  const all = () => [isl, $('big'), document.querySelector('.tab')?.parentElement].filter(Boolean); all().forEach(el => el.addEventListener('scroll', () => fix(el)));
  document.addEventListener('focusin', () => requestAnimationFrame(() => all().forEach(fix))); setInterval(() => all().forEach(fix), 1000); })();

// mushjulet scrollar flikraden i sidled om den inte får plats
$('nav').addEventListener('wheel', e => { const n = $('nav'); if (n.scrollWidth > n.clientWidth) { e.preventDefault(); n.scrollLeft += e.deltaY || e.deltaX; } }, { passive: false });

// klicka på låtnamnet: kopiera "Artist – Låt"
document.addEventListener('click', async e => { const el = e.target.closest('[data-copysong]'); if (!el || !music) return;
  const t = [music.artist, music.title].filter(Boolean).join(' – '); if (!t || !(await island.copyText(t))) return;
  const old = el.textContent; el.textContent = '✓ Kopierat'; el.classList.add('copied'); setTimeout(() => { el.textContent = old; el.classList.remove('copied'); }, 1200); });

// flikraden: gör knapparna smalare steg för steg tills alla får plats (körs också när fönstret ändrar storlek)
function navFit() {
  const nv = $('nav'); if (!nv || !nv.clientWidth) return;
  nv.classList.remove('fit1', 'fit2', 'fit3');
  for (const c of ['fit1', 'fit2', 'fit3']) { if (nv.scrollWidth <= nv.clientWidth + 1) break; nv.classList.add(c); }
  nv.querySelector('button.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
try { new ResizeObserver(() => navFit()).observe($('nav')); } catch {}

// Bluetooth-enheternas batteri (hörlurar, mus …): visas i DATOR-rutan och som piller; säger till under 15 %
function devIcon(d) { const n = (d.name + ' ' + d.cls).toLowerCase(); return /mus|mouse/.test(n) ? '🖱' : /tangent|keyboard|keys/.test(n) ? '⌨' : /controller|gamepad|xbox|dualsense|dualshock|pad/.test(n) ? '🎮' : /audio|buds|head|hörlur|pods|arctis|wh-|wf-|jbl|sony|bose|sound/.test(n) ? '🎧' : '🔋'; }
(function () {
  if (!window.island?.devbat) return;
  const warned = new Set();
  const take = list => {
    window.DEVBAT = list || [];
    for (const d of window.DEVBAT) {
      if (d.level <= 15 && !warned.has(d.name)) { warned.add(d.name); say(`${devIcon(d)} ${d.name} har bara ${d.level}% batteri kvar`, { id: 'devbat', force: true, ms: 9000, mood: 'wait' }); }
      if (d.level >= 30) warned.delete(d.name);
    }
    try { if (tab === 'home') draw(); clock(); } catch {}
  };
  island.devbat.get().then(take); island.devbat.on(take);
})();

// Linux: ön säger själv när musen är över den (muspekarens position går inte att lita på över Wayland-fönster)
if (island.platform === 'linux') {
  let lxv = null; const lxs = v => { if (v !== lxv) { lxv = v; island.lxHover(v); } };
  document.addEventListener('mouseover', () => lxs(true)); document.addEventListener('mousemove', () => lxs(true));
  document.documentElement.addEventListener('mouseleave', () => lxs(false)); window.addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) lxs(false); }, 50));
}
