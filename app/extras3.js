// FiveM-server, Glimts födelsedag och mat, firanden, väderanimation och dagens fakta. Laddas sist.

// ================= FiveM =================
var FX = null; let fxRes = '';
island.fivem.on(x => { FX = x; if (tab === 'fivem') drawFivem(); if ((P.widgets || []).some(w => w.t === 'fivem') && tab === 'home') draw(); });
island.fivem.onChange(x => { if (!EV('fivem')) return;
  say(x.online ? `🟢 ${x.name || 'Servern'} är uppe igen!` : `🔴 ${x.name || FX?.name || 'Servern'} svarar inte!`, { id: 'fivem', mood: x.online ? 'happy' : 'wait', force: true, urgent: !x.online, ms: x.online ? 7000 : 0, sound: !x.online && P.sound, buttons: x.online ? [] : [['Öppna txAdmin', () => island.fivem.tx()], ['OK', () => {}]] }); });
setTimeout(() => { if (P.fivemAddr) island.fivem.status().then(x => FX = x); }, 2500);
setInterval(() => { if (tab === 'fivem' && !small && P.fivemAddr) island.fivem.status(); }, 6000);
const fxDot = x => `<i class="fxdot ${x?.online ? 'on' : 'off'}"></i>`;
function drawFivem() {
  const el = $('t-fivem'); if (!el) return;
  if (!P.fivemAddr) { el.innerHTML = '<div class="chint"><b>Koppla din FiveM-server</b><div class="muted">Skriv in serverns adress under Inställningar → FiveM-server, så syns status och spelare här.</div><button class="lbtn" data-q="set" style="margin-top:8px">Öppna inställningar</button></div>'; return; }
  const x = FX; if (!x) { el.innerHTML = '<div class="chint"><b>Kollar servern…</b></div>'; island.fivem.status(); return; }
  const res = (P.fivemRes || '').split(/,\s*/).filter(Boolean);
  el.innerHTML = `<div class="fxv"><div class="fxl">
      <div class="fxst">${fxDot(x)}<b>${x.online ? 'Online' : 'Nere'}</b>${x.online ? `<span class="muted mono">${x.ms} ms</span>` : ''}</div>
      <div class="fxn ell" title="${esc(x.name || x.addr)}">${esc(x.name || x.addr)}</div>
      ${x.online ? `<div class="fxp"><b class="mono">${x.clients}</b><span class="muted"> / ${x.max || '?'} spelare</span></div><div class="mini" style="--c:#3ddc97;margin:3px 0 6px"><i style="width:${x.max ? Math.min(100, x.clients / x.max * 100) : 0}%"></i></div>`
        : `<div class="muted" style="font-size:12px;margin:4px 0 8px">${esc(x.error || 'Svarar inte')}</div>`}
      <div class="fxb"><button class="lbtn" data-fx="connect">▶ Anslut</button>${x.tx ? '<button class="lbtn" data-fx="tx">txAdmin</button>' : ''}</div>
      ${x.rcon && res.length ? `<div class="fxb" style="margin-top:6px"><select id="fxres">${res.map(r => `<option ${fxRes === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select><button class="lbtn" data-fx="restart">↻ Starta om</button></div>` : ''}
    </div><div class="fxr"><div class="k">SPELARE${x.online ? ' · ' + x.players.length : ''}</div><div class="fxlist">${x.online && x.players.length ? x.players.map(p => `<div class="fxpl"><span class="mono muted">${p.id}</span><span class="ell">${esc(p.name)}</span><span class="mono ${p.ping > 150 ? 'hotp' : 'muted'}">${p.ping} ms</span></div>`).join('')
      : `<div class="muted" style="font-size:12px;padding:6px 0">${!x.online ? '–' : x.hidden ? `${x.clients} inne, men servern visar inte namnen (players.json är avstängd i server.cfg).` : 'Ingen är inne just nu.'}</div>`}
      ${x.online && x.recent?.length ? `<div class="k" style="margin-top:8px">SENAST INNE</div>${x.recent.map(p => `<div class="fxrc"><span class="ell muted">${esc(p.name)}</span><span class="mono muted">${fxAgo(p.at)}</span></div>`).join('')}` : ''}</div></div></div>`;
}
function fxAgo(t) { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'nyss' : m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' d'; }
document.addEventListener('change', e => { if (e.target.id === 'fxres') fxRes = e.target.value; });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-fx]'); if (!b) return; const a = b.dataset.fx;
  if (a === 'connect') island.fivem.connect(); if (a === 'tx') island.fivem.tx();
  if (a === 'restart') { const r = $('fxres')?.value; if (!r) return; b.disabled = true; b.textContent = 'Startar om…'; const res = await island.fivem.restart(r);
    say(res.ok ? `↻ ${r} startades om.` : 'Gick inte: ' + res.error, { id: 'fxr', force: true, mood: res.ok ? 'happy' : 'wait', ms: 6000 }); drawFivem(); }
});
const _draw4 = draw; draw = function () { _draw4(); if (tab === 'fivem') drawFivem(); };
const _wh3 = widgetHtml; widgetHtml = function (w, s, st) {
  if (w.t === 'quote') return quoteWidget(w);
  if (w.t !== 'fivem') return _wh3(w, s, st);
  const x = FX; return `<div class="wg w${w.w}" data-go="fivem"><div class="k">FIVEM</div>${!P.fivemAddr ? '<div class="sub">Inte kopplad</div>' : !x ? '<div class="sub">…</div>'
    : `<div class="row2">${fxDot(x)}<div class="big mono">${x.online ? `${x.clients}<small style="font-size:.55em;color:#8b8b95">/${x.max || '?'}</small>` : 'Nere'}</div></div><div class="sub ell">${esc(x.online ? x.name : (x.error || 'Svarar inte'))}</div>`}</div>`;
};
WNAMES.fivem = 'FiveM'; WNAMES.quote = 'Dagens fakta';
// ================= Glimts födelsedag =================
if (!LS.get('pet-born', '')) LS.set('pet-born', new Date().toLocaleDateString('sv-SE'));
const bornDate = () => new Date((P.petBirthday || LS.get('pet-born', '')) + 'T12:00:00');
function petAge() { const b = bornDate(), n = new Date(); if (isNaN(b)) return null;
  let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth(); if (n.getDate() < b.getDate()) m--;
  const days = Math.floor((new Date(n.toDateString()) - new Date(b.toDateString())) / 86400000);
  return { m: Math.max(0, m), y: Math.floor(Math.max(0, m) / 12), days, bday: n.getMonth() === b.getMonth() && n.getDate() === b.getDate() && n.getFullYear() > b.getFullYear(), mday: n.getDate() === b.getDate() && m > 0 && m % 12 !== 0 }; }
const ageText = a => !a ? '' : a.y >= 1 ? `${a.y} år${a.m % 12 ? ' och ' + (a.m % 12) + ' mån' : ''}` : a.m >= 1 ? `${a.m} mån` : `${a.days} ${a.days === 1 ? 'dag' : 'dagar'}`;
function birthdayCheck() {
  const a = petAge(); if (!a) return; ISLAND_PET.party = a.bday;
  const key = 'bday-' + new Date().toDateString(); if (LS.get(key, false) || !P.pet) return;
  if (a.bday) { LS.set(key, true); confetti(); ISLAND_PET.celebrate(4000); const p = decay(); p.happy = 100; p.xp += 25; savePN(p);
    say(`🎂 Jag fyller ${a.y} år idag! Tack för att du tar hand om mig. Du kan ge mig tårta under Mata.`, { id: 'bday', mood: 'happy', force: true, ms: 15000, sound: false }); }
  else if (a.mday) { LS.set(key, true); say(`🎈 Jag fyller ${a.m} månader idag!`, { id: 'mday', mood: 'happy', ms: 8000 }); }
}
setTimeout(birthdayCheck, 6000); setInterval(birthdayCheck, 60000);
const _dpt3 = drawPetTab;
drawPetTab = function () {
  _dpt3(); const h = document.querySelector('#t-pet .phead .mono'); const a = petAge();
  if (h && a && petView !== 'war' && petView !== 'food') h.insertAdjacentHTML('afterend', `<span class="muted" style="font-size:11px">${a.bday ? '🎂 fyller år idag!' : '· ' + ageText(a)}</span>`);
  if (petView === 'food') drawFood();
};

// ================= mat =================
const FOOD = [
  ['apple', 'Äpple', '🍎', 0, { full: 15, happy: 2, xp: 1 }], ['cookie', 'Kaka', '🍪', 0, { full: 20, happy: 4, xp: 2 }],
  ['ginger', 'Pepparkaka', '⭐', 2, { full: 18, happy: 8, xp: 3 }], ['pizza', 'Pizza', '🍕', 3, { full: 40, happy: 10, xp: 4 }],
  ['icecream', 'Glass', '🍨', 4, { full: 15, happy: 18, xp: 4 }], ['sushi', 'Sushi', '🍣', 5, { full: 30, happy: 15, xp: 6 }],
  ['tacos', 'Tacos', '🌮', 7, { full: 35, happy: 14, xp: 5 }], ['cake', 'Tårta', '🎂', 10, { full: 25, happy: 30, xp: 10 }],
];
const foodOk = f => petLevel() >= f[3] || (f[0] === 'cake' && petAge()?.bday);
const foodBonus = f => { const d = new Date(); return (f[0] === 'ginger' && d.getMonth() === 11) ? ['Pepparkakor i december, dubbel glädje!', 2, 1] : (f[0] === 'tacos' && d.getDay() === 5) ? ['Fredagstacos, dubbel XP!', 1, 2] : null; };
document.addEventListener('click', e => { const b = e.target.closest('[data-pa="feed"]'); if (!b) return; e.stopImmediatePropagation(); petView = 'food'; drawPetTab(); }, true);
function drawFood() {
  const box = document.querySelector('#t-pet .pinfo'); if (!box) return; const L = petLevel(), n = PN();
  box.innerHTML = `<div class="phead"><b>Mata</b><span class="muted mono">MÄTT ${Math.round(n.full)}%</span><span style="flex:1"></span><button class="lbtn pwbtn" data-foodx>Klar</button></div>
    <div class="wgrid">${FOOD.map(f => { const ok = foodOk(f), bo = foodBonus(f);
      return `<button class="wchip ${ok ? '' : 'locked'} ${bo ? 'on' : ''}" ${ok ? `data-food="${f[0]}"` : ''} title="${ok ? `+${f[4].full} mätt · +${f[4].happy} glad · +${f[4].xp} XP${bo ? ' · ' + bo[0] : ''}` : ''}"><span>${ok ? f[2] : '🔒'}</span><div class="wn"><b>${f[1]}</b><small>${ok ? (bo ? (bo[1] > 1 ? '×2 glädje' : '×2 XP') : `+${f[4].xp} XP`) : f[0] === 'cake' ? 'Nivå 10 / födelsedag' : 'Nivå ' + f[3]}</small></div></button>`; }).join('')}</div>`;
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-foodx]')) { petView = ''; drawPetTab(); return; }
  const b = e.target.closest('[data-food]'); if (!b) return; const f = FOOD.find(x => x[0] === b.dataset.food); if (!f) return;
  const n = decay(), name = petName(), bo = foodBonus(f) || [null, 1, 1];
  if (n.full > 95) { petMsg = `${name} är proppmätt!`; say(`Jag orkar inte mer… 🫃`, { id: 'food', ms: 3000 }); return; }
  n.full = Math.min(100, n.full + f[4].full); n.happy = Math.min(100, n.happy + f[4].happy * bo[1]); n.xp += f[4].xp * bo[2]; savePN(n);
  const big = document.querySelector('#t-pet .pbig'), r = big?.getBoundingClientRect(), br = b.getBoundingClientRect();
  if (r) { const fl = document.createElement('div'); fl.className = 'foodfly'; fl.textContent = f[2]; fl.style.left = br.left + 'px'; fl.style.top = br.top + 'px'; document.body.appendChild(fl);
    requestAnimationFrame(() => { fl.style.left = (r.left + r.width / 2 - 14) + 'px'; fl.style.top = (r.top + r.height * .55) + 'px'; fl.style.transform = 'scale(.3)'; fl.style.opacity = '.2'; });
    setTimeout(() => fl.remove(), 700); }
  setTimeout(() => { ISLAND_PET.celebrate(1800); const lines = { pizza: 'Pizza! Min favorit! 🍕', sushi: 'Oj, sushi! Så fint! 🍣', tacos: 'Tacos! 🌮', cake: 'Tårta!! 🎂', icecream: 'Kallt och gott! 🍨', ginger: 'Mums, pepparkaka!', apple: 'Krisp! 🍎', cookie: 'Mums! 🍪' };
    say(lines[f[0]] + (bo[0] ? ' ' + foodBonus(f)[0] : ''), { id: 'food', mood: 'happy', ms: 3500 }); drawPetTab(); }, 650);
});

// ================= firanden =================
function totals() { let jobs = 0, focus = 0; for (const d of Object.values(STATS || {})) { jobs += d.jobs || 0; focus += d.focus || 0; } return { jobs, focus: focus / 3600 }; }
function celebrate(text, id) { if (!P.celebrate) return; confetti(); ISLAND_PET.celebrate(3500); say(text, { id, mood: 'happy', force: true, ms: 10000 }); }
setInterval(() => {
  if (!P.celebrate) return; const t = totals(), d = new Date();
  const jm = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000].filter(x => t.jobs >= x).pop() || 0, js = LS.get('cel-jobs', null);
  if (js === null) LS.set('cel-jobs', jm); else if (jm > js) { LS.set('cel-jobs', jm); celebrate(`🎉 ${jm} jobb med Claude totalt! Bra jobbat!`, 'celj'); }
  const fm = [1, 5, 10, 25, 50, 100, 250].filter(x => t.focus >= x).pop() || 0, fs = LS.get('cel-focus', null);
  if (fs === null) LS.set('cel-focus', fm); else if (fm > fs) { LS.set('cel-focus', fm); celebrate(`⏱ ${fm} timmar fokus totalt!`, 'celf'); }
  const fk = 'cel-fri-' + d.toDateString();
  if (d.getDay() === 5 && d.getHours() >= 17 && !LS.get(fk, false) && small) { LS.set(fk, true); celebrate('🍿 Fredagsmys! Bra kämpat den här veckan.', 'celfri'); }
  const nk = 'cel-ny-' + d.getFullYear();
  if (d.getMonth() === 0 && d.getDate() === 1 && d.getHours() < 2 && !LS.get(nk, false)) { LS.set(nk, true); celebrate(`🎆 Gott nytt ${d.getFullYear()}!`, 'celny'); }
}, 20000);
// konfetti när Glimt går upp i nivå
let lvlCel = null; setInterval(() => { const L = petLevel(); if (lvlCel !== null && L > lvlCel && P.celebrate) confetti(); lvlCel = L; }, 4000);

// ================= väderanimation =================
const wxc = document.createElement('canvas'); wxc.id = 'wxfx'; document.querySelector('.island').prepend(wxc);
let WXP = [], wxKind = '', wxT = 0, wxFlash = 0;
function wxKindOf() {
  if (!P.weatherFx || !WX || WX.error) return ''; const c = +WX.code;
  if (c >= 95) return 'storm'; if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow'; if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
  if (c === 45 || c === 48) return 'fog'; if (c === 2 || c === 3) return 'cloud'; return WX.day === false || WX.day === 0 ? 'stars' : 'sun';
}
function wxSeed(kind, w, h) {
  const n = { rain: 45, storm: 60, snow: 32, cloud: 4, fog: 3, stars: 30, sun: 0 }[kind] || 0;
  WXP = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, v: .6 + Math.random() * .8, r: Math.random(), p: Math.random() * 6.28 }));
}
let wxRaf = 0;
const wxWant = () => !(small || document.body.classList.contains('lite') || document.body.classList.contains('ghost') || document.hidden) && wxKindOf();
function wxFrame(t) {
  wxRaf = 0; const kind = wxWant() || '';
  if (!kind) { if (wxKind) { wxc.getContext('2d').clearRect(0, 0, wxc.width, wxc.height); wxKind = ''; } return; } // stannar tills vädret ska synas igen
  wxRaf = requestAnimationFrame(wxFrame); if (t - wxT < 66) return; const dt = Math.min(3, (t - wxT) / 16.7); wxT = t;
  const k = (P.weatherFxStr || 60) / 100;
  const w = wxc.clientWidth, h = wxc.clientHeight; if (!w) return;
  if (wxc.width !== (w >> 1) || kind !== wxKind) { wxc.width = w >> 1; wxc.height = h >> 1; wxKind = kind; wxSeed(kind, w, h); } // halv upplösning: en fjärdedel så mycket att rita
  const g = wxc.getContext('2d'); g.setTransform(.5, 0, 0, .5, 0, 0); g.clearRect(0, 0, w, h); if (!kind) return;
  if (kind === 'rain' || kind === 'storm') { g.strokeStyle = `rgba(160,190,255,${.28 * k})`; g.lineWidth = 2; g.beginPath();
    for (const p of WXP) { p.y += 9 * p.v * dt; p.x -= 1.6 * p.v * dt; if (p.y > h) { p.y = -12; p.x = Math.random() * (w + 40); } g.moveTo(p.x, p.y); g.lineTo(p.x + 2.2, p.y - 11 * p.v); } g.stroke();
    if (kind === 'storm') { if (Math.random() < .004 * dt) wxFlash = 1; if (wxFlash > 0) { g.fillStyle = `rgba(220,230,255,${wxFlash * .22 * k})`; g.fillRect(0, 0, w, h); wxFlash -= .08 * dt; } } }
  if (kind === 'snow') { g.fillStyle = `rgba(255,255,255,${.55 * k})`;
    for (const p of WXP) { p.y += .8 * p.v * dt; p.p += .03 * dt; p.x += Math.sin(p.p) * .4 * dt; if (p.y > h) { p.y = -4; p.x = Math.random() * w; } g.beginPath(); g.arc(p.x, p.y, 1 + p.r * 1.6, 0, 6.28); g.fill(); } }
  if (kind === 'stars') for (const p of WXP) { p.p += .03 * dt; g.fillStyle = `rgba(255,255,255,${(.15 + .35 * (.5 + .5 * Math.sin(p.p))) * k})`; g.fillRect(p.x, p.y * .7, 1.3, 1.3); }
  if (kind === 'sun') { const r = Math.max(w, h) * .55, s = .5 + .5 * Math.sin(t / 2400), gr = g.createRadialGradient(w * .9, -h * .1, 0, w * .9, -h * .1, r);
    gr.addColorStop(0, `rgba(255,200,90,${(.22 + .06 * s) * k})`); gr.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  if (kind === 'cloud' || kind === 'fog') for (const p of WXP) { p.x += .15 * p.v * dt; if (p.x > w + 160) p.x = -160;
    const cy = kind === 'fog' ? h * (.35 + p.r * .6) : h * (.08 + p.r * .35), gr = g.createRadialGradient(p.x, cy, 0, p.x, cy, kind === 'fog' ? 220 : 120);
    gr.addColorStop(0, `rgba(200,205,220,${(kind === 'fog' ? .11 : .09) * k})`); gr.addColorStop(1, 'rgba(200,205,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
}
setInterval(() => { if (!wxRaf && wxWant()) wxRaf = requestAnimationFrame(wxFrame); }, 500);

// ================= dagens fakta =================
const QUOTES = {
  fakta: ['En blixt är ungefär fem gånger varmare än solens yta.', 'Honung blir i princip aldrig dålig om den förvaras torrt.', 'Sverige har över 260 000 öar.', 'Bläckfiskar har tre hjärtan.', 'Ett dygn på Venus är längre än ett år på Venus.',
    'Botaniskt sett är bananer bär, men jordgubbar är det inte.', 'Ada Lovelace skrev det som räknas som världens första datorprogram, på 1840-talet.', 'Ordet bugg blev känt 1947 när en mal hittades i datorn Harvard Mark II.',
    'Solljuset tar ungefär åtta minuter att nå jorden.', 'Allemansrätten skrevs in i Sveriges grundlag 1994.', 'Hjärtat slår ungefär 100 000 gånger per dygn.', 'Det finns fler möjliga schackpartier än atomer i det observerbara universum.',
    'Världens första webbsida publicerades 1991.', 'Ett stjärnfall är oftast ett litet korn från rymden som brinner upp i atmosfären.', 'Vatten utvidgar sig när det fryser, därför flyter is.'],
  citat: ['"Talk is cheap. Show me the code." – Linus Torvalds', '"Premature optimization is the root of all evil." – Donald Knuth', '"Simplicity is prerequisite for reliability." – Edsger W. Dijkstra',
    '"Programs must be written for people to read, and only incidentally for machines to execute." – Harold Abelson', '"Any fool can write code that a computer can understand. Good programmers write code that humans can understand." – Martin Fowler',
    '"The best way to predict the future is to invent it." – Alan Kay', '"Make it work, make it right, make it fast." – Kent Beck', '"There are only two hard things in Computer Science: cache invalidation and naming things." – Phil Karlton'],
  kod: ['Lua: local-variabler är snabbare än globala. Skriv local så ofta du kan.', 'Lua: tabeller börjar på index 1, inte 0.', 'FiveM: PlayerPedId() är snabbare än GetPlayerPed(-1).', 'FiveM: Wait(0) i en loop körs varje bildruta. Vänta längre när du kan.',
    'FiveM: ensure i server.cfg startar resursen, eller startar om den om den redan kör.', 'Git: git add -p låter dig välja exakt vilka ändringar som ska med.', 'Windows: Win+V öppnar urklippshistoriken.', 'Windows: Win+Shift+S tar ett skärmklipp.',
    'PowerShell: Get-Help <kommando> -Examples visar exempel.', 'SQL: ett index på kolumnerna i WHERE gör frågor mycket snabbare.', 'C#: använd StringBuilder när du bygger långa strängar i en loop.', 'Python: enumerate() ger både index och värde i en loop.',
    'JavaScript: a?.b?.c kraschar inte om något på vägen är undefined.', 'Java: jämför strängar med equals(), inte ==.'],
};
function quoteList() { const k = P.quoteKind || 'mix'; return k === 'mix' ? [...QUOTES.fakta, ...QUOTES.kod, ...QUOTES.citat] : QUOTES[k] || QUOTES.fakta; }
function quoteNow() { const l = quoteList(), day = Math.floor(Date.now() / 86400000), off = LS.get('quote-off-' + day, 0); let h = day * 2654435761 >>> 0; return l[(h + off) % l.length]; }
function quoteWidget(w) { const q = quoteNow(); return `<div class="wg w${w.w} quote" data-qnext title="Klicka för nästa"><div class="k">DAGENS ${P.quoteKind === 'citat' ? 'CITAT' : P.quoteKind === 'kod' ? 'TIPS' : 'FAKTA'}</div><div class="qt">${esc(q)}</div></div>`; }
document.addEventListener('click', e => { if (!e.target.closest('[data-qnext]')) return; const day = Math.floor(Date.now() / 86400000); LS.set('quote-off-' + day, LS.get('quote-off-' + day, 0) + 1); draw(); });

// ================= egna bilder i Tomtejakten =================
window.JAKT_FACES = [null, null, null];
const loadFaces = () => island.faces.get().then(f => { window.JAKT_FACES = f; }); loadFaces(); island.faces.on(loadFaces);

// ================= sparläge =================
let LITE = null;
async function applyLite() { if (!LITE) LITE = await island.liteInfo(); const on = P.lite === 'on' || (P.lite !== 'off' && LITE.weak); document.body.classList.toggle('lite', on); }
applyLite(); island.onPrefs(() => setTimeout(applyLite, 0));
