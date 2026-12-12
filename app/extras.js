// Glimts tillbehör, pratbubblor, påminnelser, julkalender och uppdateringsnotis.
// Laddas efter ui.js och använder dess funktioner (P, tab, small, draw, show, sound, confetti, PN, savePN, decay, lvl ...).
const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const petName = () => P.petName || 'Glimt';
const openTab = t => { show(t); setSmall(false); };

// ================= tillbehör =================
const ACC_INFO = {
  halsduk: ['neck', 'Halsduk', '🧣'], solglasogon: ['face', 'Solglasögon', '😎'], tomteluva: ['head', 'Tomteluva', '🎅'], horlurar: ['head', 'Hörlurar', '🎧'],
  stjarnglasogon: ['face', 'Stjärnglasögon', '🤩'], krona: ['head', 'Krona', '👑'],
  julsjal: ['neck', 'Julsjal', '🎄'], renhorn: ['head', 'Renhorn', '🦌'], rosett: ['neck', 'Rosett', '🎀'], luciakrona: ['head', 'Luciakrona', '🕯️'], julstjarna: ['top', 'Julstjärna', '⭐'],
};
const ACC_LEVEL = { halsduk: 2, solglasogon: 3, tomteluva: 5, horlurar: 7, stjarnglasogon: 9, krona: 12 };
const ACC_JUL = { julsjal: 1, renhorn: 6, rosett: 12, luciakrona: 13, julstjarna: 24 };
const petLevel = () => lvl(PN().xp || 0);
function accOwned(k) { if (ACC_LEVEL[k]) return petLevel() >= ACC_LEVEL[k]; return LS.get('acc-owned', []).includes(k); }
function accLock(k) { return ACC_LEVEL[k] ? `Nivå ${ACC_LEVEL[k]}` : `Lucka ${ACC_JUL[k]}`; }
function giveAcc(k) { const o = LS.get('acc-owned', []); if (!o.includes(k)) { o.push(k); LS.set('acc-owned', o); } }
function wear(k) { const slot = ACC_INFO[k][0], on = (P.acc || {})[slot] === k; island.setPrefs({ acc: { [slot]: on ? '' : k } }); }
function syncAcc() { ISLAND_PET.acc = { ...(P.acc || {}) }; lastPetHtml = ''; }
island.onPrefs(() => setTimeout(syncAcc, 0)); setTimeout(syncAcc, 300);

let petView = '';
const _dpt = drawPetTab;
drawPetTab = function () {
  // fliken ritas om varje sekund: spara skrollen i klädlistan innan och lägg tillbaka den efter
  const og = document.querySelector('#t-pet .wgrid'), gs = og ? og.scrollTop : 0, ob = document.querySelector('#t-pet .pinfo'), bs = ob ? ob.scrollTop : 0;
  _dpt();
  const box = document.querySelector('#t-pet .pinfo'); if (!box) return;
  if (petView !== 'war') return;
  const L = petLevel();
  const html = `<div class="phead"><b>Kläder</b><span class="muted mono">NIVÅ ${L}</span><span style="flex:1"></span><button class="lbtn pwbtn" data-pw>Klar</button></div>
    <div class="wgrid">${Object.entries(ACC_INFO).map(([k, [slot, name, em]]) => { const own = accOwned(k), on = (P.acc || {})[slot] === k;
      return `<button class="wchip ${on ? 'on' : ''} ${own ? '' : 'locked'}" ${own ? `data-wear="${k}"` : ''} title="${own ? (on ? 'Ta av' : 'Ta på') : 'Låses upp: ' + accLock(k)}"><span>${own ? em : '🔒'}</span><div class="wn"><b>${name}</b>${own ? '' : `<small>${accLock(k)}</small>`}</div></button>`; }).join('')}</div>`;
  box.innerHTML = html;
  const g1 = box.querySelector('.wgrid'), put = () => { if (g1) g1.scrollTop = gs; box.scrollTop = bs; }; put(); requestAnimationFrame(put); // en gång till när layouten satt sig
};
document.addEventListener('click', e => {
  if (e.target.closest('[data-pw]')) { petView = petView === 'war' ? '' : 'war'; drawPetTab(); return; }
  const w = e.target.closest('[data-wear]'); if (w) { wear(w.dataset.wear); setTimeout(drawPetTab, 80); }
});

// ================= pratbubblan =================
const bub = document.createElement('div'); bub.id = 'bubble'; document.body.appendChild(bub);
let bubQ = [], bubCur = null, bubT = 0;
function reportBubble() {
  if (!bubCur) return island.bubble(null);
  const r = bub.getBoundingClientRect(), z = parseFloat(document.body.style.zoom || '1') || 1, k = 1 / z; // getBoundingClientRect ger redan zoomade px, main multiplicerar med zoom igen
  island.bubble({ x: r.left * k, y: r.top * k, w: r.width * k, h: r.height * k });
}
// Stör ej: inga bubblor (eller pip) från Glimt. Svar på sådant du själv gör visas ändå, viktiga varningar om du vill.
const USER_IDS = /^(cfile|devc|pettalk|expl|ocr|recog|color|lpq|srvc|srvp|fxr|upderr|voice|buddy|food|rm-.*-t)$/, IMPORTANT_IDS = /^(vpn|fivem)$/;
function quietNow() { return Boolean(P.quiet || (P.quietFocus && fRun) || (P.quietFull && (document.body.classList.contains('ghost') || ISLAND_GAMES.playing()))); }
function say(text, opt = {}) {
  if (!P.pet && !opt.force) return;
  const phoneInGame = P.phoneInGame !== false && /^ph/.test(opt.id || '') && !P.quiet; // telefonnotiser syns även i spel/helskärm (men inte i Stör ej)
  if (quietNow() && !phoneInGame && !USER_IDS.test(opt.id || '') && !(P.quietKeep && IMPORTANT_IDS.test(opt.id || ''))) return;
  const item = { text, ...opt, id: opt.id || String(Math.random()) };
  if (bubCur && bubCur.id === item.id) return;
  if (bubQ.some(x => x.id === item.id)) return;
  if (opt.urgent) bubQ.unshift(item); else bubQ.push(item);
  if (!bubCur) nextBubble();
}
function nextBubble() {
  clearTimeout(bubT); bubCur = bubQ.shift() || null;
  if (!bubCur) { bub.classList.remove('on'); setTimeout(() => { if (!bubCur) { bub.innerHTML = ''; reportBubble(); } }, 250); return; }
  const b = bubCur;
  bub.innerHTML = `<div class="bpet">${ISLAND_PET.svg(30, P.petColor || '#7a5cff', b.mood || 'happy')}</div><div class="btxt"><div>${/^#[0-9A-F]{6}$/i.test(b.swatch || '') ? `<i class="bsw" style="background:${b.swatch}"></i>` : ''}${esc(b.text)}</div>${b.buttons?.length ? `<div class="bbtns">${b.buttons.map((x, i) => `<button data-bb="${i}">${esc(x[0])}</button>`).join('')}</div>` : ''}</div><button class="bx" data-bb="x" title="Stäng">✕</button>`;
  bub.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(reportBubble));
  if (b.sound) sound('done');
  const ms = b.ms ?? 7000; if (ms > 0) bubT = setTimeout(() => { b.onTimeout?.(); nextBubble(); }, ms);
}
bub.addEventListener('click', e => {
  const t = e.target.closest('[data-bb]'); if (!t || !bubCur) return; e.stopPropagation();
  const b = bubCur; if (t.dataset.bb === 'x') b.onClose?.(); else b.buttons?.[+t.dataset.bb]?.[1]?.();
  nextBubble();
});
window.addEventListener('resize', () => bubCur && reportBubble());
new MutationObserver(() => bubCur && setTimeout(reportBubble, 450)).observe(document.body, { attributes: true, attributeFilter: ['class'] });

// ================= påminnelser =================
const RM = () => P.remind || { on: false, items: [] };
const hm = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + m; };
function remindPausedWhy(idleS) {
  const r = RM(), d = new Date(), mins = d.getHours() * 60 + d.getMinutes(), a = hm(r.from), b = hm(r.to);
  if (!r.on) return 'av';
  if (r.days === 'weekdays' && (d.getDay() === 0 || d.getDay() === 6)) return 'helg';
  if (a !== b && !(a < b ? mins >= a && mins < b : mins >= a || mins < b)) return 'tid';
  if (r.focus && fRun) return 'fokus';
  if (P.quiet) return 'stör ej';
  if (r.full && (document.body.classList.contains('ghost') || ISLAND_GAMES.playing())) return 'helskärm';
  if (r.idle > 0 && idleS >= r.idle * 60) return 'borta';
  return '';
}
let rmAcc = LS.get('remind-acc', {}), rmLast = Date.now(), rmAway = false, rmShown = '';
async function remindTick() {
  const now = Date.now(), dt = Math.min(60000, now - rmLast); rmLast = now;
  let idleS = 0; try { idleS = await island.idle(); } catch {}
  const why = remindPausedWhy(idleS);
  if (why === 'borta') { rmAway = true; return; }
  if (rmAway) { rmAway = false; rmAcc = {}; LS.set('remind-acc', rmAcc); } // du var borta = du tog en paus
  if (why) return;
  const items = RM().items.filter(x => x.on);
  for (const it of items) {
    if (rmShown === it.id) continue; // väntar på att du svarar
    rmAcc[it.id] = (rmAcc[it.id] || 0) + dt;
    if (rmAcc[it.id] >= it.every * 60000) { fireReminder(it); break; }
  }
  for (const k of Object.keys(rmAcc)) if (!RM().items.some(x => x.id === k)) delete rmAcc[k];
  LS.set('remind-acc', rmAcc);
}
function fireReminder(it, test) {
  if (!test && quietNow()) return; // väntar tills Stör ej är slut
  const r = RM(); rmShown = it.id;
  const done = () => { rmShown = ''; rmAcc[it.id] = 0; LS.set('remind-acc', rmAcc); const n = decay(); n.xp += 1; n.happy = Math.min(100, n.happy + 3); savePN(n); ISLAND_PET.celebrate(1500); island.stat('remind', 1); };
  const later = () => { rmShown = ''; rmAcc[it.id] = Math.max(0, it.every - r.snooze) * 60000; LS.set('remind-acc', rmAcc); };
  if (r.notify) island.notify(`${it.icon} ${petName()} påminner`, it.name);
  say(`${it.icon} ${it.name}`, { id: 'rm-' + it.id + (test ? '-t' : ''), mood: 'wait', sound: r.sound && P.sound, urgent: true, ms: r.stay ? 600000 : 20000,
    buttons: [['Gjort ✓', done], [`Om ${r.snooze} min`, later]], onClose: later, onTimeout: later, force: true });
}
setInterval(remindTick, 15000);
island.onRemindTest?.(id => { if (id === '__voice') return say('Hej! Så här låter jag när jag pratar. 🎵', { id: 'voice', force: true, ms: 5000 }); const it = RM().items.find(x => x.id === id) || RM().items[0] || { id: 'test', name: 'Det här är en påminnelse', icon: '🔔', every: 30 }; fireReminder(it, true); });

// ================= Glimt pratar =================
const CHAT_GAP = { some: [25, 40], often: [8, 15] };
let nextChat = Date.now() + 5 * 60000;
function chatterLine() {
  const h = new Date().getHours(), d = new Date(), N = petName(), L = [];
  L.push('Jag håller koll på Claude åt dig.', 'Klappa mig om du vill! 💜', 'Glöm inte att blinka ibland 👀', 'Jag tänker på pepparkakor…', `${N} är här om du behöver mig.`, 'Du gör ett bra jobb idag.');
  if (h >= 6 && h < 10) L.push('God morgon! ☀️', 'Har du ätit frukost?');
  if (h >= 11 && h < 13) L.push('Snart lunch? 🍝');
  if (h >= 21) L.push('Det börjar bli sent…', 'Dags att runda av snart?');
  if (music?.playing && music.title) L.push(`Bra låt! ${music.title} 🎶`, 'Jag dansar med! ♪');
  if (top1()?.status === 'working') L.push('Claude jobbar, jag hejar på! 📣');
  if (d.getMonth() === 11) { L.push('Det luktar glögg! 🎄', 'Snart jul! 🎅'); if (d.getDate() <= 24 && !julOpened().includes(d.getDate())) L.push('Har du öppnat dagens lucka? 🎁'); }
  return L[Math.floor(Math.random() * L.length)];
}
setInterval(() => {
  if (!P.pet || P.petTalk === 'off' || !small || bubCur || ISLAND_GAMES.playing() || document.body.classList.contains('ghost')) return;
  if (Date.now() < nextChat) return;
  const [a, b] = CHAT_GAP[P.petTalk] || CHAT_GAP.some; nextChat = Date.now() + (a + Math.random() * (b - a)) * 60000;
  say(chatterLine(), { id: 'chat', mood: 'happy' });
}, 20000);

// händelser
const EV = k => P.petEvents?.[k] !== false;
let jobsSeen = null;
island.onSnapshot(x => {
  if (jobsSeen != null && x.jobsToday > jobsSeen && EV('claude')) { const s = (x.sessions || []).find(s => s.status === 'done') || {}; const where = String(s.cwd || '').split(/[\\/]/).filter(Boolean).pop();
    say(`Claude blev klar${where ? ' i ' + where : ''}! ✨`, { id: 'cdone', mood: 'happy', buttons: [['Visa', () => openTab('claude')]] }); }
  jobsSeen = x.jobsToday;
});
const _sa = startAlarm; startAlarm = function () { if (EV('focus')) say(`Bra fokuserat! ${petName()} är stolt. 🎉`, { id: 'fdone', mood: 'happy' }); return _sa.apply(this, arguments); };
let lvlSeen = LS.get('pet-lvl-seen', 0);
setInterval(() => {
  const L = petLevel(); if (!lvlSeen) { lvlSeen = L; LS.set('pet-lvl-seen', L); return; }
  if (L > lvlSeen) { const got = Object.keys(ACC_LEVEL).filter(k => ACC_LEVEL[k] > lvlSeen && ACC_LEVEL[k] <= L); lvlSeen = L; LS.set('pet-lvl-seen', L);
    if (EV('level')) say(got.length ? `Nivå ${L}! Jag fick ${got.map(k => ACC_INFO[k][1].toLowerCase()).join(' och ')} ${got.map(k => ACC_INFO[k][2]).join('')}` : `Nivå ${L}! 🎉`,
      { id: 'lvl', mood: 'happy', ms: 12000, buttons: got.length ? [['Ta på', () => got.forEach(k => { if ((P.acc || {})[ACC_INFO[k][0]] !== k) wear(k); })]] : [] }); }
  const n = PN(), t = LS.get('pet-need-said', 0);
  if (EV('needs') && Date.now() - t > 3 * 3600000 && (n.full < 20 || n.happy < 20)) { LS.set('pet-need-said', Date.now());
    say(n.full < 20 ? 'Jag är hungrig… 🍪' : 'Jag har tråkigt, vill du leka? 🎾', { id: 'need', mood: 'wait', ms: 12000, buttons: [['Till ' + petName(), () => openTab('pet')]] }); }
}, 5000);

// ================= julkalender =================
const JUL_ORDER = [7, 19, 3, 14, 22, 1, 11, 16, 5, 24, 9, 18, 2, 13, 20, 6, 10, 23, 4, 15, 8, 21, 12, 17];
const JUL = {
  1: { t: 'acc', k: 'julsjal', txt: 'En julsjal till Glimt! Varm och randig.' },
  2: { t: 'joke', txt: 'Vad sa granen till julkulan? – Häng med!' },
  3: { t: 'fact', txt: 'Ordet jul kommer från fornnordiskans jól, en fest mitt i vintern.' },
  4: { t: 'game', g: 'snake', txt: 'Utmaning: få minst 15 äpplen i Snake idag.' },
  5: { t: 'xp', n: 15, txt: 'En pepparkaka! Glimt får 15 XP. 🍪' },
  6: { t: 'acc', k: 'renhorn', txt: 'Renhorn, med röd nos på köpet!' },
  7: { t: 'joke', txt: 'Varför gick pepparkaksgubben till doktorn? – Han kände sig lite smulig.' },
  8: { t: 'fact', txt: 'Julgranen blev vanlig i svenska hem under 1800-talet.' },
  9: { t: 'game', g: 'jakt', txt: 'Utmaning: spela en runda Tomtejakten. Akta lärarna!' },
  10: { t: 'xp', n: 20, txt: 'En kopp varm choklad! Glimt får 20 XP. ☕' },
  11: { t: 'joke', txt: 'Vad äter snögubbar till frukost? – Snöflingor, så klart.' },
  12: { t: 'acc', k: 'rosett', txt: 'En rosa rosett, som på ett paket.' },
  13: { t: 'acc', k: 'luciakrona', txt: 'Glad Lucia! En luciakrona med levande ljus till Glimt. 🕯️' },
  14: { t: 'game', g: 'block', txt: 'Utmaning: rensa 10 rader i Blockfall.' },
  15: { t: 'joke', txt: 'Hur vet man att tomten har varit här? – Mjölken är slut och kakorna borta.' },
  16: { t: 'fact', txt: 'Gävlebocken har byggts av halm varje advent sedan 1966.' },
  17: { t: 'xp', n: 20, txt: 'En lussekatt! Glimt får 20 XP. 🥯' },
  18: { t: 'focus', txt: 'Utmaning: fokusera 25 minuter i sträck.' },
  19: { t: 'joke', txt: 'Vad sa julklappen till den andra julklappen? – Vi ses under granen!' },
  20: { t: 'fact', txt: 'Vintersolståndet runt 21 december är årets kortaste dag. Sedan blir det ljusare!' },
  21: { t: 'game', g: '2048', txt: 'Utmaning: nå 256 i 2048.' },
  22: { t: 'joke', txt: 'Varför har tomten aldrig bråttom? – Han har ju hela natten på sig.' },
  23: { t: 'xp', n: 30, txt: 'Dopp i grytan! Glimt får 30 XP. 🎉' },
  24: { t: 'acc', k: 'julstjarna', txt: 'God jul! 🎄 En julstjärna att ha på antennen. Kalle Anka visas klockan 15 som vanligt.' },
};
const JUL_ICON = { acc: '🎁', joke: '😄', fact: '💡', game: '🎮', xp: '🍪', focus: '⏱️' };
const julKey = () => 'jul-' + new Date().getFullYear();
const julOpened = () => LS.get(julKey(), []);
let julSel = 0;
function julCanOpen(n) { const d = new Date(); return d.getMonth() === 11 && n <= d.getDate(); }
function julOpen(n) {
  if (!julCanOpen(n)) return; const o = julOpened(), first = !o.includes(n); julSel = n;
  if (first) { o.push(n); LS.set(julKey(), o); const g = JUL[n];
    if (g.t === 'acc') { giveAcc(g.k); confetti(); ISLAND_PET.celebrate(3000); }
    if (g.t === 'xp') { const p = decay(); p.xp += g.n; p.happy = Math.min(100, p.happy + 10); savePN(p); ISLAND_PET.celebrate(2500); }
    if (n === 24) confetti();
    sound('done'); }
  drawJul();
}
function daysTo(m, d) { const now = new Date(), t = new Date(now.getFullYear(), m, d); if (t < new Date(now.getFullYear(), now.getMonth(), now.getDate())) t.setFullYear(t.getFullYear() + 1); return Math.round((t - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000); }
function drawJul() {
  const el = $('t-jul'); if (!el) return;
  const d = new Date(), dec = d.getMonth() === 11, o = julOpened(), to24 = daysTo(11, 24);
  const head = dec && d.getDate() === 24 ? 'God jul! 🎄' : dec && d.getDate() > 24 ? 'Gott nytt år snart! ✨' : to24 === 1 ? 'Julafton i morgon!' : `${to24} dagar kvar till julafton`;
  let body;
  if (!dec) body = `<div class="muted">Kalendern öppnar 1 december, om ${daysTo(11, 1)} dagar.</div>`;
  else if (julSel && JUL[julSel]) { const g = JUL[julSel]; const act = g.t === 'acc' && !ACC_INFO[g.k] ? `<button class="lbtn" data-buddy="${g.k}">${P.buddy === g.k ? 'Lämna hemma' : 'Ta med'}</button>` : g.t === 'acc' ? `<button class="lbtn" data-jwear="${g.k}">${(P.acc || {})[ACC_INFO[g.k][0]] === g.k ? 'Ta av' : 'Ta på ' + petName()}</button>`
      : g.t === 'game' ? `<button class="lbtn" data-jgame="${g.g}">Spela</button>` : g.t === 'focus' ? '<button class="lbtn" data-jfocus>Till Fokus</button>' : '';
    body = `<div class="jday">Lucka ${julSel} ${JUL_ICON[g.t]}</div><div class="jtxt">${esc(g.txt.replace(/Glimt/g, petName()))}</div>${act ? `<div style="margin-top:6px">${act}</div>` : ''}`; }
  else body = `<div class="muted">${o.includes(d.getDate()) || d.getDate() > 24 ? 'Klicka på en öppnad lucka för att se den igen.' : `Lucka ${d.getDate()} väntar på dig! 🎁`}</div>`;
  const flakes = Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 7.3 + 3) % 100}%;animation-delay:${(i * 0.73) % 6}s;animation-duration:${6 + (i % 5)}s;font-size:${8 + (i % 3) * 3}px">❄</i>`).join('');
  el.innerHTML = `<div class="jul"><div class="jsnow">${flakes}</div><div class="jl"><div class="k">JULKALENDER</div><div class="jcount">${head}</div>${body}</div>
    <div class="jgrid">${JUL_ORDER.map(n => { const op = o.includes(n), can = julCanOpen(n), today = dec && n === d.getDate();
      return `<button class="jd ${op ? 'open' : ''} ${can ? '' : 'locked'} ${today && !op ? 'today' : ''} ${julSel === n ? 'sel' : ''}" data-jd="${n}" ${can ? '' : 'disabled'}>${op ? `<span class="je">${JUL_ICON[JUL[n].t]}</span>` : ''}<b>${n}</b></button>`; }).join('')}</div></div>`;
}
const _draw1 = draw; draw = function () { _draw1(); if (tab === 'jul') drawJul(); };
document.addEventListener('click', e => {
  const jd = e.target.closest('[data-jd]'); if (jd) return julOpen(+jd.dataset.jd);
  const jw = e.target.closest('[data-jwear]'); if (jw) { wear(jw.dataset.jwear); setTimeout(drawJul, 100); return; }
  const jg = e.target.closest('[data-jgame]'); if (jg) { show('games'); setTimeout(() => ISLAND_GAMES.start($('t-games'), jg.dataset.jgame, on => { pinned = on ? 'game' : (pinned === 'game' ? '' : pinned); }), 60); return; }
  if (e.target.closest('[data-jfocus]')) show('focus');
});
// dagens lucka: Glimt säger till en gång per dag
setInterval(() => {
  const d = new Date(); if (d.getMonth() !== 11 || d.getDate() > 24 || !EV('jul') || !(P.tabs || []).includes('jul')) return;
  const key = 'jul-said-' + d.toDateString(); if (LS.get(key, false) || julOpened().includes(d.getDate()) || !small || bubCur) return;
  LS.set(key, true); say(`Lucka ${d.getDate()} är öppen! 🎄`, { id: 'jul', mood: 'happy', ms: 15000, buttons: [['Öppna', () => { openTab('jul'); julOpen(d.getDate()); }]] });
}, 30000);

// ================= uppdatering =================
async function checkUpdate() {
  try { const u = await island.update.check(); if (!u.newer || !EV('update')) return; const key = 'upd-said-' + u.latest; if (LS.get(key, false)) return; LS.set(key, true);
    say(`Ny version v${u.latest} finns${u.src === 'github' ? '' : ' i Hämtade filer'}!`, { id: 'upd', mood: 'happy', ms: 0, buttons: [['Uppdatera', async () => { const r = await island.update.run(); if (r && !r.ok && r.error) say('Uppdateringen gick inte: ' + r.error, { id: 'upderr', mood: 'wait', ms: 0, force: true, buttons: [['OK', () => {}]] }); }], ['Senare', () => {}]] }); } catch {}
}
setTimeout(async () => { try { const u = await island.update.check(), last = LS.get('last-build', 0); if (last && u.current > last) say(`Uppdaterad till v${u.current}! 🎉`, { id: 'upddone', mood: 'happy', ms: 9000, force: true }); LS.set('last-build', u.current); } catch {} }, 4000);
island.update.onReady(() => checkUpdate());
setTimeout(checkUpdate, 20000); setInterval(checkUpdate, 10 * 60000);

// uppdateringen gick inte att starta: ön gick tillbaka till förra versionen
island.onUpdateFailed?.(f => say(`Uppdateringen till v${f.v} startade inte, så jag gick tillbaka till v${f.from}. Inget är förlorat. 🛟`, { id: 'upderr', force: true, mood: 'wait', ms: 15000 }));
