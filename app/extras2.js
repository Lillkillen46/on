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

// ================= ljudmixer =================
let MIX = null, mixBusy = false, mixDrag = 0;
async function pollMix(cmd, a, b) {
  if (!cmd && (mixBusy || !mixOpen() || small || Date.now() - mixDrag < 600)) return;
  mixBusy = true; try { const r = await island.mix(cmd || 'list', a, b); if (r) MIX = r; } finally { mixBusy = false; } if (mixOpen()) drawMix();
}
const mixOpen = () => $('mixp')?.classList.contains('on');
setInterval(() => pollMix(), 700);
$('mixb').onclick = e => { e.stopPropagation(); const on = mixOpen(); closePops(); if (on) return; $('mixp').classList.add('on'); drawMix(); pollMix('list'); };
function mixApps() {
  const by = new Map(); for (const x of MIX?.apps || []) { const k = x.sys ? 'sys' : x.pid; const o = by.get(k); const devs = !x.def && x.dev ? [x.dev] : [];
    if (!o) by.set(k, { ...x, devs }); else { o.peak = Math.max(o.peak, x.peak); o.active = o.active || x.active; for (const d of devs) if (!o.devs.includes(d)) o.devs.push(d); if (x.active && !o.activeVol) { o.vol = x.vol; o.mute = x.mute; o.activeVol = true; } } }
  return [...by.values()].sort((a, b) => (a.sys - b.sys) || a.name.localeCompare(b.name, 'sv')); // fast ordning så att listan inte hoppar
}
const mixRow = (id, icon, name, vol, mute, peak, sub = '') => `<div class="mxr ${mute ? 'muted' : ''}" data-mxr="${id}"><div class="mxi">${icon}</div><div class="mxn"><b>${esc(name)}</b>${sub}</div>
  <div class="mxs"><input type="range" min="0" max="100" value="${Math.round(vol * 100)}" data-mxv="${id}"><div class="mxp"><i style="width:${Math.round(Math.min(1, peak * 1.4) * 100)}%"></i></div></div>
  <span class="mxv mono">${Math.round(vol * 100)}</span><button class="mxm" data-mxm="${id}" title="${mute ? 'Slå på ljudet' : 'Stäng av ljudet'}">${mute ? '🔇' : '🔊'}</button></div>`;
function drawMix() {
  const el = $('mixp'); if (!el || !mixOpen()) return;
  if (!MIX || MIX.error) el.dataset.keys = '';
  if (!MIX) { el.innerHTML = '<div class="chint"><b>Startar ljudmixern…</b></div>'; pollMix('list'); return; }
  if (MIX.error) { el.innerHTML = `<div class="chint"><b>Ljudmixern fungerar inte</b><div class="muted">${esc(MIX.error)}</div><button class="lbtn" data-mxretry style="margin-top:8px">Försök igen</button></div>`; return; }
  const apps = mixApps(), focused = document.activeElement?.dataset?.mxv;
  const html = `<div class="mix"><div class="mixh">LJUDMIXER</div>${mixRow('m', '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>', 'Huvudvolym', MIX.master.vol, MIX.master.mute, MIX.master.peak)}
    <div class="mxl">${apps.length ? apps.map(a => mixRow(a.sys ? 'sys' : a.pid, a.icon ? `<img src="${a.icon}">` : a.sys ? '🔔' : `<span class="mxl1">${esc((a.name || '?')[0])}</span>`, a.name || 'Okänd app', a.vol, a.mute, a.peak, (a.devs?.length ? `<small class="mxd">🎧 ${esc(a.devs.join(', ').slice(0, 40))}</small>` : '') + (a.active ? '' : '<small>tyst just nu</small>'))).join('')
      : '<div class="muted" style="padding:10px">Inga appar spelar ljud just nu.</div>'}</div></div>`;
  // samma appar som förut: uppdatera bara värdena på plats (då ligger scrollen kvar)
  const keys = ['m', ...apps.map(a => String(a.sys ? 'sys' : a.pid))].join(','), list = el.querySelector('.mxl');
  if (el.dataset.keys === keys && list) {
    for (const r of el.querySelectorAll('[data-mxr]')) {
      const id = r.dataset.mxr, x = id === 'm' ? MIX.master : apps.find(a => String(a.sys ? 'sys' : a.pid) === id); if (!x) continue;
      r.querySelector('.mxp i').style.width = Math.round(Math.min(1, x.peak * 1.4) * 100) + '%';
      if (focused === id) continue;
      const v = Math.round(x.vol * 100), inp = r.querySelector('input'); if (+inp.value !== v) inp.value = v; r.querySelector('.mxv').textContent = v;
      r.classList.toggle('muted', !!x.mute); const mb = r.querySelector('.mxm'); mb.textContent = x.mute ? '🔇' : '🔊'; mb.title = x.mute ? 'Slå på ljudet' : 'Stäng av ljudet';
      const sm = r.querySelector('.mxn small:not(.mxd)'), quiet = id !== 'm' && !x.active;
      if (quiet && !sm) r.querySelector('.mxn').insertAdjacentHTML('beforeend', '<small>tyst just nu</small>'); else if (!quiet && sm) sm.remove();
    }
    return;
  }
  const st = list ? list.scrollTop : 0;
  el.innerHTML = html; el.dataset.keys = keys; const nl = el.querySelector('.mxl'); if (nl) nl.scrollTop = st;
}
const pidOf = id => id === 'sys' ? 0 : +id;
document.addEventListener('input', e => { const id = e.target.dataset?.mxv; if (id == null) return; mixDrag = Date.now(); const v = +e.target.value; e.target.closest('.mxr').querySelector('.mxv').textContent = v;
  clearTimeout(e.target._t); e.target._t = setTimeout(() => id === 'm' ? island.mix('master', v) : island.mix('set', pidOf(id), v), 60); });
document.addEventListener('change', e => { const id = e.target.dataset?.mxv; if (id == null) return; e.target.blur(); setTimeout(() => pollMix('list'), 150); });
document.addEventListener('click', e => {
  const m = e.target.closest('[data-mxm]'); if (m) { const id = m.dataset.mxm; if (id === 'm') pollMix('mmute', !MIX.master.mute); else { const a = mixApps().find(x => String(x.sys ? 'sys' : x.pid) === id); pollMix('mute', pidOf(id), !a?.mute); } return; }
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
