// Filer till Claude, tidslinje, ljudmixer, Glimts kompis och röst. Laddas sist.

// ================= filer till chatten =================
async function chatAttachFile(file) {
  cview = 'chat'; const r = await island.chatFile(file);
  if (!r.ok) { say(r.error || 'Kunde inte läsa filen.', { id: 'cfile', mood: 'wait', force: true, ms: 6000 }); return; }
  CH.file = r.kind === 'text' ? r : null; if (r.kind === 'image') CH.file = null;
  drawClaude(); setTimeout(() => $('cinp')?.focus({ preventScroll: true }), 50);
}
document.addEventListener('click', e => { if (e.target.closest('[data-cfilex]')) { CH.file = null; island.chatFileClear(); drawClaude(); } });

// ================= tidslinje =================
let TL = [], tlOpen = {};
const TL_IC = { start: '▶', you: '💬', read: '📖', edit: '✏️', run: '⚡', find: '🔎', web: '🌐', agent: '🤖', todo: '☑', tool: '🔧', ask: '✋', wait: '⏳', done: '✅', end: '⏹' };
async function loadTimeline() { TL = await island.timeline(); if (tab === 'claude' && cview === 'tid' && !small) { const b = $('tlbox'), st = b?.scrollTop; drawClaude(); if (b && $('tlbox')) $('tlbox').scrollTop = st; } }
island.onSnapshot(() => { if (tab === 'claude' && cview === 'tid') loadTimeline(); });
const _dc = drawClaude; drawClaude = function () { if (cview === 'tid' && !TL.length) island.timeline().then(t => { TL = t; if (t.length) _dc(); }); _dc(); };
function timelineHtml() {
  if (!TL.length) return '<div class="chint"><b>Inget har hänt idag än</b><div class="muted">När Claude Code jobbar syns varje steg här: vad du bad om, vilka filer som lästes och ändrades och vilka kommandon som kördes.</div></div>';
  const groups = new Map(); for (const x of TL) { const k = String(x.cwd || 'okänt').split(/[\\/]/).filter(Boolean).pop() || 'okänt'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
  const order = [...groups.entries()].sort((a, b) => b[1][b[1].length - 1].at - a[1][a[1].length - 1].at);
  const hhmm = t => new Date(t).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
  return order.map(([name, items], gi) => {
    const open = tlOpen[name] ?? gi === 0, jobs = items.filter(x => x.k === 'done').length, edits = new Set(items.filter(x => x.k === 'edit').map(x => x.t)).size;
    const shown = items.slice(-60);
    return `<div class="tlg"><button class="tlh" data-tlg="${esc(name)}"><span class="tla">${open ? '▾' : '▸'}</span><b>${esc(name)}</b><span class="muted">${hhmm(items[0].at)}–${hhmm(items[items.length - 1].at)} · ${jobs} jobb · ${edits} ändrade filer</span></button>
      ${open ? `<div class="tll">${items.length > shown.length ? `<div class="tli muted">… ${items.length - shown.length} tidigare steg</div>` : ''}${shown.map(x => `<div class="tli k-${x.k}"><span class="tlt">${hhmm(x.at)}</span><span class="tld">${TL_IC[x.k] || '•'}</span><span class="tlx">${x.k === 'you' ? '<b>Du:</b> ' : ''}${esc(x.t)}</span></div>`).join('')}</div>` : ''}</div>`;
  }).join('');
}
document.addEventListener('click', e => { const g = e.target.closest('[data-tlg]'); if (!g) return; const n = g.dataset.tlg; tlOpen[n] = !(tlOpen[n] ?? g === document.querySelector('[data-tlg]')); drawClaude(); });

// ================= ljudmixer (i stil med EarTrumpet: en sektion per ljudenhet) =================
let MIX = null, mixBusy = false, mixDrag = 0;
async function pollMix(cmd, a, b, c) {
  if (!cmd && (mixBusy || !mixOpen() || small || Date.now() - mixDrag < 600)) return;
  mixBusy = true; try { const r = await island.mix(cmd || 'list', a, b, c); if (r) MIX = r; } finally { mixBusy = false; } if (mixOpen()) drawMix();
}
const mixOpen = () => $('mixp')?.classList.contains('on');
setInterval(() => pollMix(), 500);
$('mixb').onclick = e => { e.stopPropagation(); const on = mixOpen(); closePops(); if (on) return; $('mixp').classList.add('on'); drawMix(); pollMix('list'); };
// ön blir större när mixern är öppen, så att alla enheter och appar får plats
new MutationObserver(() => { const o = mixOpen(); if (document.body.classList.contains('mixopen') !== o) { document.body.classList.toggle('mixopen', o); try { updateTall(); } catch {} } }).observe($('mixp'), { attributes: true, attributeFilter: ['class'] });
const SPK = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const mixDevIcon = n => /head|hörlur|lur|buds|airpods|arctis|hyperx|kraken|steelseries|corsair|astro|logitech g|wh-|wf-/i.test(n) ? '🎧' : /tv|hdmi|display|monitor|skärm|nvidia|amd high|lg|samsung/i.test(n) ? '🖥️' : /bluetooth|bt|jbl|sonos|bose|speaker|högtal/i.test(n) ? '🔊' : SPK;
function mixGroup(apps) { // samma app kan ha flera sessioner (t.ex. webbläsare): visa en rad per app
  const by = new Map(); for (const x of apps || []) { const k = x.sys ? 'sys' : x.pid; const o = by.get(k); if (!o) by.set(k, { ...x }); else { o.peak = Math.max(o.peak, x.peak); o.active = o.active || x.active; } }
  return [...by.values()].sort((a, b) => (a.sys - b.sys) || (b.active - a.active) || a.name.localeCompare(b.name, 'sv'));
}
const appIcon = a => a.icon ? `<img src="${a.icon}">` : a.sys ? '🔔' : `<span class="mxl1">${esc((a.name || '?')[0])}</span>`;
const mxRow = (key, icon, name, vol, mute, peak, sub, big) => `<div class="mxr ${big ? 'dev' : ''} ${mute ? 'muted' : ''}" data-mxr="${esc(key)}"><div class="mxi">${icon}</div><div class="mxn"><b title="${esc(name)}">${esc(name)}</b>${sub || ''}</div>
  <div class="mxs"><input type="range" min="0" max="100" value="${Math.round(vol * 100)}" data-mxv="${esc(key)}"><div class="mxp"><i style="width:${Math.round(Math.min(1, peak * 1.4) * 100)}%"></i></div></div>
  <span class="mxv mono">${Math.round(vol * 100)}</span><button class="mxm" data-mxm="${esc(key)}" title="${mute ? 'Slå på ljudet' : 'Stäng av ljudet'}">${mute ? '🔇' : '🔊'}</button></div>`;
// "SteelSeries Sonar - Media (SteelSeries Sonar Virtual Audio Device)" -> "SteelSeries Sonar - Media"
const mixShort = n => String(n || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || n;
function mixRouteMenu(btn) {
  document.querySelector('.mxmenu')?.remove(); const pid = +btn.dataset.mxroute; if (!pid) return;
  const app = (MIX?.apps || []).find(x => x.pid === pid), cur = app?.route || '';
  const devs = (MIX?.devices || []).slice().sort((a, b) => (b.def - a.def) || a.name.localeCompare(b.name, 'sv'));
  const m = document.createElement('div'); m.className = 'mxmenu';
  m.innerHTML = `<div class="mxmh">Spela ${esc(app?.name || 'appen')} på</div><button data-mxto="" class="${cur ? '' : 'on'}">⭐ Standardenheten <small>följer Windows</small></button>`
    + devs.map(d => `<button data-mxto="${esc(d.id)}" class="${cur === d.id ? 'on' : ''}">${mixDevIcon(d.name)} ${esc(mixShort(d.name))}${d.def ? ' <small>standard nu</small>' : ''}</button>`).join('');
  m.dataset.pid = pid; const p = $('mixp'); p.appendChild(m);
  const r = btn.getBoundingClientRect(), pr = p.getBoundingClientRect();
  m.style.left = Math.max(6, Math.min(pr.width - m.offsetWidth - 6, r.left - pr.left)) + 'px';
  const below = r.bottom - pr.top + 4; m.style.top = (below + m.offsetHeight < pr.height - 4 ? below : Math.max(4, r.top - pr.top - m.offsetHeight - 4)) + 'px';
}
function mixModel() {
  // nyckel: d|<enhet> för en enhet, a|<enhet>|<pid> för en app på en enhet
  const devs = (MIX?.devices || []).slice().sort((a, b) => (b.def - a.def) || (b.apps.some(x => x.active) - a.apps.some(x => x.active)) || a.name.localeCompare(b.name, 'sv'));
  const out = devs.map(d => ({ ...d, list: mixGroup(d.apps) }));
  // en app som har en vald enhet visas bara där (Windows behåller ofta en gammal tyst koppling på standardenheten)
  for (const d of out) d.list = d.list.filter(a => {
    if (a.sys || !a.route || a.route === d.id) return true;
    const T = out.find(x => x.id === a.route); if (!T) return true;
    if (!T.list.some(x => !x.sys && x.pid === a.pid) && !T.apps.some(x => !x.sys && x.pid === a.pid)) T.list.push({ ...a, keyDev: d.id });
    return false;
  });
  return out;
}
function mixFind(key) {
  const [t, id, pid] = key.split('|'); const d = (MIX?.devices || []).find(x => x.id === id); if (!d) return null;
  if (t === 'd') return d; return mixGroup(d.apps).find(a => String(a.sys ? 0 : a.pid) === pid) || null;
}
function drawMix() {
  const el = $('mixp'); if (!el || !mixOpen()) return;
  if (!MIX || MIX.error) el.dataset.keys = '';
  if (!MIX) { el.innerHTML = '<div class="chint"><b>Startar ljudmixern…</b></div>'; pollMix('list'); return; }
  if (MIX.error) { el.innerHTML = `<div class="chint"><b>Ljudmixern fungerar inte</b><div class="muted">${esc(MIX.error)}</div><button class="lbtn" data-mxretry style="margin-top:8px">Försök igen</button></div>`; return; }
  const devs = mixModel(), focused = document.activeElement?.dataset?.mxv;
  const keys = devs.map(d => 'd|' + d.id + ':' + d.def + ':' + d.list.map(a => (a.sys ? 0 : a.pid) + '>' + (a.route || '')).join('.')).join(',') + '|' + (MIX_SHOWQUIET ? 1 : 0);
  const list = el.querySelector('.mxl');
  if (el.dataset.keys === keys && list) { // samma innehåll: uppdatera bara värden (då ligger skrollen kvar och reglaget du drar i hoppar inte)
    for (const r of el.querySelectorAll('[data-mxr]')) {
      const key = r.dataset.mxr, x = mixFind(key); if (!x) continue;
      r.querySelector('.mxp i').style.width = Math.round(Math.min(1, x.peak * 1.4) * 100) + '%';
      if (focused === key) continue;
      const v = Math.round(x.vol * 100), inp = r.querySelector('input'); if (+inp.value !== v) inp.value = v; r.querySelector('.mxv').textContent = v;
      r.classList.toggle('muted', !!x.mute); const mb = r.querySelector('.mxm'); mb.textContent = x.mute ? '🔇' : '🔊';
      r.classList.toggle('quiet', key[0] === 'a' && !x.active);
    }
    return;
  }
  const st = list ? list.scrollTop : 0;
  el.innerHTML = `<div class="mix"><div class="mixh"><span>LJUDMIXER</span><span style="flex:1"></span><button class="lbtn mxq ${MIX_SHOWQUIET ? 'on' : ''}" data-mxquiet title="Visa även appar som är tysta just nu">Visa tysta</button></div><div class="mxl">${devs.map(d => {
    const apps = d.list.filter(a => MIX_SHOWQUIET || a.active || a.sys === false && a.peak > 0), hidden = d.list.length - apps.length;
    return `<div class="mxdev ${d.def ? 'def' : ''}">${mxRow("d|" + d.id, mixDevIcon(d.name), d.name || 'Ljudenhet', d.vol, d.mute, d.peak, d.def ? '<small class="mxdef">★ Standard</small>' : `<small><button class="mxmk" data-mxdef="${esc(d.id)}">Gör till standard</button></small>`, true)}
      <div class="mxapps">${apps.length ? apps.map(a => mxRow(`a|${a.keyDev || d.id}|${a.sys ? 0 : a.pid}`, appIcon(a), a.name || 'Okänd app', a.vol, a.mute, a.peak, a.sys ? '' : `<small><button class="mxrt ${a.route ? 'set' : ''}" data-mxroute="${a.pid}" title="Välj vilken ljudenhet ${esc(a.name || 'appen')} ska spela på">🔀 ${esc(a.route ? mixShort(devs.find(x => x.id === a.route)?.name || 'Annan enhet') : 'Följer standard')} ▾</button></small>`, false).replace('class="mxr ', `class="mxr ${a.active ? '' : 'quiet'} `)).join('')
        : `<div class="mxnone">${hidden ? `${hidden} tysta ${hidden === 1 ? 'app' : 'appar'}` : 'Inga appar spelar här'}</div>`}</div></div>`;
  }).join('') || '<div class="muted" style="padding:10px">Hittar inga ljudenheter.</div>'}</div></div>`;
  el.dataset.keys = keys; const nl = el.querySelector('.mxl'); if (nl) nl.scrollTop = st;
}
let MIX_SHOWQUIET = false;
function mixSend(key, kind, val) {
  const [t, id, pid] = key.split('|');
  if (t === 'd') return kind === 'vol' ? island.mix('dset', id, val) : pollMix('dmute', id, val);
  return kind === 'vol' ? island.mix('aset', id, +pid, val) : pollMix('amute', id, +pid, val);
}
document.addEventListener('input', e => { const key = e.target.dataset?.mxv; if (key == null) return; mixDrag = Date.now(); const v = +e.target.value; e.target.closest('.mxr').querySelector('.mxv').textContent = v;
  clearTimeout(e.target._t); e.target._t = setTimeout(() => mixSend(key, 'vol', v), 50); });
document.addEventListener('change', e => { const key = e.target.dataset?.mxv; if (key == null) return; e.target.blur(); setTimeout(() => pollMix('list'), 150); });
// skrolla över ett reglage för att ändra 2 % i taget (som i EarTrumpet)
document.addEventListener('wheel', e => { const inp = e.target.closest?.('.mxr')?.querySelector('input[data-mxv]'); if (!inp || !mixOpen()) return; e.preventDefault();
  inp.value = Math.max(0, Math.min(100, +inp.value + (e.deltaY < 0 ? 2 : -2))); inp.dispatchEvent(new Event('input', { bubbles: true })); }, { passive: false });
document.addEventListener('click', e => {
  const m = e.target.closest('[data-mxm]'); if (m) { const key = m.dataset.mxm, x = mixFind(key); mixSend(key, 'mute', !x?.mute); return; }
  const rt = e.target.closest('[data-mxroute]'); if (rt) { e.stopPropagation(); if (document.querySelector('.mxmenu')?.dataset.pid === rt.dataset.mxroute) { document.querySelector('.mxmenu').remove(); return; } mixRouteMenu(rt); return; }
  const to = e.target.closest('[data-mxto]'); if (to) { e.stopPropagation(); const menu = to.closest('.mxmenu'), pid = +menu.dataset.pid; menu.remove();
    const b = document.querySelector(`[data-mxroute="${pid}"]`); if (b) b.textContent = '🔀 Byter…'; $('mixp').dataset.keys = ''; pollMix('route', pid, to.dataset.mxto); return; }
  if (!e.target.closest('.mxmenu')) document.querySelector('.mxmenu')?.remove();
  const d = e.target.closest('[data-mxdef]'); if (d) { d.textContent = 'Byter…'; pollMix('default', d.dataset.mxdef); return; }
  if (e.target.closest('[data-mxquiet]')) { MIX_SHOWQUIET = !MIX_SHOWQUIET; drawMix(); return; }
  if (e.target.closest('[data-mxretry]')) { MIX = null; $('mixp').dataset.keys = ''; $('mixp').innerHTML = '<div class="chint"><b>Startar ljudmixern…</b></div>'; pollMix('retry'); }
});

// ================= Glimts kompis =================
const BUDDY = { katt: ['Katten Måns', '🐱', { lvl: 4 }], spoke: ['Spöket Boo', '👻', { lvl: 8 }], pingvin: ['Pingvinen Pip', '🐧', { jul: 20 }] };
const buddyOwned = k => BUDDY[k][2].lvl ? petLevel() >= BUDDY[k][2].lvl : LS.get('acc-owned', []).includes(k);
const _dpt2 = drawPetTab;
drawPetTab = function () {
  _dpt2(); if (petView !== 'war') return;
  const g = document.querySelector('#t-pet .wgrid'); if (!g) return;
  g.insertAdjacentHTML('beforeend', '<div class="wsec">KOMPISAR</div>' + Object.entries(BUDDY).map(([k, [name, em, req]]) => { const own = buddyOwned(k), on = P.buddy === k;
    return `<button class="wchip ${on ? 'on' : ''} ${own ? '' : 'locked'}" ${own ? `data-buddy="${k}"` : ''}><span>${own ? em : '🔒'}</span><div class="wn"><b>${name}</b>${own ? '' : `<small>${req.lvl ? 'Nivå ' + req.lvl : 'Lucka ' + req.jul}</small>`}</div></button>`; }).join(''));
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-buddy]'); if (b) { const k = b.dataset.buddy; island.setPrefs({ buddy: P.buddy === k ? '' : k }).then(() => { lastPetHtml = ''; setTimeout(drawPetTab, 60); if (P.buddy === k) say(`${BUDDY[k][0]} hänger med ${petName()} nu! ${BUDDY[k][1]}`, { id: 'buddy', ms: 5000 }); }); return; }
  const p = e.target.closest('[data-budpoke]'); if (p) { e.stopPropagation(); const s = p.querySelector('.buddy'); s?.classList.remove('hop'); void s?.getBoundingClientRect(); s?.classList.add('hop'); }
}, true);
// nya kompisar via nivå säger Glimt till om
let budSeen = LS.get('buddy-seen', null);
setInterval(() => { const own = Object.keys(BUDDY).filter(buddyOwned); if (budSeen === null) { budSeen = own; LS.set('buddy-seen', own); return; }
  const fresh = own.filter(k => !budSeen.includes(k)); if (!fresh.length) return; budSeen = own; LS.set('buddy-seen', own);
  const k = fresh[0]; say(`Jag fick en kompis: ${BUDDY[k][0]}! ${BUDDY[k][1]}`, { id: 'budnew', mood: 'happy', ms: 12000, buttons: [['Ta med', () => island.setPrefs({ buddy: k })]] }); }, 6000);
// julkalenderns lucka 20 ger pingvinen
JUL[20] = { t: 'acc', k: 'pingvin', txt: 'En kompis till Glimt: Pingvinen Pip! Välj den under Glimt → Kläder → Kompisar.' };

// ================= Glimts röst =================
let VCTX = null;
function chirp(text) {
  if (!P.sound || P.petVoice === 'off' || document.body.classList.contains('ghost')) return;
  try {
    VCTX = VCTX || new AudioContext(); const c = VCTX, now = c.currentTime + .02, vol = (P.petVoiceVol / 100) * ((P.volume ?? 70) / 100) * .22;
    const n = Math.max(2, Math.min(9, Math.ceil(String(text).replace(/[^\p{L}\p{N}]/gu, '').length / 5)));
    const soft = P.petVoice === 'soft', base = soft ? 420 : 700, step = soft ? .085 : .068;
    let seed = [...String(text)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
    const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296;
    for (let i = 0; i < n; i++) {
      const t = now + i * step, o = c.createOscillator(), g = c.createGain(), f = base * (0.85 + rnd() * 0.5) * (i === n - 1 && /\?$/.test(text.trim()) ? 1.3 : 1);
      o.type = soft ? 'sine' : 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (soft ? 1.06 : 1.18), t + step * .8);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + step * .9);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + step);
    }
  } catch {}
}
const _nb = nextBubble; nextBubble = function () { _nb(); if (bubCur && !bubCur.sound) chirp(bubCur.text); };
document.addEventListener('click', e => { if (e.target.closest('[data-cv2="tid"]')) setTimeout(loadTimeline, 0); });
