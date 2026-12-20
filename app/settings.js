const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n = x => (x || 0).toLocaleString('sv-SE');
const I = {
  home: '<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  island: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 4v2.5a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V4"/>',
  claude: '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>',
  proton: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
  feat: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><path d="M5.5 7l1.2 1.2 2-2.4"/><path d="M13 7h7M13 17h7"/><rect x="4" y="14" width="6" height="6" rx="1.5"/>',
  fivem: '<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 10.5v4M6 12.5h4"/><circle cx="15.5" cy="11.5" r=".9"/><circle cx="17.5" cy="13.5" r=".9"/>',
  net: '<path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  glimt: '<path d="M5 15c0-5 3.1-9 7-9s7 4 7 9c0 3.5-3 5.5-7 5.5S5 18.5 5 15z"/><circle cx="9.7" cy="13.5" r=".9"/><circle cx="14.3" cy="13.5" r=".9"/><path d="M12 6V3.2"/>',
  about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  general: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  apps: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
  look: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.5 0 1.5-2 .5-3s-.5-3 1.5-3h3a4 4 0 0 0 3.5-4"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/>',
  tabs: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M9 4v5"/>',
  keys: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h1M10.5 10h1M14.5 10h1M8 14h8"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', layouts: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M12 4.5v15M12 12h8.5"/>', disk: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  music: '<circle cx="7" cy="18" r="2.6"/><circle cx="18" cy="16" r="2.6"/><path d="M9.6 18V6l11-2.3v12.3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', day: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  tool: '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.4-.6-.6-2.4z"/>', token: '<path d="M4 7h16M4 12h10M4 17h7"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M4 7l8 6 8-6"/>', pass: '<circle cx="8" cy="14" r="4.5"/><path d="M11.2 10.8L20 2M16 6l3 3M14 8l2 2"/>',
  auth: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><circle cx="12" cy="11" r="2.2"/><path d="M12 13.2V16"/>',
  vpn: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>', go: '<path d="M9 6l6 6-6 6"/>',
};
const ic = k => `<svg class="i" viewBox="0 0 24 24">${I[k]}</svg>`;
const PAGES = [['ÖVERSIKT', [['home', 'Översikt'], ['feat', 'Mina funktioner'], ['stats', 'Statistik']]], ['ANPASSA', [['island', 'Ön'], ['look', 'Utseende'], ['apps', 'Appar'], ['glimt', 'Glimt och påminnelser'], ['tabs', 'Flikar och ordning'], ['general', 'Allmänt'], ['keys', 'Kortkommandon']]], ['KOPPLINGAR', [['claude', 'Claude Code'], ['proton', 'Mail, lösenord och VPN'], ['cal', 'Kalender och väder'], ['phone', 'Telefon'], ['layouts', 'Fönsterlayouter'], ['disk', 'Diskstädning'], ['music', 'Musik'], ['net', 'Nätverk och VPN'], ['fivem', 'FiveM-server'], ['servers', 'Servrar'], ['temps', 'Temperaturer'], ['laptop', 'Laptop'], ['localai', 'Lokal AI']]], ['ÖVRIGT', [['about', 'Om appen']]]];
const TITLE = { localai: 'Lokal AI', laptop: 'Laptop', servers: 'Servrar', temps: 'Temperaturer', feat: 'Mina funktioner', setup: 'Välkommen till Claude Island', fivem: 'FiveM-server', net: 'Nätverk och VPN', glimt: 'Glimt och påminnelser', stats: 'Statistik', apps: 'Appar', look: 'Utseende', tabs: 'Flikar och ordning', home: 'Översikt', island: 'Ön', general: 'Allmänt', keys: 'Kortkommandon', claude: 'Claude Code', proton: 'Mail, lösenord och VPN', cal: 'Kalender och väder', phone: 'Telefon', layouts: 'Fönsterlayouter', disk: 'Diskstädning', music: 'Musik', about: 'Om appen' };
const SUB = { localai: 'Din egen AI i LM Studio: chatt, Glimt och översättning', servers: 'Pterodactyl-servrar: status, spelare och omstart', temps: 'CPU, GPU och fläktar', laptop: 'Skicka filer, länkar och text till och från laptopen', feat: 'Bocka i det du vill ha', setup: 'Bocka i det du vill ha. Allt går att ändra sen.', fivem: 'Status, spelare och omstart av resurser', net: 'VPN-vakt, ping och hastighetstest', glimt: 'Husdjuret, pratbubblor, påminnelser och kläder', stats: 'Claude, fokus och spel dag för dag', apps: 'Appar på Hem och appar som startar automatiskt', look: 'Hemvy, klocka, färger och former', tabs: 'Välj vad som syns och i vilken ordning', home: 'Allt Claude Code gör, på ett ställe', island: 'Hur ön ser ut och vad den visar', general: 'Beteende, ljud och själva appen', keys: 'Snabbtangenter som fungerar överallt', claude: 'Kopplingen till Claude Code', proton: 'Välj vilket program varje ruta öppnar', cal: 'Proton- och Google-kalender och vädret', phone: 'Notiser från din Android-telefon, krypterade', disk: 'Se vad som tar plats och töm skräp', layouts: 'Spara hur fönstren ligger och växla med ett tryck', music: 'Det som spelas och låttext', about: 'Vad appen gör och inte gör' };
const LBL = { working: 'Jobbar', waiting: 'Väntar på dig', done: 'Klar', idle: 'Redo', ended: 'Avslutad' };
const EV = { SessionStart: 'Session start', UserPromptSubmit: 'Din prompt', PreToolUse: 'Verktyg', PostToolUse: 'Verktyg klart', Notification: 'Behöver dig', Stop: 'Jobb klart', SessionEnd: 'Session slut' };
const ACCENTS = ['#d4733a', '#e0457b', '#7a5cff', '#2f8cff', '#19b37a', '#e8b22d'];
let ST = {}, AICON = {}, ALIST = null, AQ = '', EDITPOS = false, MUS = null, DISP = [], KS = {}, REC = '', ICSI = {}, LAYS = [], LAYBUSY = false, LAYMSG = '', DISK = null, DISKBUSY = false, DISKMSG = '', PHS = null, PHQ = null, PHT = 0, WXI = null, mail = { set: false }, mailMsg = '', page = 'home', P = {}, snap = { sessions: [], feed: [], jobsToday: 0 }, prot = {}, hooks = {}, q = '', SYS = { cpu: 0, ram: 0 };

function side() {
  $('sidenav').innerHTML = PAGES.map(([g, items]) => `<div class="grp">${g}</div>` + items.map(([k, l]) => `<div class="nav ${k === page ? 'on' : ''}" data-p="${k}">${ic(k)}${l}</div>`).join('')).join('');
  { const sn = $('sidenav'), on = sn.querySelector('.nav.on'); if (on && (on.offsetTop < sn.scrollTop || on.offsetTop + on.offsetHeight > sn.scrollTop + sn.clientHeight)) on.scrollIntoView({ block: 'nearest' }); }
}
function go(p) { if (p !== page) DRAFT = null; page = p; REC = ''; $('title').textContent = TITLE[p]; $('subt').textContent = SUB[p] || ''; $('srch').value = ''; document.querySelectorAll('.page').forEach(x => x.classList.toggle('on', x.id === 'p-' + p)); side(); draw(); }
function greet() { const h = new Date().getHours(); return h < 5 ? 'God natt' : h < 10 ? 'God morgon' : h < 17 ? 'Hej' : h < 22 ? 'God kväll' : 'God natt'; }
const top1 = () => snap.sessions.find(s => s.status === 'waiting') || snap.sessions.find(s => s.status === 'working') || snap.sessions[0];
const sum = k => snap.sessions.reduce((a, s) => a + (k === 'out' ? s.usage?.output || 0 : s[k] || 0), 0);
const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-k="${k}" data-v="${v}" class="${String(P[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
const sl = (k, lo, hi, step, unit = '') => `<div class="sws"><input type="range" min="${lo}" max="${hi}" step="${step}" data-sl="${k}" value="${P[k]}"><span class="mono mut" style="width:58px;text-align:right" data-slv="${k}">${P[k]}${unit}</span></div>`;
const row = (t, d, ctl) => `<div class="set"><div><b>${t}</b>${d ? `<div class="d">${d}</div>` : ''}</div>${ctl}</div>`;
const grp = (t, rows) => `<div class="gl">${t}</div><div class="box" style="margin-bottom:18px">${rows.join('')}</div>`;
const sw = (on, attr) => `<div class="sw ${on ? 'on' : ''}" ${attr}></div>`;

// det du skriver i ett fält får aldrig försvinna när sidan ritas om
const typed = {};
document.addEventListener('input', e => { const t = e.target; if (t.id && /^(INPUT|TEXTAREA)$/.test(t.tagName) && t.type !== 'range' && t.type !== 'checkbox') typed[t.id] = t.value; });
function draw() {
  const act = document.activeElement, actId = act && act.id, sel = actId && act.selectionStart != null ? [act.selectionStart, act.selectionEnd] : null;
  draw0();
  for (const [id, v] of Object.entries(typed)) { const el = document.getElementById(id); if (el && el.value !== v) el.value = v; }
  if (actId) { const el = document.getElementById(actId); if (el && el !== document.activeElement) { el.focus(); if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch {} } }
}
function draw0() {
  document.documentElement.style.setProperty('--acc', P.accent || '#d4733a');
  const s = top1(); $('fr').className = 'ring ' + (s?.status || ''); $('fs').textContent = s ? 'Claude: ' + LBL[s.status] : 'Claude: redo'; $('fj').textContent = `${snap.jobsToday} jobb idag`;
  if (page === 'home') {
    const feed = snap.feed.filter(e => !q || `${e.event} ${e.text}`.toLowerCase().includes(q));
    $('p-home').innerHTML = `<div class="row"><div><h2>${greet()}, ${esc(P.name || P.user || '')}</h2><p class="sub">Claude Island visar vad Claude Code gör och säger till när den behöver dig.</p></div></div>
    <div class="stats">
      <div class="stat" style="--c:#4be39b"><div class="ic">${ic('check')}</div><div class="n">${snap.jobsToday}</div><div class="l">jobb klara idag</div></div>
      <div class="stat" style="--c:#2f8cff"><div class="ic">${ic('day')}</div><div class="n">${snap.sessions.length}</div><div class="l">sessioner</div></div>
      <div class="stat" style="--c:#e8b22d"><div class="ic">${ic('tool')}</div><div class="n">${n(sum('tools'))}</div><div class="l">verktyg körda</div></div>
      <div class="stat" style="--c:#e0457b"><div class="ic">${ic('token')}</div><div class="n">${n(sum('out'))}</div><div class="l">tokens ut</div></div>
    </div>
    <div class="cols"><div class="box"><div class="h">Aktivitet<input type="search" id="q" placeholder="Sök i aktiviteten" value="${esc(q)}"></div>
      ${feed.length ? feed.slice(0, 40).map(e => `<div class="act"><span class="t">${new Date(e.at).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</span><span class="e">${EV[e.event] || esc(e.event)}</span><span class="x">${esc(e.text)}</span></div>`).join('') : '<div class="empty">Inget än. När Claude Code gör något syns det här.</div>'}</div>
      <div><div class="box">
        <div class="link" data-p="island" style="--c:#7a5cff"><div class="ic">${ic('island')}</div><span>Anpassa ön</span>${ic('go')}</div>
        <div class="link" data-p="claude" style="--c:#d4733a"><div class="ic">${ic('claude')}</div><span>Claude Code</span>${ic('go')}</div>
        <div class="link" data-p="proton" style="--c:#19b37a"><div class="ic">${ic('proton')}</div><span>Proton</span>${ic('go')}</div></div>
        <div class="tip"><b>Tips</b>Tryck <span class="mono">Ctrl + Alt + C</span> för att visa eller dölja ön. Håll musen över den för att fälla ut den.</div></div></div>`;
    const qi = $('q'); if (qi) { qi.oninput = () => { q = qi.value.toLowerCase(); const pos = qi.selectionStart; draw(); const n2 = $('q'); n2.focus(); n2.setSelectionRange(pos, pos); }; }
  }
  if (page === 'island') {
    const pl = P.pill || {}, items = [];
    if (pl.music && MUS?.title) items.push(`♪ ${esc(MUS.title.slice(0, 22))}`);
    if (pl.clock) items.push(new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })); if (pl.jobs) items.push(`${snap.jobsToday} jobb`);
    if (pl.cpu) items.push(`CPU ${SYS.cpu}%`); if (pl.ram) items.push(`RAM ${SYS.ram}%`);
    $('p-island').innerHTML = `<p class="sub">Bestäm själv vad den visar och hur den beter sig. Ändringar syns direkt.</p>
    <div class="box" style="margin-bottom:16px"><div class="prev"><div class="pill"><div class="l"><i class="ring ${s?.status || ''}"></i>${pl.status ? (s ? LBL[s.status] : 'Redo') : ''}</div><div class="r">${items.join('<i>·</i>')}</div></div></div>
      <div class="set"><div><b>Visa när den är ihopfälld</b><div class="d">Välj det du vill se utan att öppna ön.</div></div>
        <div class="chk">${[['status', 'Claude-status'], ['fivem', 'FiveM-spelare'], ['music', 'Låt som spelas'], ['lyrics', 'Låttext'], ['mail', 'Olästa mail'], ['clock', 'Klocka'], ['battery', 'Batteri'], ['jobs', 'Jobb idag'], ['cpu', 'CPU'], ['ram', 'RAM'], ['gpu', 'GPU'], ['vpn', 'VPN-status'], ['ping', 'Ping'], ['phonebat', 'Telefonens batteri'], ['devbat', 'Hörlurar/mus-batteri'], ['servers', 'Servrar'], ['temp', 'Temperaturer']].map(([k, l]) => `<label><input type="checkbox" data-pill="${k}" ${pl[k] ? 'checked' : ''}>${l}</label>`).join('')}</div></div></div>
    ${grp('UTSEENDE', [
      row('Storlek', 'Hur stor ön är när den är utfälld.', seg('size', [['compact', 'Kompakt'], ['normal', 'Normal'], ['large', 'Stor']])),
      row('Stil', 'Fäst mot skärmens överkant, eller svävande en bit ner.', seg('style', [['attached', 'Fäst'], ['floating', 'Svävande']])),
      row('Genomskinlighet', 'Hur mycket du ser igenom ön.', `<div class="sws"><input type="range" min="0" max="80" step="5" id="gl" value="${P.glass}"><span class="mono mut" style="width:42px">${P.glass}%</span></div>`),
      row('Färg från musiken', 'Glöden tar färgen från skivomslaget som spelas.', sw(P.musicColor, 'data-tg="musicColor"')),
      row('Öppna', 'När musen går över ön, eller först när du klickar.', seg('open', [['hover', 'Vid hovring'], ['click', 'Vid klick']])),
      row('Skärm', 'Vilken skärm ön sitter på.', `<div class="seg">${[['main', 'Huvudskärm'], ...DISP.map(d => [d.id, d.name])].map(([v, l]) => `<button data-k="display" data-v="${esc(v)}" class="${String(P.display) === String(v) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`),
      row('Klocka', 'Hur tiden visas.', seg('clock', [['auto', 'Automatiskt'], ['12', '12 h · 6:30 PM'], ['24', '24 h · 18:30']])),
    ])}
    <div class="box">
      <div class="set"><div><b>Placering</b><div class="d">Ön är låst och kan inte dras iväg av misstag. ${P.pos === 'custom' ? 'Just nu: egen plats.' : ''}</div></div><div class="seg">${[['left', 'Vänster'], ['center', 'Mitten'], ['right', 'Höger']].map(([k, l]) => `<button data-pos="${k}" class="${P.pos === k ? 'on' : ''}">${l}</button>`).join('')}${P.pos === 'custom' ? '<button class="on">Egen</button>' : ''}</div></div>
      <div class="set"><div><b>Flytta ön</b><div class="d">${EDITPOS ? 'Dra ön dit du vill och klicka Klar (här eller på ön).' : 'Lås upp ön och dra den till valfri plats på skärmen.'}</div></div><button class="btn ${EDITPOS ? '' : 'g'}" data-act="editpos">${EDITPOS ? 'Klar' : 'Flytta ön'}</button></div>
      <div class="set"><div><b>Färg</b><div class="d">Glöden och detaljerna i appen.</div></div><div class="sws">${ACCENTS.map(c => `<div class="sw8 ${P.accent === c ? 'on' : ''}" data-acc="${c}" style="background:${c}"></div>`).join('')}<input type="color" id="cc" value="${P.accent}"></div></div>
      <div class="set"><div><b>Urklippshistorik</b><div class="d">Sparas bara i minnet. Av som standard så att kopierade lösenord inte hamnar där.</div></div>${sw(P.clips, 'data-tg="clips"')}</div>
      ${row('Göm automatiskt', 'Som "Dölj aktivitetsfältet automatiskt": ön glider upp ur skärmen och klick går igenom. För musen till överkanten där ön sitter för att få fram den.', seg('autoHide', [['off', 'Av'], ['covered', 'När något täcker skärmen'], ['always', 'Alltid']]))}
      ${row('I spel och helskärm', 'När ett spel eller en video är i helskärm.', seg('fsMode', [['ghost', 'Genomskinlig'], ['hide', 'Göm'], ['show', 'Som vanligt']]))}
      ${P.fsMode === 'ghost' ? row('Genomskinlighet i helskärm', 'Hur synlig ön är ovanpå spelet. Klick går alltid igenom.', sl('ghostOpacity', 5, 90, 5, ' %')) : ''}
      ${P.autoHide !== 'off' ? row('Tunn linje när gömd', 'En smal färgad kant visar var ön finns.', sw(P.hideLine, 'data-tg="hideLine"')) + row('Fördröjning', 'Hur länge musen ska vara vid kanten innan ön kommer fram. Lite fördröjning gör att den inte dyker upp när du klickar på flikar.', sl('showDelay', 0, 1500, 50, ' ms')) : ''}
      <div class="set"><div><b>Fäll ut när Claude behöver dig</b><div class="d">Ön öppnas en stund när Claude väntar på tillstånd eller svar.</div></div>${sw(P.peek, 'data-tg="peek"')}</div>
      <div class="set"><div><b>Fäll ihop efter</b><div class="d">Hur länge ön är kvar öppen när musen lämnat den.</div></div><div class="sws"><input type="range" min="200" max="3000" step="100" id="dl" value="${P.delay}"><span class="mono mut" style="width:52px">${(P.delay / 1000).toFixed(1)} s</span></div></div>
      <div class="set"><div><b>Ditt namn</b><div class="d">Används i hälsningen på översikten.</div></div><input type="text" id="nm" placeholder="${esc(P.user)}" value="${esc(P.name)}" maxlength="40"></div>
    </div>`;
    $('cc').onchange = e => save({ accent: e.target.value });
    $('gl').onchange = e => save({ glass: +e.target.value });
    $('dl').onchange = e => save({ delay: +e.target.value });
    $('nm').onchange = e => save({ name: e.target.value.trim() });
  }
  if (page === 'claude') {
    $('p-claude').innerHTML = `<p class="sub">Claude Island tar emot händelser från Claude Code via hooks, bara på din egen dator (127.0.0.1).</p>
    <div class="box" style="margin-bottom:16px"><div class="set"><div><b>${hooks.installed ? 'Kopplad' : 'Inte kopplad'}</b><div class="d path">${esc(hooks.file)}</div></div><button class="btn ${hooks.installed ? 'g' : ''}" data-hk>${hooks.installed ? 'Koppla från' : 'Koppla'}</button></div>
    <div class="set"><div><b>Säkerhet</b><div class="d">En säkerhetskopia av settings.json sparas varje gång. Dina egna hooks rörs inte. Händelserna kräver en hemlig nyckel.</div></div></div></div>
    <div class="gl">CHATT I ÖN</div><div class="box" style="margin-bottom:16px">
      ${row('Vad Claude får göra', 'Kommandon körs aldrig från ön. Bara chatt = inga verktyg alls.', seg('chatMode', [['chat', 'Bara chatt'], ['read', 'Läsa filer'], ['edit', 'Ändra filer']]))}
      ${row('Mapp', 'Där Claude får läsa/ändra filer (för Läsa och Ändra).', `<div class="sws"><span class="mono mut path">${esc(P.chatDir || 'Hemmappen')}</span><button class="btn g" data-act="chatdir">Välj…</button></div>`)}
      ${row('Modell', '', seg('chatModel', [['default', 'Standard'], ['opus', 'Opus'], ['sonnet', 'Sonnet'], ['haiku', 'Haiku'], ['fable', 'Fable'], ['local', 'Lokal']]))}
      ${row('Ansträngning', 'Hur mycket Claude anstränger sig. Högre = noggrannare men långsammare. Auto = modellens standard.', seg('chatEffort', [['auto', 'Auto'], ['low', 'Låg'], ['medium', 'Medel'], ['high', 'Hög'], ['xhigh', 'X-hög'], ['max', 'Max']]))}
      ${row('Utökat tänkande', 'Av fungerar inte på Opus 5.5, Sonnet 5.5, Haiku 5.5 och Fable – där tänker Claude alltid.', seg('chatThinking', [['auto', 'Standard'], ['on', 'På'], ['off', 'Av']]))}
      ${row('Stor chatt', 'Gör ön högre när du chattar (knappen ⤢ i chatten).', sw(P.chatTall, 'data-tg="chatTall"'))}
      ${row('Höjd på stor chatt', '', sl('chatTallH', 260, 900, 10, ' px'))}
      ${row('Bredd på stor chatt', '0 = samma som ön.', sl('chatTallW', 0, 1200, 20, ' px'))}
    </div>
    <div class="box"><div class="h">Sessioner</div>${snap.sessions.length ? snap.sessions.map(x => `<div class="set"><div style="display:flex;gap:12px;align-items:center;min-width:0"><i class="ring ${x.status}"></i><div style="min-width:0"><b>${LBL[x.status]}</b> <span class="mut">· ${esc(x.cwd)}</span><div class="d" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.last)}</div></div></div>
      <div class="mono mut" style="text-align:right;font-size:12px;flex:none">${x.prompts} prompter · ${x.tools} verktyg${x.usage ? `<br>${esc(x.usage.model)} · ut ${n(x.usage.output)}` : ''}</div></div>`).join('') : '<div class="empty">Inga sessioner än. Koppla och starta Claude Code i en terminal.</div>'}</div>`;
  }
  if (page === 'proton') {
    const SL = [['mail', 'Mail', '#7a5cff', [['proton', 'Proton Mail'], ['outlook', 'Outlook'], ['thunderbird', 'Thunderbird'], ['other', 'Eget program…']]], ['pass', 'Lösenord', '#e0457b', [['proton', 'Proton Pass'], ['bitwarden', 'Bitwarden'], ['onepassword', '1Password'], ['keepassxc', 'KeePassXC'], ['other', 'Eget program…']]],
      ['auth', 'Tvåstegskoder', '#e8b22d', [['proton', 'Proton Authenticator'], ['ente', 'Ente Auth'], ['other', 'Eget program…']]], ['vpn', 'VPN', '#19b37a', [['proton', 'Proton VPN'], ['surfshark', 'Surfshark'], ['nordvpn', 'NordVPN'], ['mullvad', 'Mullvad VPN'], ['other', 'Eget program…']]]];
    $('p-proton').innerHTML = `<p class="sub">Välj vilket program varje ruta i fliken öppnar. Program hittas automatiskt i Start-menyn. Hittas det inte kan du välja .exe-filen själv. Ön läser aldrig innehållet i dina mail eller lösenord.</p>
    <div class="box">${SL.map(([k, l, c, opts]) => { const x = prot[k] || {};
      return `<div class="set ${x.hide ? 'off' : ''}"><div style="display:flex;gap:12px;align-items:center;min-width:0">${cbx(!x.hide, `data-slothide="${k}"`)}<div class="link" style="background:${c};display:grid;place-items:center;font-size:16px">${{ mail: '✉', pass: '🔑', auth: '🔢', vpn: '🛡' }[k]}</div>
      <div style="min-width:0"><b>${l}</b><div class="d path">${x.app ? (x.chosen ? 'Vald: ' : 'Hittad: ') + (x.path.startsWith('appid:') ? 'Windows-app' : esc(x.path)) : `<span style="color:#ff8a8a">${x.choice === 'other' ? 'Välj programmet med Välj…' : 'Hittades inte. Tryck Välj… och peka ut programmet.'}</span>`}</div></div></div>
      <div class="sws"><select data-slot="${k}">${opts.map(([v, n]) => `<option value="${v}" ${x.choice === v ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="btn g" data-pp="${k}">${x.chosen ? 'Automatiskt' : 'Välj…'}</button><button class="btn" data-po="${k}">Öppna</button></div></div>`; }).join('')}</div>
    <div class="box" style="margin-top:16px"><div class="h">Olästa mail via Proton Mail Bridge (bara för Proton Mail)</div>
      ${mail.set ? `<div class="set"><div><b>${mail.ok ? `${mail.unread} olästa` : mail.error === 'bridge-off' ? 'Bridge är inte igång' : 'Kunde inte läsa'}</b><div class="d">${esc(mail.user)} · 127.0.0.1:${mail.port}${mail.at ? ' · kollat ' + new Date(mail.at).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }) : ''}</div></div>
        <div class="sws"><button class="btn g" data-mr>Kolla nu</button><button class="btn g" data-mf>Glöm</button></div></div>`
      : `<div class="set"><div><b>Koppla Proton Mail</b><div class="d">Kräver Proton Mail Bridge (ingår i betalda Proton-planer). Öppna Bridge, välj ditt konto och kopiera <i>IMAP</i>-användarnamn, lösenord och port. Det är Bridge-lösenordet, inte ditt Proton-lösenord. Appen läser bara antal olästa, aldrig själva mailen.</div></div></div>
        <div class="set"><div class="sws" style="flex-wrap:wrap"><input type="text" id="mu" placeholder="Användarnamn (din@proton.me)" style="width:240px"><input type="password" id="mp" placeholder="Bridge-lösenord" style="width:200px"><input type="text" id="mpt" value="1143" style="width:70px" title="IMAP-port"></div><button class="btn" data-ms>Testa och spara</button></div>`}
      ${mailMsg ? `<div class="set"><div class="d" style="color:#ff8a8a">${esc(mailMsg)}</div></div>` : ''}</div>`;
  }
  if (page === 'look') {
    const F = { display: ['Display', '"Segoe UI Variable Display","Segoe UI",Inter,sans-serif'], mono: ['Mono', '"Cascadia Mono",Consolas,monospace'], rounded: ['Rund', '"Arial Rounded MT Bold",Nunito,sans-serif'], serif: ['Serif', 'Georgia,serif'], condensed: ['Smal', 'Bahnschrift,"Arial Narrow",sans-serif'] };
    const g = P.clockGrad ? P.clockGrad.split(',') : null;
    const prevClock = `<div class="prev" style="padding:18px"><div style="background:#000;border-radius:18px;padding:6px 26px;font-size:64px;line-height:1.1;letter-spacing:-.03em;font-family:${F[P.clockFont][1].replace(/"/g, "'")};font-weight:${P.clockWeight};"><span style="${g ? `background-image:linear-gradient(90deg,${g[0]},${g[1]});-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent` : `color:${P.clockColor}`}">${new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</span></div></div>`;
    $('p-look').innerHTML = widgetEditor() + grp('STORLEK', [
      row('Snabbval', 'Färdiga storlekar. Reglagen nedan ändrar exakt.', seg('size', [['compact', 'Kompakt'], ['normal', 'Normal'], ['large', 'Stor']]) + (P.size === 'custom' ? '<span class="mono mut" style="margin-left:8px">Egen</span>' : '')),
      row('Bredd', 'Hur bred ön är när den är utfälld.', sl('width', 380, 1000, 10, ' px')),
      row('Höjd', 'Hur hög ön är när den är utfälld.', sl('height', 160, 420, 5, ' px')),
      row('Textstorlek', 'Skalar allt innehåll i ön: text, ikoner och kort.', sl('scale', 70, 150, 1, ' %')),
      row('Ihopfälld höjd', 'Hur hög den lilla ön är.', sl('pillH', 22, 44, 1, ' px')),
      row('Klockans storlek', 'För hemvyn Stor klocka.', sl('clockSize', 48, 150, 2, ' px')),
      row('Flikraden', 'Storlek på knapparna längst ner.', seg('navSize', [['small', 'Liten'], ['normal', 'Normal'], ['large', 'Stor']])),
      row('Rundning på kort', 'Hur runda korten och knapparna inne i ön är.', sl('cardRadius', 4, 28, 1, ' px')),
      row('Större ön för spel', 'Ön växer när du öppnar Spel-fliken och krymper när du lämnar den.', sw(P.gameBig, 'data-tg="gameBig"')),
      ...(P.gameBig ? [row('Bredd i spel', '', sl('gameW', 400, 1400, 10, ' px')), row('Höjd i spel', '', sl('gameH', 220, 900, 10, ' px'))] : []),
    ]) + grp('FÄRGER', [
      row('Bakgrund', 'Enfärgad eller toning.', seg('bgMode', [['solid', 'Enfärgad'], ['gradient', 'Toning']])),
      row('Bakgrundsfärg', P.bgMode === 'gradient' ? 'Två färger för toningen.' : '', `<div class="sws">${['#000000', '#0b0b14', '#101820', '#1a1030', '#1f0f14', '#0f1a12'].map(c => `<div class="sw8 ${P.bg === c ? 'on' : ''}" data-setc="bg" data-c="${c}" style="background:${c};box-shadow:inset 0 0 0 1px #333"></div>`).join('')}<input type="color" data-cp="bg" value="${P.bg}">${P.bgMode === 'gradient' ? `<span class="mut">→</span><input type="color" data-cp="bg2" value="${P.bg2}">` : ''}</div>`),
      row('Textfärg', '', `<div class="sws">${['#f2f2f5', '#ffffff', '#e8e0d0', '#d0e8ff', '#ffd6e0'].map(c => `<div class="sw8 ${P.textColor === c ? 'on' : ''}" data-setc="textColor" data-c="${c}" style="background:${c}"></div>`).join('')}<input type="color" data-cp="textColor" value="${P.textColor}"></div>`),
      row('Glöd', 'Hur stark färgglöden längst ner är.', sl('glow', 0, 100, 5, ' %')),
    ]) + grp('KORT OCH STOR KLOCKA', [
      row('Appikoner på Hem', 'Små ikoner för dina appar bredvid korten. Välj vilka under Appar.', sw(P.homeDock, 'data-tg="homeDock"')),
      row('Layout', 'Hur Hem-fliken ser ut. Kan också ändras direkt i ön via ⋯ → Anpassa.', seg('home', [['widgets', 'Widgets'], ['cards', 'Kort'], ['clock', 'Stor klocka'], ['dials', 'Mätare']])),
      row('Kort på Hem', 'Välj upp till fyra, i den ordning du klickar. Dina appar finns också med.', `<div class="chk">${[...Object.entries({ claude: 'Claude Code', music: 'Musik', focus: 'Fokus', mail: 'Proton Mail', next: 'Nästa händelse', weather: 'Väder', system: 'CPU/RAM/GPU', proton: 'Proton' }), ...(P.apps || []).map(a => ['app:' + a.id, a.name])].map(([k, l]) => { const i = (P.cards || []).indexOf(k); return `<label data-card="${k}" style="${i >= 0 ? 'border-color:var(--acc)' : ''}">${i >= 0 ? `<b class="mono" style="color:var(--acc)">${i + 1}</b>` : ''}${l}</label>`; }).join('')}</div>`),
    ]) + `<div class="gl">KLOCKA</div><div class="box" style="margin-bottom:18px">${prevClock}` + [
      row('Typsnitt', '', `<div class="seg">${Object.entries(F).map(([k, [l, f]]) => `<button data-k="clockFont" data-v="${k}" class="${P.clockFont === k ? 'on' : ''}" style="font-family:${f.replace(/"/g, "'")}">${l}</button>`).join('')}</div>`),
      row('Tjocklek', '', seg('clockWeight', [[300, 'Tunn'], [500, 'Normal'], [700, 'Halvfet'], [800, 'Fet'], [900, 'Extra']])),
      row('Färg', 'En färg, eller en toning.', `<div class="sws">${['#ffffff', '#ffc2d4', '#ff6b81', '#ffa94d', '#ffd43b', '#69db7c', '#66d9e8', '#91a7ff', '#d0bfff'].map(c => `<div class="sw8 ${!P.clockGrad && P.clockColor === c ? 'on' : ''}" data-cc="${c}" style="background:${c}"></div>`).join('')}<input type="color" id="ccl" value="${P.clockColor}"></div>`),
      row('Toning', 'Två färger som flyter in i varandra.', `<div class="sws">${['#ff6b81,#ffd43b', '#66d9e8,#91a7ff', '#d4733a,#e0457b', '#69db7c,#66d9e8', '#d0bfff,#ff6b81'].map(x => `<div class="sw8 ${P.clockGrad === x ? 'on' : ''}" data-cg="${x}" style="background:linear-gradient(135deg,${x})"></div>`).join('')}<input type="color" id="cg1" value="${g ? g[0] : '#ff6b81'}"><input type="color" id="cg2" value="${g ? g[1] : '#ffd43b'}"><button class="btn g" data-act="grad">Använd</button></div>`),
    ].join('') + '</div>' + grp('FORM', [
      row('Hörnradie', 'Hur runda hörnen är.', `<div class="sws"><input type="range" min="8" max="40" step="1" id="rad" value="${P.radius}"><span class="mono mut" style="width:42px">${P.radius}px</span></div>`),
      row('Kantlinje', 'En tunn ljus kant runt ön.', sw(P.border, 'data-tg="border"')),
      row('Typsnitt i ön', 'Text i flikar och kort.', seg('uiFont', [['segoe', 'Standard'], ['mono', 'Mono'], ['serif', 'Serif']])),
    ]);
    $('rad').onchange = e => save({ radius: +e.target.value });
    bindEditor();
    $('ccl').onchange = e => save({ clockColor: e.target.value, clockGrad: '' });
  }
  if (page === 'apps') {
    $('p-apps').innerHTML = `<div class="gl">DINA APPAR</div><div class="box" style="margin-bottom:18px">${(P.apps || []).length ? P.apps.map((a, i) => `<div class="set"><div style="display:flex;align-items:center;gap:12px;min-width:0">${AICON[a.id] ? `<img src="${AICON[a.id]}" style="width:28px;height:28px">` : `<div style="width:28px;height:28px;border-radius:8px;background:var(--acc);display:grid;place-items:center;font-weight:800">${esc(a.name[0] || '?')}</div>`}
        <div style="min-width:0"><input type="text" data-aname="${esc(a.id)}" value="${esc(a.name)}" style="width:200px"><div class="d path">${a.target.startsWith('appid:') ? 'Windows-app' : esc(a.target)}</div></div></div>
        <div class="sws"><label class="mut" style="display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" data-adock="${esc(a.id)}" ${a.dock ? 'checked' : ''} style="accent-color:var(--acc)">På Hem</label><label class="mut" style="display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" data-astart="${esc(a.id)}" ${a.startup ? 'checked' : ''} style="accent-color:var(--acc)">Starta automatiskt</label>
        <button class="btn g" data-amv="${esc(a.id)}:-1" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn g" data-amv="${esc(a.id)}:1" ${i === P.apps.length - 1 ? 'disabled' : ''}>↓</button><button class="btn g" data-adel="${esc(a.id)}">Ta bort</button></div></div>`).join('')
      : '<div class="empty">Inga appar än. Lägg till nedan.</div>'}</div>
    <div class="gl">LÄGG TILL</div><div class="box" style="margin-bottom:18px">
      ${row('Från en fil', 'Välj en .exe eller genväg (.lnk), till exempel Spotify.exe.', '<button class="btn" data-act="apfile">Välj fil…</button>')}
      ${row('Installerade appar', 'Sök bland allt som finns i Start-menyn, även Store-appar.', '<button class="btn g" data-act="aplist">Visa lista</button>')}
      ${ALIST ? `<div class="set" style="display:block"><input type="search" id="aq" placeholder="Sök app, t.ex. Spotify" style="width:100%;margin-bottom:8px" value="${esc(AQ)}"><div style="max-height:260px;overflow:auto">${ALIST.length ? ALIST.filter(x => !AQ || x.name.toLowerCase().includes(AQ.toLowerCase())).slice(0, 80).map(x => `<div class="link" data-aadd="${esc(x.target)}" data-aname2="${esc(x.name)}"><span>${esc(x.name)}</span><span class="mut">Lägg till</span></div>`).join('') : '<div class="empty">Hämtar listan… (bara på Windows)</div>'}</div></div>` : ''}
    </div>
    <div class="tip"><b>Starta automatiskt</b>Appar med bocken startar när Claude Island startar. Slår du också på "Starta med Windows" under Allmänt startar de alltså när du loggar in.</div>`;
    const aq = $('aq'); if (aq) aq.oninput = () => { AQ = aq.value; const pos = aq.selectionStart; draw(); const n2 = $('aq'); n2.focus(); n2.setSelectionRange(pos, pos); };
  }
  if (page === 'stats') {
    const keys = Object.keys(ST).sort(), today = new Date().toLocaleDateString('sv-SE'), d = ST[today] || {};
    const last = n => { const out = []; for (let i = n - 1; i >= 0; i--) { const dt = new Date(Date.now() - i * 864e5), k = dt.toLocaleDateString('sv-SE'); out.push([k, ST[k] || {}, dt]); } return out; };
    const sum = (f, n) => last(n).reduce((a, [, v]) => a + (v[f] || 0), 0);
    let streak = 0; for (let i = 0; ; i++) { const k = new Date(Date.now() - i * 864e5).toLocaleDateString('sv-SE'), v = ST[k]; if (v && ((v.jobs || 0) + (v.focus || 0) + (v.games || 0) + (v.chat || 0) > 0)) streak++; else if (i) break; else continue; if (i > 365) break; }
    const games = {}; for (const k of keys) for (const [g, n] of Object.entries(ST[k].gamesBy || {})) games[g] = (games[g] || 0) + n;
    const fav = Object.entries(games).sort((a, b) => b[1] - a[1])[0];
    const GN = { snake: 'Snake', flaxa: 'Flaxa', jakt: 'Tomtejakten', block: 'Blockfall', '2048': '2048', mines: 'Minröj' };
    const chart = (f, color, unit = v => v) => { const L = last(14), mx = Math.max(1, ...L.map(([, v]) => v[f] || 0));
      return `<div class="chart">${L.map(([k, v, dt]) => `<div class="cb" title="${k}: ${unit(v[f] || 0)}"><i style="height:${((v[f] || 0) / mx * 100).toFixed(1)}%;background:${color}"></i><span>${dt.getDate()}</span></div>`).join('')}</div>`; };
    $('p-stats').innerHTML = `<div class="stats">
      <div class="stat" style="--c:#4be39b"><div class="ic">${ic('check')}</div><div class="n">${d.jobs || 0}</div><div class="l">Claude-jobb idag · ${sum('jobs', 7)} i veckan</div></div>
      <div class="stat" style="--c:#7a5cff"><div class="ic">${ic('day')}</div><div class="n">${Math.round((d.focus || 0) / 60)}</div><div class="l">fokusminuter idag · ${Math.round(sum('focus', 7) / 60)} i veckan</div></div>
      <div class="stat" style="--c:#e0457b"><div class="ic">${ic('tool')}</div><div class="n">${d.games || 0}</div><div class="l">spel idag · ${sum('games', 7)} i veckan</div></div>
      <div class="stat" style="--c:#e8b22d"><div class="ic">${ic('token')}</div><div class="n">${streak}</div><div class="l">dagar i rad med aktivitet</div></div></div>
      <div class="cols" style="grid-template-columns:1fr 1fr">
        <div class="box"><div class="h">Claude-jobb · 14 dagar</div><div style="padding:12px 16px">${chart('jobs', '#4be39b')}</div></div>
        <div class="box"><div class="h">Fokus (minuter) · 14 dagar</div><div style="padding:12px 16px">${chart('focus', '#7a5cff', v => Math.round(v / 60) + ' min')}</div></div>
        <div class="box"><div class="h">Spel · 14 dagar</div><div style="padding:12px 16px">${chart('games', '#e0457b')}</div></div>
        <div class="box"><div class="h">Mer</div>
          ${row('Prompter till Claude idag', '', `<b class="mono">${d.prompts || 0}</b>`)}${row('Verktyg Claude körde idag', '', `<b class="mono">${d.tools || 0}</b>`)}
          ${row('Chattar i ön idag', '', `<b class="mono">${d.chat || 0}</b>`)}${row('Favoritspel', '', `<b>${fav ? (GN[fav[0]] || fav[0]) + ' (' + fav[1] + ')' : '–'}</b>`)}
          ${row('Rensa statistik', 'Tar bort all sparad statistik.', '<button class="btn g" data-act="stclear">Rensa</button>')}</div>
      </div>`;
  }
  if (page === 'tabs') {
    const TN = { home: 'Hem', claude: 'Claude', music: 'Musik', pet: 'Husdjur', jul: 'Julkalender', net: 'Nät', fivem: 'FiveM', servers: 'Servrar', phone: 'Telefon', games: 'Spel', focus: 'Fokus', tray: 'Fack', clips: 'Urklipp', notes: 'Anteckningar', cal: 'Kalender', proton: 'Proton', set: 'Inställningar' };
    const PN = { fivem: 'FiveM-spelare', status: 'Claude-status', music: 'Låt som spelas', lyrics: 'Låttext', mail: 'Olästa mail', clock: 'Klocka', jobs: 'Jobb idag', cpu: 'CPU', ram: 'RAM', gpu: 'GPU', battery: 'Batteri', vpn: 'VPN-status', ping: 'Ping', phonebat: 'Telefonens batteri', devbat: 'Hörlurar/mus-batteri', servers: 'Servrar', temp: 'Temperaturer' };
    const DEF = { servers: '#3b82f6', fivem: '#f08c00', net: '#2fb380', jul: '#c92a2a', pet: '#7a5cff', games: '#7a5cff', apps: '#19b37a', home: P.accent, claude: P.accent, music: '#e0457b', focus: '#5b3fd6', tray: '#8a8a96', clips: '#3a3a48', notes: '#c9a227', cal: '#2f8cff', proton: '#6d4aff', set: '#3a3a48' };
    const order = [...P.tabs, ...Object.keys(TN).filter(k => !P.tabs.includes(k))];
    const TD = { home: ['🏠', 'Klocka och widgets'], claude: ['✳', 'Status, chatt och tidslinje för Claude Code'], music: ['🎵', 'Det som spelas, med omslag och låttext'], pet: ['🐾', 'Husdjuret Glimt'], jul: ['🎄', 'Julkalender i december'],
      games: ['🎮', 'Snake, Tomtejakten, Blockfall med flera'], fivem: ['🚗', 'Din FiveM-server: status och spelare'], servers: ['🖥', 'Minecraft- och andra servrar i din panel'], net: ['🛡', 'VPN, Wi-Fi, ping och hastighetstest'], focus: ['⏱', 'Fokus-timer med alarm'], tray: ['📥', 'Släpp filer och dra ut dem igen'],
      clips: ['📋', 'Det du har kopierat'], notes: ['📝', 'Snabba anteckningar'], cal: ['📅', 'Kalender och väder'], proton: ['🔐', 'Proton Mail, Pass, VPN och Authenticator'], set: ['⚙', 'Behövs inte: inställningarna finns också under ⋯ i ön'] };
    const PRE = { all: ['Allt', Object.keys(TN)], simple: ['Enkel', ['home', 'claude', 'music', 'focus', 'notes', 'set']], claude: ['Bara Claude', ['home', 'claude', 'set']], fun: ['Kul', ['home', 'claude', 'music', 'pet', 'games', 'jul', 'set']] };
    if (!DRAFT) draftInit();
    $('p-tabs').innerHTML = `<p class="sub">Bocka i flikarna du vill ha längst ner i ön och tryck Spara. Du kan också högerklicka på en ikon i ön och välja Göm.</p>${saveBar()}
    <div class="gl">SNABBVAL</div><div class="box" style="margin-bottom:18px"><div class="set"><div><b>Börja från ett förval</b><div class="d">Ordningen behålls. Du kan ändra varje flik efteråt.</div></div><div class="seg">${Object.entries(PRE).map(([k, [l]]) => `<button data-pre="${k}">${l}</button>`).join('')}</div></div></div>
    <div class="gl">LÄNGST NER I ÖN</div><div class="box" style="margin-bottom:18px">${order.map((k, i) => { const on = P.tabs.includes(k);
      const don = DRAFT ? DRAFT.tabs.includes(k) : on; return `<div class="set ${don ? '' : 'off'}"><div style="display:flex;align-items:center;gap:12px;min-width:0">${cbx(don, `data-dtab="${k}"`)}<span class="temo">${TD[k]?.[0] || '•'}</span><div style="min-width:0"><b>${TN[k]}</b><div class="d">${TD[k]?.[1] || ''}</div></div></div>
      <div class="sws">${on ? `<input type="color" data-tc="${k}" value="${P.tabColors?.[k] || (/^#/.test(DEF[k]) ? DEF[k] : '#d4733a')}" title="Färg"><button class="btn g" data-mv="tabs:${k}:-1" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn g" data-mv="tabs:${k}:1" ${i >= P.tabs.length - 1 ? 'disabled' : ''}>↓</button>` : ''}</div></div>`; }).join('')}
      ${row('Färger tillbaka', 'Alla flikfärger till standard.', '<button class="btn g" data-act="tcreset">Återställ</button>')}</div>
    <div class="gl">ORDNING I IHOPFÄLLD Ö</div><div class="box">${P.pillOrder.map((k, i) => `<div class="set"><div style="display:flex;align-items:center;gap:12px"><input type="checkbox" data-pill="${k}" ${P.pill?.[k] ? 'checked' : ''} style="accent-color:var(--acc)"><b>${PN[k]}</b></div>
      <div class="sws"><button class="btn g" data-mv="pillOrder:${k}:-1" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn g" data-mv="pillOrder:${k}:1" ${i === P.pillOrder.length - 1 ? 'disabled' : ''}>↓</button></div></div>`).join('')}</div>`;
  }
  if (page === 'general') {
    $('p-general').innerHTML = grp('LAPTOPLÄGE', [
      row('Laptopläge', 'Stänger av det som drar mest ström och processor: alla animationer, musikvyns effekter och ljudstaplar, pulsen till musiken, mjuka låtbyten och den snabba låtkollen, väderanimationen, konfetti och temperaturkollen. Dina egna val ändras inte, de kommer tillbaka när läget är av. "Bara på batteri" slår på det automatiskt när laddaren dras ur.'
        + (P.laptopActive ? '<br><span style="color:#3ddc97">● Laptopläget är aktivt just nu</span>' : P.laptop === 'battery' ? '<br><span class="d">Väntar: datorn går på laddaren</span>' : ''),
        seg('laptop', [['off', 'Av'], ['on', 'På'], ['battery', 'Bara på batteri']])),
    ]) + grp('BETEENDE', [
      row('Hastighet', 'Hur snabbt ön öppnas, stängs och animeras.', seg('speed', [['fast', 'Snabb'], ['normal', 'Normal']])),
      row('Konfetti', 'När Claude är klar med ett jobb och när fokustimern är slut.', sw(P.confetti, 'data-tg="confetti"')),
    ]) + grp('LJUD', [
      row('Ljud', 'Pling när Claude är klar, två toner när den har en fråga.', sw(P.sound, 'data-tg="sound"')),
      row('Volym', 'Hur högt appens egna ljud är.', `<div class="sws"><input type="range" min="0" max="100" step="5" id="vol" value="${P.volume}"><span class="mono mut" style="width:42px">${P.volume}%</span></div>`),
      row('Ljudpaket', 'Klicka för att höra.', seg('pack', [['classic', 'Klassisk'], ['8bit', '8-bit'], ['soft', 'Mjuk'], ['bells', 'Klockor']])),
    ]) + grp('APPEN', [
      row('Starta med Windows', 'Claude Island startar av sig själv när du loggar in. Syns som "Claude Island" under Autostartappar i Aktivitetshanteraren.', sw(P.autostart, 'data-tg="autostart"')),
      row('Starta om', 'Stänger appen och startar den igen direkt.', '<button class="btn g" data-act="restart">Starta om</button>'),
      row('Avsluta', 'Stänger Claude Island helt.', '<button class="btn g" data-act="quit">Avsluta</button>'),
      row('Återställ allt', 'Alla val här tillbaka till standard. Anteckningar, fack och kopplingar ligger kvar.', '<button class="btn g" data-act="reset">Återställ</button>'),
    ]);
    $('vol').onchange = e => save({ volume: +e.target.value });
  }
  if (page === 'keys') {
    const names = [['open', 'Öppna ön'], ['tuck', 'Göm / visa ön'], ['snap', 'Skärmdump till Claude'], ['home', 'Hem'], ['music', 'Musik'], ['claude', 'Claude'], ['focus', 'Fokus'], ['clips', 'Urklipp'], ['notes', 'Anteckningar'], ['tray', 'Fack'], ['cal', 'Kalender'], ['net', 'Nät'], ['explain', 'Förklara kopierad text'], ['search', 'Snabbsök'], ['ocr', 'Text från bild'], ['translate', 'Översätt urklipp'], ['recog', 'Vilken låt spelas?'], ['color', 'Färgväljare'], ['layout1', 'Fönsterlayout 1'], ['layout2', 'Fönsterlayout 2'], ['layout3', 'Fönsterlayout 3'], ['layout4', 'Fönsterlayout 4']];
    $('p-keys').innerHTML = grp('KORTKOMMANDON', names.map(([k, l]) => row(l, KS[k] === false ? '<span style="color:#ff8a8a">Fungerar inte: en annan app använder tangenterna</span>' : '',
      `<button class="kbd ${REC === k ? 'rec' : ''}" data-key="${k}">${REC === k ? 'Tryck tangenter…' : esc(pretty(P.keys?.[k] || '')) || '–'}</button>`))
      .concat(row('Alla tillbaka', 'Återställ alla kortkommandon.', '<button class="btn g" data-act="keyreset">Återställ</button>')))
      + (island.platform === 'linux' ? grp('LINUX', [row('KDE Plasma (Wayland)', 'Ön körs via XWayland. För att kortkommandona ska fungera när andra program har fokus: Systeminställningar → Säkerhet och integritet → <b>Stöd för äldre X11-program</b> (Legacy X11 App Support) → <b>Alltid</b>. GNOME och X11-sessioner behöver inget.', '')]) : '');
  }
  if (page === 'cal') {
    $('p-cal').innerHTML = grp('PROTON KALENDER', [
      row('Större kalender', 'Ön växer när du öppnar kalendern, med större text och fler händelser.', sw(P.calBig !== false, 'data-tg="calBig"')),
      row('Proton Kalender', 'Proton Kalender → Inställningar → Kalendrar → Dela → <i>Dela med länk</i> → kopiera länken.', `<div class="sws"><input type="text" id="ics" value="${esc(P.ics)}" placeholder="https://calendar.proton.me/…" style="width:280px"><button class="btn" data-act="ics">Spara</button></div>`),
      row('Google Kalender', 'calendar.google.com på datorn → kugghjulet → Inställningar → klicka på kalendern till vänster → <i>Integrera kalender</i> → kopiera <b>Hemlig adress i iCal-format</b>. Dela inte den länken med någon.', `<div class="sws"><input type="password" id="icsG" value="${esc(P.icsG)}" placeholder="https://calendar.google.com/calendar/ical/…" style="width:280px"><button class="btn" data-act="icsG">Spara</button></div>`),
      row('Status', (P.ics || P.icsG) ? `${(ICSI.events || []).length} kommande händelser${Object.entries(ICSI.errors || {}).map(([k, v]) => `<br><span style="color:#ff8a8a">${k === 'google' ? 'Google' : 'Proton'}: kunde inte hämta (${esc(v)})</span>`).join('')}` : 'Ingen kalender kopplad', (P.ics || P.icsG) ? '<button class="btn g" data-act="icsr">Hämta nu</button>' : ''),
    ]) + grp('VÄDER', [
      row('Visa väder', 'Visas högst upp i ön. Stadens namn skickas till open-meteo.com (gratis, inget konto).', sw(P.weatherOn, 'data-tg="weatherOn"')),
      row('Stad', WXI && !WXI.error ? `${esc(WXI.city)}: ${WXI.temp}° (${WXI.min}° / ${WXI.max}°)` : WXI?.error === 'city' ? '<span style="color:#ff8a8a">Hittade inte staden</span>' : '', `<div class="sws"><input type="text" id="city" value="${esc(P.city)}" placeholder="T.ex. Stockholm" style="width:200px"><button class="btn" data-act="city">Spara</button></div>`),
    ]);
  }
  if (page === 'music') {
    if (!window.MIXDEVS && !window.MIXDEVS_ASK) { window.MIXDEVS_ASK = true; island.mix('list').then(r => { if (r?.devices) { window.MIXDEVS = r.devices.map(d => ({ id: d.id, name: d.name })); draw(); } }).catch(() => {}); }
    $('p-music').innerHTML = (P.laptopActive ? '<p class="sub" style="color:#f0b35a">Laptopläget är på: effekter, ljudstaplar, puls, mjuka låtbyten och snabb låtkoll är avstängda. Stäng av det under Allmänt för att ändra dem.</p>' : '') + grp('MUSIK', [
      row('Det som spelas', 'Läses direkt från datorn, från det Windows visar i volymrutan (Spotify, webbläsare med mera): titel, artist, album, omslag och om det spelar. Inget konto eller några nycklar behövs. Skriptet media.ps1.txt kan bara läsa och spela/pausa, nästa och föregående.', ''),
      row('Låtinfo från', 'Vilken katalog ön frågar först om omslag och genre. De andra används bara om den inte hittar låten. Spotify kräver nycklar (valfritt, under Avancerat längst ner); Apple och Deezer fungerar utan konto. Bara låtnamn och artist skickas.', seg('musicSrc', [['auto', 'Automatiskt'], ['spotify', 'Spotify'], ['apple', 'Apple'], ['deezer', 'Deezer']])),
      row('Omslag från internet', 'Om Windows inte ger någon bild letar ön i Apples och Deezers öppna kataloger (inget konto behövs), och i Spotify om du lagt in nycklar under Avancerat. Genren till musikvyns effekter hämtas samma väg. Bara låtnamn och artist skickas.', sw(P.webArt, 'data-tg="webArt"')),
      row('Låttext', 'Raden som sjungs, i musikfliken och om du vill i den ihopfällda ön. Bara låtens namn, artist och längd skickas till lrclib.net.', sw(P.lyrics, 'data-tg="lyrics"')),
      row('Färg från musiken', 'Glöden tar färgen från skivomslaget.', sw(P.musicColor, 'data-tg="musicColor"')),
    ]);
  }

  if (page === 'glimt') {
    const R = P.remind, E = P.petEvents || {}, rsw = k => sw(R[k], `data-rmt="${k}"`), ev = k => sw(E[k] !== false, `data-pev="${k}"`);
    $('p-glimt').innerHTML = grp('STÖR EJ OCH LJUD', [
      row('Stör ej', 'Glimt säger ingenting och påminnelser pausas. Svar på sådant du själv gör visas ändå. Snabbknapp finns också i ön: ⋯ → Stör ej.', sw(P.quiet, 'data-tg="quiet"')),
      row('Stör ej automatiskt under fokus', 'När fokus-timern går.', sw(P.quietFocus, 'data-tg="quietFocus"')),
      row('Stör ej automatiskt i helskärm och spel', 'När du spelar eller kör något i helskärm, och när du spelar i ön.', sw(P.quietFull, 'data-tg="quietFull"')),
      row('Släpp igenom viktiga varningar', 'VPN som slås av och FiveM-servern som går ner visas ändå.', sw(P.quietKeep, 'data-tg="quietKeep"')),
      row('Ljud från ön', 'Pling, alarm och Glimts röst. Av = helt tyst. Snabbknapp: ⋯ → Stäng av ljud.', sw(P.sound !== false, 'data-tg="sound"')),
    ]) + grp('HUSDJUR', [
      row('Visa husdjuret', 'Ett litet djur i ön som jobbar när Claude jobbar, hoppar av glädje när något blir klart, dansar till musik och sover på natten. Klicka på det för att klappa.', sw(P.pet, 'data-tg="pet"')),
      row('Namn', '', `<input type="text" id="petname" value="${esc(P.petName || 'Glimt')}" maxlength="20" style="width:160px">`),
      row('Större hemvy', 'Ön växer på startsidan så att widgetarna får mer plats.', sw(P.homeBig !== false, 'data-tg2="homeBig"')),
      row('Större musikvy', 'Ön växer när musikfliken är öppen, med större omslag och knappar.', sw(P.musicBig !== false, 'data-tg2="musicBig"')),
      row('Större Glimt-flik', 'Ön växer när du öppnar Glimt så att alla knappar syns.', sw(P.petBig !== false, 'data-tg2="petBig"')),
      row('Färg', '', `<div class="sws">${['#7a5cff', '#e0457b', '#19b37a', '#2f8cff', '#ffa94d', '#ffd43b', '#f2f2f5'].map(c => `<div class="sw8 ${P.petColor === c ? 'on' : ''}" data-setc="petColor" data-c="${c}" style="background:${c}"></div>`).join('')}<input type="color" data-cp="petColor" value="${P.petColor || '#7a5cff'}"></div>`),
          row('Kläder och kompisar', 'Tillbehör och kompisar (katt på nivå 4, spöke på nivå 8, pingvin i lucka 20) låses upp efter hand. Välj i ön: Glimt-fliken → Kläder.', ''),
    ]) + grp('PRATBUBBLOR', [
      row('Glimt pratar', 'Små bubblor under ön då och då, bara när ön är ihopfälld.', seg('petTalk', [['off', 'Aldrig'], ['some', 'Ibland'], ['often', 'Ofta']])),
      row('Röst', 'Ett litet pip när husdjuret säger något. Följer ljudinställningen i Allmänt.', `<div class="sws">${seg('petVoice', [['off', 'Av'], ['chirp', 'Pip'], ['soft', 'Mjuk']])}<button class="btn g" data-act="voicetest">▶ Testa</button></div>`),
      row('Röstens volym', '', sl('petVoiceVol', 5, 100, 5, '%')),
      row('När Claude blir klar', '', ev('claude')), row('När fokus-timern är klar', '', ev('focus')), row('Ny nivå och nya kläder', '', ev('level')),
      row('När husdjuret är hungrigt eller har tråkigt', '', ev('needs')), row('Dagens lucka i julkalendern', '', ev('jul')), row('Ny version i Hämtade filer', '', ev('update')),
    ]) + grp('PÅMINNELSER', [
      row('Påminnelser', 'Husdjuret säger till i en bubbla. Tryck Gjort (ger XP) eller Senare. Tiden räknas bara när du använder datorn.', rsw('on')),
      ...R.items.map(it => `<div class="set"><div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1"><input type="text" class="emo" data-rie="${esc(it.id)}" value="${esc(it.icon)}" maxlength="4"><input type="text" data-rin="${esc(it.id)}" value="${esc(it.name)}" maxlength="80" style="flex:1;min-width:0"></div>
        <div class="sws"><span class="mut" style="font-size:12px">var</span><input type="number" min="1" max="480" data-rev="${esc(it.id)}" value="${it.every}" style="width:68px"><span class="mut" style="font-size:12px">min</span>${sw(it.on, `data-rion="${esc(it.id)}"`)}<button class="btn g" data-rtest="${esc(it.id)}" title="Testa nu">▶</button><button class="btn g" data-rdel="${esc(it.id)}" title="Ta bort">✕</button></div></div>`),
      `<div class="set" style="display:block"><div><b>Lägg till från mall</b><div class="d">Ett klick lägger till påminnelsen. Ändra tiden efteråt om du vill.</div></div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${RTPL.map((t, i) => `<button class="btn g" data-rtpl="${i}" ${P.remind.items.some(x => x.name === t[1]) ? 'disabled' : ''}>${t[0]} ${esc(t[1])} (${t[2]} min)</button>`).join('')}</div></div>`,
`<div class="set"><div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0"><input type="text" id="rnewi" class="emo" placeholder="🔔" maxlength="4"><input type="text" id="rnewn" placeholder="Egen påminnelse, t.ex. Ta medicin eller Ring mamma" maxlength="80" style="flex:1;min-width:0"></div>
        <div class="sws"><span class="mut" style="font-size:12px">var</span><input type="number" id="rneww" min="1" max="480" value="30" style="width:68px"><span class="mut" style="font-size:12px">min</span><button class="btn" data-act="radd">Lägg till</button></div></div>`,
    ]) + grp('NÄR OCH HUR', [
      row('Aktiv tid', 'Inga påminnelser utanför den här tiden.', `<div class="sws"><input type="time" id="rfrom" value="${R.from}"><span class="mut">till</span><input type="time" id="rto" value="${R.to}"></div>`),
      row('Dagar', '', `<div class="seg">${[['all', 'Alla dagar'], ['weekdays', 'Bara vardagar']].map(([v, l]) => `<button data-rmv="days" data-v="${v}" class="${R.days === v ? 'on' : ''}">${l}</button>`).join('')}</div>`),
      row('Pausa när jag är borta', 'Används inte datorn så här länge räknas det som en paus och alla påminnelser börjar om.', `<div class="sws"><input type="range" min="0" max="30" step="1" data-rsl="idle" value="${R.idle}"><span class="mono mut" style="width:58px;text-align:right" data-rslv="idle">${R.idle ? R.idle + ' min' : 'av'}</span></div>`),
      row('Pausa under fokus', 'Inga påminnelser medan fokus-timern går.', rsw('focus')),
      row('Pausa i helskärm och spel', 'När du spelar eller kör något i helskärm, och när du spelar i ön.', rsw('full')),
      row('Ljud', 'Ett kort pling när en påminnelse kommer.', rsw('sound')),
      row('Windows-notis också', 'Syns även i Windows meddelandecenter.', rsw('notify')),
      row('Bubblan stannar tills du svarar', 'Annars försvinner den efter 20 sekunder och kommer tillbaka senare.', rsw('stay')),
      row('Senare betyder', 'Hur länge Senare skjuter upp en påminnelse.', `<div class="sws"><input type="range" min="1" max="60" step="1" data-rsl="snooze" value="${R.snooze}"><span class="mono mut" style="width:58px;text-align:right" data-rslv="snooze">${R.snooze} min</span></div>`),
      row('Standardlistan', 'Vatten, sträcka på sig, paus och ögon tillbaka. Egna påminnelser tas bort.', '<button class="btn g" data-act="rreset">Återställ</button>'),
    ]);
  }

  if (page === 'music') {
    const err = (() => { try { return JSON.parse(localStorage.getItem('pulse-err') || '""'); } catch { return ''; } })();
    $('p-music').insertAdjacentHTML('beforeend', grp('MUSIKPULS', [
      row('Ön pulserar till musiken', 'I takt: kanten slår i takt med basen. Ljudet analyseras bara i ön och spelas aldrig in. Lugn: mjuk andning.' + (err && P.pulse === 'beat' ? `<br><span style="color:#ff8a8a">Kunde inte lyssna på ljudet (${esc(err)}). Ön använder Lugn i stället.</span>` : ''), seg('pulse', [['off', 'Av'], ['calm', 'Lugn'], ['beat', 'I takt']])),
      row('Lyssna på', 'Vad pulsen och musikvyn följer. Musikappen: bara appen som spelar (t.ex. Spotify), på vilken ljudenhet den än spelar. Välj en ljudenhet (t.ex. SteelSeries Sonar - Media) för att följa allt som spelar där och inget annat.', `<select data-sel="meterSrc" style="max-width:260px"><option value="">Musikappen (automatiskt)</option>${(window.MIXDEVS || []).map(d => `<option value="${esc(d.id)}" ${P.meterSrc === d.id ? 'selected' : ''}>${esc(String(d.name).replace(/\s*\([^)]*\)\s*$/, ''))}</option>`).join('')}${P.meterSrc && !(window.MIXDEVS || []).some(d => d.id === P.meterSrc) ? `<option selected value="${esc(P.meterSrc)}">${window.MIXDEVS ? 'Vald enhet (inte ansluten nu)' : 'Vald ljudenhet'}</option>` : ''}</select>`),
      row('Färg', 'Omslag: färgen tas från skivomslaget.', seg('pulseColor', [['cover', 'Från omslaget'], ['theme', 'Temafärgen']])),
      row('Styrka', '', sl('pulseStrength', 10, 100, 5, '%')),
    ]));
    $('p-music').insertAdjacentHTML('beforeend', grp('PREMIUMVY', [
      row('Effekter i musikfliken', 'Suddigt omslag i bakgrunden, färger från omslaget, svävande ljus, blixtar i takt, stjärnor på mörka omslag, laserstrålar i klubb- och festlåtar, snö i jullåtar och sol i sommarlåtar.', sw(P.musicFx !== false, 'data-tg2="musicFx"')),
      row('Mjuka låtbyten', 'Bakgrund och omslag tonas över och texten glider in när låten byts. Av: allt byts direkt.', sw(P.musicSmooth !== false, 'data-tg2="musicSmooth"')),
      row('Snabb låtkoll', 'Kollar efter ny låt flera gånger i sekunden medan musik spelar (och direkt efter nästa/föregående), så att ny låt syns nästan direkt. Av: var 2,5:e sekund, lite mindre arbete för datorn.', sw(P.musicFast !== false, 'data-tg2="musicFast"')),
      row('Ljudstaplar', 'Staplar längst ner som rör sig med musiken (riktiga frekvenser när Musikpuls är på "I takt").', sw(P.musicViz !== false, 'data-tg2="musicViz"')),
    ]));
    // Spotify-nycklar ligger hopfällt: de behövs inte, allt det viktiga läses direkt från datorn
    $('p-music').insertAdjacentHTML('beforeend', `<details class="adv" id="spAdv" ${window.SPOPEN || SPMSG ? 'open' : ''}><summary><b>Avancerat (valfritt): Spotify-nycklar</b>${SPHAS ? ' <span style="color:#3ddc97">· sparade ✓</span>' : ''}<span class="d">Behövs inte. Ger lite mer detaljerade genrer (t.ex. "emo rap" i stället för "Alternative") och fler omslag i ovanliga fall.</span></summary></details>`);
    $('spAdv').addEventListener('toggle', e => { window.SPOPEN = e.target.open; });
    $('spAdv').insertAdjacentHTML('beforeend', grp('SPOTIFY-NYCKLAR', [
      row('Så gör du', 'Gå till <b>developer.spotify.com/dashboard</b>, logga in och tryck <b>Create app</b>. Skriv valfritt namn, och som Redirect URI <span class="mono">http://127.0.0.1:8888/callback</span> (används inte). Bocka i <b>Web API</b> och spara. Öppna appen → <b>Settings</b> och kopiera Client ID och Client Secret hit. Spotify kräver Premium för egna utvecklarappar.', '<button class="btn" data-act="spopen">Öppna Spotify för utvecklare</button>'),
      row('Client ID', SPHAS ? '<span style="color:#3ddc97">Sparad ✓</span> Ön söker omslag i Spotify först.' : '', `<input type="text" id="spId" placeholder="${SPHAS ? 'Sparad' : '32 tecken'}" style="width:230px" autocomplete="off">`),
      row('Client Secret', SPMSG ? `<span style="color:#ff8a8a">${esc(SPMSG)}</span>` : 'Sparas krypterad på datorn och skickas bara till Spotify.', `<div class="sws"><input type="password" id="spSecret" placeholder="32 tecken" style="width:170px" autocomplete="off"><button class="btn" data-act="spsave">Spara</button>${SPHAS ? '<button class="btn g" data-act="spclear">Ta bort</button>' : ''}</div>`),
    ]));
    $('p-music').insertAdjacentHTML('beforeend', grp('VILKEN LÅT ÄR DET HÄR?', [
      row('Så gör du', `Tryck ${esc(pretty(P.keys?.recog || '')) || 'kortkommandot'} (eller sök "låt" i Snabbsök). Ön lyssnar på datorns ljud i 8 sekunder, bara då, och skickar klippet till AudD som känner igen låten. Inget sparas på datorn.`, ''),
      row('Egen AudD-nyckel', 'Utan nyckel går det cirka 10 gånger per dag. Gratis konto på dashboard.audd.io ger 300 sökningar. Nyckeln stannar på datorn.', `<div class="sws"><input type="password" id="auddToken" value="${esc(P.auddToken || '')}" maxlength="64" placeholder="Ingen (gratisläge)" style="width:180px" autocomplete="off"><button class="btn" data-act="audd">Spara</button></div>`),
    ]));
  }
  if (page === 'claude') {
    $('p-claude').insertAdjacentHTML('beforeend', grp('FÖRKLARA DET HÄR', [
      row('Så gör du', `Markera text var som helst, kopiera (Ctrl+C) och tryck ${esc(pretty(P.keys?.explain || '')) || 'kortkommandot'}. Claude svarar i ön. Ön trycker aldrig tangenter åt dig, därför kopierar du själv.`, ''),
      row('Svar', '', seg('explainStyle', [['simple', 'Enkelt'], ['tech', 'Tekniskt'], ['translate', 'Översätt']])),
    ]));
    $('p-claude').insertAdjacentHTML('beforeend', grp('ÖVERSÄTT OCH LÄS TEXT', [
      row('Översätt urklipp', `Kopiera text på ett annat språk och tryck ${esc(pretty(P.keys?.translate || '')) || 'kortkommandot'}. Claude översätter till svenska (är det redan svenska blir det engelska).`, ''),
      row('Text från bild', `Tryck ${esc(pretty(P.keys?.ocr || '')) || 'kortkommandot'} och dra en ruta runt texten. Windows läser texten på datorn (inget skickas iväg) och den hamnar i urklipp. Funkar på bilder, videor, spel och skyddade PDF:er.`, ''),
    ]));
  }
  if (page === 'net') {
    const ifs = NETI?.ifaces || [], E = P.petEvents || {};
    $('p-net').innerHTML = grp('VPN', [
      row('Status', NETI ? (NETI.vpn.on ? `<span style="color:#3ddc97">På</span> · ${esc(NETI.vpn.name)}` : '<span style="color:#ff8a8a">Av</span>') : 'Söker…', ''),
      row('Din VPN-app', 'Den som öppnas med knappen i Nät-fliken och i Glimts varning.' + (P.vpnApp === 'other' ? `<br><span class="mono">${esc(P.vpnAppPath || 'Ingen app vald')}</span>` : ''), `<div class="sws"><select data-sel="vpnApp">${[['proton', 'Proton VPN'], ['surfshark', 'Surfshark'], ['nordvpn', 'NordVPN'], ['mullvad', 'Mullvad VPN'], ['other', 'Annan app…']].map(([v, l]) => `<option value="${v}" ${P.vpnApp === v ? 'selected' : ''}>${l}</option>`).join('')}</select>${P.vpnApp === 'other' ? '<button class="btn g" data-act="vpnpick">Välj…</button>' : ''}</div>`),
      row('Vilket nätverkskort är VPN', 'Automatisk känner igen Proton, Surfshark, NordVPN, Mullvad, WireGuard, OpenVPN och liknande. Välj själv om det blir fel.', `<select data-sel="vpnAdapter"><option value="">Automatisk</option>${ifs.map(x => `<option value="${esc(x.name)}" ${P.vpnAdapter === x.name ? 'selected' : ''}>${esc(x.name)} (${esc(x.ip)})</option>`).join('')}${P.vpnAdapter && !ifs.some(x => x.name === P.vpnAdapter) ? `<option selected value="${esc(P.vpnAdapter)}">${esc(P.vpnAdapter)} (inte anslutet nu)</option>` : ''}</select>`),
      row('Varna när VPN slås av', 'Husdjuret säger till direkt i en bubbla.', sw(E.vpn !== false, 'data-pev="vpn"')),
    ]) + grp('INTERNET', [
      row('Ping', 'Mäter svarstiden mot en server var tionde sekund. Kontaktar servern du väljer.', sw(P.netPing, 'data-tg="netPing"')),
      row('Server för ping', '', `<input type="text" id="pinghost" value="${esc(P.pingHost)}" style="width:180px">`),
      row('Visa publik IP automatiskt när VPN ändras', 'Frågar Cloudflare (1.1.1.1) vilken IP och vilket land du syns från.', sw(P.netAutoIp, 'data-tg="netAutoIp"')),
      row('Hastighetstest', 'Körs bara när du trycker Testa i Nät-fliken. Laddar ner 25 MB och upp 8 MB mot speed.cloudflare.com.', ''),
    ]);
  }

  if (page === 'localai') {
    if (!LAI && !window._laiL) { window._laiL = 1; laiLoad().finally(() => { window._laiL = 0; }); }
    const L = LAI, list = L?.models || [], cur = P.localModel || '';
    $('p-localai').innerHTML = grp('ANSLUTNING', [
      row('Serverns adress', 'LM Studio: http://127.0.0.1:1234 · Ollama: http://127.0.0.1:11434', `<div class="sws"><input type="text" id="laiUrl" value="${esc(P.localUrl || 'http://127.0.0.1:1234')}" style="width:210px"><button class="btn" data-act="laitest">Testa</button></div>`),
      row('Status', !L ? 'Kollar…' : L.ok ? `<span style="color:#3ddc97">Ansluten</span> · ${list.length} ${list.length === 1 ? 'modell' : 'modeller'} laddade/tillgängliga` : `<span style="color:#ff8a8a">${esc(L.error)}</span>`, ''),
      row('Modell', list.length ? 'Den som används i chatten, av Glimt och för översättning. "Första tillgängliga" tar den som är laddad i LM Studio.' : 'Starta LM Studio, ladda en modell och tryck Testa.',
        list.length ? `<select id="laiModel" style="max-width:240px"><option value="" ${!cur ? 'selected' : ''}>Första tillgängliga</option>${list.map(m => `<option ${m === cur ? 'selected' : ''} value="${esc(m)}">${esc(m)}</option>`).join('')}${cur && !list.includes(cur) ? `<option selected value="${esc(cur)}">${esc(cur)} (inte laddad)</option>` : ''}</select>` : ''),
    ]) + grp('ANVÄND DEN TILL', [
      row('Chatten i ön', 'Välj "💻 Lokal" som modell i Claude-flikens meny (▾), eller här. Bara chatt: den lokala AI:n kan inte läsa eller ändra filer.', `<button class="btn ${P.chatModel === 'local' ? 'g' : ''}" data-act="laichat">${P.chatModel === 'local' ? 'Byt tillbaka till Claude' : 'Använd lokal AI i chatten'}</button>`),
      row('Låt den tänka', 'Mer genomtänkta svar men långsammare. Gäller chatten.', sw(P.localThink !== false, 'data-tg2="localThink"')),
      row('Prata med ' + esc(P.petName || 'Glimt'), 'Tryck 💬 Prata i Glimt-fliken. Korta svar i Glimts stil, historiken sparas inte.', ''),
      row('Förklara och översätt urklipp', `${esc(pretty(P.keys?.explain || ''))} och ${esc(pretty(P.keys?.translate || ''))} använder den lokala AI:n i stället för Claude, så att din Claude-gräns räcker längre.`, sw(P.localExplain, 'data-tg="localExplain"')),
    ]) + grp('KOM IGÅNG', [
      row('1. Ladda en modell', 'I LM Studio: ladda till exempel Qwen4 35B A3B eller Qwen3.8 27B.', ''),
      row('2. Starta servern', 'I LM Studio: fliken <b>Developer</b> → <b>Start Server</b> (port 1234). Bocka gärna i att den startar automatiskt.', ''),
      row('3. Testa', 'Tryck Testa ovan. Sedan funkar chatten, Glimt och översättningen direkt.', ''),
    ]) + `<p class="sub" style="margin-top:10px">Allt går mellan ön och LM Studio på din egen dator. Inget skickas till Anthropic eller internet när du använder den lokala AI:n.</p>`;
  }
  if (page === 'laptop') {
    const L = PHS?.laptops || [], ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'nyss' : m < 60 ? m + ' min sedan' : m < 1440 ? Math.round(m / 60) + ' h sedan' : Math.round(m / 1440) + ' d sedan'; };
    $('p-laptop').innerHTML = grp('LAPTOPEN', [
      ...(L.length ? L.map(l => row(esc(l.name), l.online ? '<span style="color:#3ddc97">Ansluten</span>' : 'Senast ' + ago(l.last || l.added), `<button class="btn g" data-act="lprm" data-id="${esc(l.id)}">Ta bort</button>`)) : [row('Ingen laptop kopplad', 'Funkar med Linux (t.ex. CachyOS). Texten och filerna går krypterat, direkt över ditt nätverk.', '')]),
      row(L.length ? 'Koppla en till' : 'Koppla laptopen', LPC ? 'Öppna en terminal på laptopen och klistra in kommandot nedan. Det installerar ett litet program i din hemmapp, kopplar ihop och startar det i bakgrunden. Koden gäller i 10 minuter.' : 'Skapar en engångskod som du klistrar in i laptopens terminal.', `<button class="btn" data-act="lpcode">${LPC ? 'Ny kod' : 'Koppla laptop'}</button>`),
      ...(LPC ? [`<div class="row" style="display:block"><textarea readonly id="lpcmd" style="width:100%;height:74px;font:11.5px ui-monospace,monospace;background:rgba(255,255,255,.06);color:inherit;border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:8px;resize:none">${esc(LPC.cmd)}</textarea><div style="display:flex;gap:8px;margin-top:6px"><button class="btn" data-act="lpcopy">Kopiera kommandot</button><span class="sub" style="align-self:center">${LPMSG ? esc(LPMSG) : ''}</span></div></div>`] : []),
    ]) + (L.length ? grp('SKICKA TILL LAPTOPEN', [
      row('Text eller länk', 'Hamnar i laptopens urklipp, med en notis. Länkar går att öppna direkt från notisen.', `<div class="sws"><input type="text" id="lptxt" placeholder="Skriv eller klistra in…" style="width:200px"><button class="btn" data-act="lptext">Skicka</button></div>`),
      row('Fil', 'Sparas i Hämtningar/Claude Island på laptopen. Max 200 MB. Filer går bara när ni är på samma nätverk.', '<button class="btn" data-act="lpfile">Välj fil…</button>'),
      row('Snabbare', 'I Snabbsök: "laptop" skickar urklippet eller en fil. På laptopen: högerklicka på en fil → Skicka till datorn, eller kör <span class="mono">ci-laptop text "…"</span> och <span class="mono">ci-laptop clip</span>.', ''),
    ]) : '') + `<p class="sub" style="margin-top:10px">Laptopen använder samma krypterade koppling som telefonen (port 47830 på ditt nätverk). Är "Internet" påslaget för telefonen fungerar text även när laptopen är hemifrån. Programmet på laptopen finns öppet i appens GitHub-repo (mappen laptop).</p>`;
  }
  if (page === 'servers') {
    const S = SRVI;
    $('p-servers').innerHTML = grp('PTERODACTYL-PANEL', [
      row('Panelens adress', 'Samma adress som du loggar in på i webbläsaren.', `<input type="text" id="ptUrl" value="${esc(P.pteroUrl || '')}" placeholder="https://panel.exempel.se" style="width:240px">`),
      row('Client API-nyckel', `I panelen: klicka på ditt konto uppe till höger → <b>API Credentials</b> → skapa en nyckel (börjar med ptlc_). Nyckeln sparas krypterad på datorn och skickas bara till din panel.${SRVKEY ? ' <span style="color:#3ddc97">Sparad ✓</span>' : ''}`, `<div class="sws"><input type="password" id="ptKey" placeholder="${SRVKEY ? 'Sparad (lämna tomt)' : 'ptlc_…'}" style="width:200px" autocomplete="off"><button class="btn" data-act="ptsave">Koppla</button></div>`),
      row('Status', SRVMSG ? `<span style="color:#ff8a8a">${esc(SRVMSG)}</span>` : !P.pteroUrl ? 'Inte kopplad' : !S ? 'Hämtar…' : S.error ? `<span style="color:#ff8a8a">${esc(S.error)}</span>` : `<span style="color:#3ddc97">Kopplad</span> · ${S.servers.length} ${S.servers.length === 1 ? 'server' : 'servrar'}${S.servers.length ? ': ' + S.servers.map(x => esc(x.name)).join(', ') : ''}`, P.pteroUrl ? '<button class="btn g" data-act="ptclear">Koppla bort</button>' : ''),
      row('Säg till när en server går ner eller kommer upp', 'Glimt säger till i ön.', sw(P.srvAlert !== false, 'data-tg2="srvAlert"')),
      row('Större servrar-flik', 'Ön växer när du öppnar Servrar så att hela korten syns.', sw(P.srvBig !== false, 'data-tg2="srvBig"')),
    ]) + `<p class="sub" style="margin-top:10px">Ön frågar panelen var 30:e sekund. Spelare räknas med samma ping som Minecrafts serverlista (FiveM-servrar i panelen funkar också). Stoppa och starta om kräver två klick.</p>`;
  }
  if (page === 'temps') {
    const T = TEMPI;
    $('p-temps').innerHTML = grp('TEMPERATURER', [
      row('Visa temperaturer', 'Läses från LibreHardwareMonitor, ett gratis program med öppen källkod som kan läsa sensorerna i din Ryzen och Radeon. Windows ger inte ut temperaturer på egen hand.', sw(P.tempOn, 'data-tg="tempOn"')),
      row('Status', !P.tempOn ? 'Av' : !T ? 'Kollar…' : T.ok ? `<span style="color:#3ddc97">Funkar</span> · ${[T.cpu != null ? 'CPU ' + T.cpu + ' °C' : '', T.gpu != null ? 'GPU ' + T.gpu + ' °C' : '', T.hot2 != null ? 'GPU hotspot ' + T.hot2 + ' °C' : ''].filter(Boolean).join(' · ')}${T.fans?.length ? ' · ' + T.fans.map(f => esc(f.name) + ' ' + f.rpm + ' rpm').join(', ') : ''}` : `<span style="color:#ff8a8a">${esc(T.error || 'Hittar inte LibreHardwareMonitor')}</span>`, P.tempOn ? '<button class="btn g" data-act="temptest">Testa igen</button>' : ''),
      row('Varna när CPU:n blir varmare än', '', sl('tempCpuMax', 60, 105, 1, ' °C')),
      row('Varna när GPU:n blir varmare än', 'Gäller GPU-kärnan (inte hotspot).', sl('tempGpuMax', 60, 110, 1, ' °C')),
    ]) + grp('SÅ STÄLLER DU IN LIBREHARDWAREMONITOR (EN GÅNG)', [
      row('1. Ladda ner', 'Ladda ner zip-filen från projektets GitHub, packa upp den i en egen mapp och starta LibreHardwareMonitor.exe (godkänn administratör, det behövs för att läsa sensorerna).', '<button class="btn" data-act="lhmdl">Öppna nedladdningen</button>'),
      row('2. Starta webbservern', 'I LibreHardwareMonitor: <b>Options → Remote Web Server → Run</b>. Porten ska vara 8085.', ''),
      row('3. Starta med Windows', 'Bocka i <b>Options → Start Minimized</b>, <b>Minimize To Tray</b> och <b>Run On Windows Startup</b>.', ''),
      row('Adress', 'Ändra bara om du bytt port i LibreHardwareMonitor.', `<input type="text" id="tempUrl" value="${esc(P.tempUrl || 'http://127.0.0.1:8085')}" style="width:200px">`),
    ]) + `<p class="sub" style="margin-top:10px">Obs: webbservern i LibreHardwareMonitor kan nås från andra datorer i samma nätverk. Den visar bara sensorvärden, men om du vill kan du blockera port 8085 för inkommande trafik i Windows brandvägg.</p>`;
    if (island.platform === 'linux') { // Linux: temperaturerna läses direkt från kärnans sensorer, LibreHardwareMonitor behövs inte
      const pg = $('p-temps'), g = [...pg.querySelectorAll('.gl')].find(x => /LIBREHARDWAREMONITOR/.test(x.textContent));
      if (g) { const box = g.nextElementSibling, p2 = box?.nextElementSibling; g.remove(); box?.remove(); if (p2?.matches('p.sub')) p2.remove(); }
      for (const el of pg.querySelectorAll('*')) if (!el.children.length && /^Läses från LibreHardwareMonitor/.test(el.textContent)) el.textContent = 'Läses direkt från Linux egna sensorer (/sys/class/hwmon) och nvidia-smi för NVIDIA-kort. Inget extra program behövs. Visas inget: installera lm_sensors (sudo pacman -S lm_sensors) och kör sudo sensors-detect.';
    }
  }
  if (page === 'fivem') {
    const x = FXI;
    $('p-fivem').innerHTML = grp('SERVER', [
      row('Adress', 'IP eller domän, med port om den inte är 30120. Ön läser serverns egna öppna sidor (dynamic.json och players.json) var 30:e sekund.', `<input type="text" id="fxaddr" value="${esc(P.fivemAddr)}" placeholder="t.ex. 123.45.67.89:30120" style="width:240px">`),
      row('Status', !P.fivemAddr ? 'Ingen adress' : !x ? 'Kollar…' : x.online ? `<span style="color:#3ddc97">Online</span> · ${esc(x.name)} · ${x.clients}/${x.max} spelare · ${x.ms} ms` : `<span style="color:#ff8a8a">Svarar inte</span> · ${esc(x.error || '')}`, '<button class="btn g" data-act="fxtest">Testa</button>'),
      row('txAdmin-länk', 'Knappen "txAdmin" öppnar panelen i webbläsaren, där du loggar in och kan starta om hela servern.', `<input type="text" id="fxtx" value="${esc(P.fivemTx)}" placeholder="http://123.45.67.89:40120" style="width:240px">`),
      row('Varna när servern går ner', 'Husdjuret säger till direkt.', sw(P.petEvents?.fivem !== false, 'data-pev="fivem"')),
    ]) + grp('STARTA OM RESURSER (VALFRITT)', [
      row('RCON-lösenord', `Samma som <span class="mono">rcon_password</span> i server.cfg. Sparas krypterat på datorn. Ön skickar bara "restart &lt;resurs&gt;".${x?.rcon ? ' <span style="color:#3ddc97">Sparat ✓</span>' : ''}`, `<div class="sws"><input type="password" id="fxpw" placeholder="${x?.rcon ? '••••••••' : 'lösenord'}" style="width:150px"><button class="btn" data-act="fxpw">Spara</button>${x?.rcon ? '<button class="btn g" data-act="fxpwx">Ta bort</button>' : ''}</div>`),
      row('Resurser', 'De du vill kunna starta om från ön, med komma emellan.', `<input type="text" id="fxres" value="${esc(P.fivemRes)}" placeholder="sinners, qb-core, mitt-script" style="width:240px">`),
    ]);
  }
  if (page === 'glimt') {
    $('p-glimt').insertAdjacentHTML('beforeend', grp('FÖDELSEDAG OCH FIRANDEN', [
      row('Födelsedag', 'Husdjuret firar varje år (och varje månad), med konfetti, partyhatt och tårta.', `<input type="date" id="bday" value="${esc(P.petBirthday || (() => { try { return JSON.parse(localStorage.getItem('pet-born') || '""'); } catch { return ''; } })())}" style="color-scheme:dark">`),
      row('Fira saker', 'Konfetti vid 10, 100, 1000 jobb med Claude, fokus-timmar, ny nivå, fredagsmys och nyår.', sw(P.celebrate, 'data-tg="celebrate"')),
    ]));
    $('p-glimt').insertAdjacentHTML('beforeend', grp('GLIMT-VÄNNER', [
      row('Glimt-vänner', 'Se polarnas Glimt i Glimt-fliken (👥 Vänner), tävla om XP, vinka och skicka godis. Bara husdjurets namn, färg, kläder, nivå och XP plus ditt smeknamn skickas, krypterat via ntfy.sh.', sw(P.friendsOn, 'data-tg="friendsOn"')),
      row('Ditt smeknamn', 'Det dina vänner ser bredvid din Glimt.', `<div class="sws"><input type="text" id="nick" value="${esc(P.nick || '')}" maxlength="24" placeholder="${esc(P.name || 'Ditt namn')}" style="width:180px"><button class="btn" data-act="nick">Spara</button></div>`),
    ]));
  }
  if (page === 'layouts') {
    const L2 = LAYS || [];
    $('p-layouts').innerHTML = grp('NY LAYOUT', [row('Spara nuvarande fönster', 'Ställ fönstren som du vill ha dem (t.ex. VS Code till vänster, Claude till höger), ge layouten ett namn och spara. Sparar program, plats, storlek och om de är maximerade.', `<div class="sws"><input type="text" id="layname" maxlength="40" placeholder="T.ex. Kodning" style="width:160px"><button class="btn" data-act="laysave">${LAYBUSY ? 'Sparar…' : 'Spara'}</button></div>`)])
      + (L2.length ? grp('DINA LAYOUTER', L2.map((l, i) => row(`<input type="text" data-layname="${l.id}" value="${esc(l.name)}" maxlength="40" style="width:170px;font-weight:600">${i < 4 ? ` <span class="d" style="font-size:11px">kortkommando: ${esc(pretty(P.keys?.['layout' + (i + 1)] || '') || 'inget (sätt under Kortkommandon)')}</span>` : ''}`,
          `${l.count} fönster: ${esc(l.apps.join(', '))}<br><label style="display:inline-flex;gap:6px;align-items:center;margin-top:4px;cursor:pointer"><input type="checkbox" data-laylaunch="${l.id}" ${l.launch ? 'checked' : ''}> Starta program som inte är igång</label>`,
          `<div class="sws"><button class="btn" data-layapply="${l.id}">Använd</button><button class="btn g" data-layre="${l.id}" title="Spara om med fönstren som de ligger nu">Spara om</button><button class="btn g" data-laydel="${l.id}">✕</button></div>`))) : '')
      + (LAYMSG ? `<div class="box" style="padding:12px 16px">${LAYMSG}</div>` : '')
      + grp('TIPS', [row('Snabbt', 'Använd en layout via snabbsöket (skriv namnet) eller ett kortkommando. Fönster som inte finns hoppas över, eller startas om du kryssat i det. Sparas bara på den här datorn.', '')]);
  }
  if (page === 'disk') {
    const D2 = DISK, gb = b => b >= 1e9 ? (b / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.round(b / 1e6) + ' MB';
    if (!D2) { $('p-disk').innerHTML = grp('DISKSTÄDNING', [row('Mät', 'Räknar hur mycket plats temp, cache och gamla nedladdningar tar. Tar en stund. Inget tas bort förrän du trycker Töm.', `<button class="btn" data-act="dmeasure">${DISKBUSY ? 'Mäter…' : 'Mät nu'}</button>`)]); }
    else {
      const total = D2.cats.reduce((a, c) => a + c.size, 0), dr = D2.drive;
      $('p-disk').innerHTML = (dr ? grp('DISKEN', [row(`${esc(dr.root)} · ${gb(dr.free)} ledigt av ${gb(dr.total)}`, `<div class="dbar"><i style="width:${Math.round((1 - dr.free / dr.total) * 100)}%"></i></div>`, `<button class="btn g" data-act="dmeasure">${DISKBUSY ? 'Mäter…' : 'Mät igen'}</button>`)]) : '')
        + grp(`GÅR ATT TÖMMA · ${gb(total)}`, D2.cats.filter(c => c.size > 1e6).map(c => row(`${esc(c.name)} · <b>${gb(c.size)}</b>`, esc(c.desc), `<button class="btn" data-dclean="${c.id}" data-dname="${esc(c.name)}" data-dsize="${gb(c.size)}" ${DISKBUSY ? 'disabled' : ''}>Töm</button>`)).concat(D2.cats.every(c => c.size <= 1e6) ? [row('Inget att tömma', 'Allt ser rent ut.', '')] : []))
        + (D2.big.length ? grp('STÖRSTA MAPPARNA I DIN ANVÄNDARMAPP', D2.big.map(b => row(esc(b.name), '', `<span class="d">${gb(b.size)}</span>`))) : '')
        + (DISKMSG ? `<div class="box" style="padding:12px 16px">${DISKMSG}</div>` : '');
    }
  }
  if (page === 'phone') {
    const S = PHS || {}, ago = ms => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'nyss' : m < 60 ? m + ' min sedan' : m < 1440 ? Math.round(m / 60) + ' h sedan' : Math.round(m / 1440) + ' d sedan'; };
    const apps = Object.entries(S.apps || {}).sort((a, b) => String(a[1]).localeCompare(String(b[1])));
    $('p-phone').innerHTML = grp('TELEFON', [
      row('Ta emot notiser', 'Notiser från din Android-telefon visas som en pratbubbla i ön. Allt skickas krypterat direkt över ditt eget wifi, ingen server. Första gången frågar Windows brandvägg: välj <b>Privata nätverk</b>.', sw(P.phone, 'data-tg="phone"')),
      ...(P.phone ? [
        row('Status', S.running ? `Lyssnar på ${esc((S.ips || []).join(', ') || 'inget nätverk hittat')} · port ${S.port}` : '<span style="color:#ff8a8a">Startar inte (porten upptagen?)</span>', ''),
        row('Notiser i spel och helskärm', 'Telefonnotiser visas en stund ovanpå spel och helskärm (utan att ta fokus från spelet). Stör ej stoppar dem fortfarande.', sw(P.phoneInGame !== false, 'data-tg2="phoneInGame"')),
      row('Större telefonflik', 'Ön växer när du öppnar Telefon-fliken.', sw(P.phoneBig !== false, 'data-tg2="phoneBig"')),
      row('Bluetooth', 'När telefonen inte når datorn via wifi men är nära (ca 10 m). Para först ihop telefonen med datorn i Windows Bluetooth-inställningar. Kräver Bluetooth på datorn.' + (P.phoneBt !== false ? `<br>${S.bt?.ok ? '<span style="color:#5ee08a">● Bluetooth är redo</span>' : S.bt?.error ? `<span style="color:#ff8a8a">Fungerar inte: ${esc(S.bt.error)}</span>` : '<span class="d">Startar…</span>'}` : '') + ((S.bt?.log || []).length ? `<details open style="margin-top:6px"><summary class="d" style="cursor:pointer">Senaste Bluetooth-händelser</summary><div class="mono d" style="font-size:10.5px;white-space:pre-wrap;user-select:text">${esc(S.bt.log.join('\n'))}</div></details>` : ''), sw(P.phoneBt !== false, 'data-tg2="phoneBt"')),
        row('Via internet', 'När du är borta (mobildata, annat wifi). Går krypterat via den gratis tjänsten ntfy.sh, som bara ser obegripliga data. Text upp till ca 3 000 tecken, inga filer. Slå på hemma så att telefonen får veta det.' + (P.phoneRelay ? `<br>${S.relay?.ok ? '<span style="color:#5ee08a">● Ansluten till ntfy.sh</span>' : S.relay?.error ? `<span style="color:#ff8a8a">${esc(S.relay.error)}</span>` : '<span class="d">Ansluter…</span>'}` : ''), sw(Boolean(P.phoneRelay), 'data-tg="phoneRelay"')),
        row('Koppla en telefon', '1. Installera appen <b>Claude Island Telefon</b> på telefonen (länk i README på GitHub). 2. Ge den åtkomst till notiser. 3. Tryck <i>Skanna QR</i> i appen.', PHQ ? '<button class="btn g" data-act="phcancel">Avbryt</button>' : '<button class="btn" data-act="phpair">Visa QR-kod</button>'),
      ] : []),
    ]) + (P.phone && PHQ ? `<div class="box" style="margin-bottom:18px"><div class="phqr"><img alt="QR-kod" src="data:image/svg+xml;base64,${btoa(PHQ.svg)}"><div><b style="font-size:15px">Skanna med appen</b><div class="d" style="margin-top:4px">Koden gäller i 5 minuter och bara en gång. Telefonen måste vara på samma wifi som datorn.</div><div class="d mono" style="margin-top:6px">Datorns kod: ${esc(S.fp || '')}</div></div></div></div>` : '')
    + (P.phone && (S.phones || []).length ? grp('SKICKA TILL TELEFONEN', [
        row('Text', 'Hamnar i telefonens urklipp och som en notis.', `<div class="sws"><input type="text" id="phtxt" placeholder="Länk, adress, kod…" style="width:240px"><button class="btn" data-act="phtext">Skicka</button></div>`),
        row('Fil', 'Högst 50 MB. Sparas i Hämtade filer på telefonen. Telefonen hämtar den inom några sekunder.', '<button class="btn" data-act="phfile">Välj fil…</button>'),
      ]) : '')
    + (P.phone && (S.phones || []).length ? grp('KOPPLADE TELEFONER', S.phones.map(p => row(esc(p.name) + (p.online ? ' <span style="color:#5ee08a;font-size:11px">● ansluten</span>' : ' <span class="d" style="font-size:11px">● inte ansluten</span>'), 'Senast hörd: ' + ago(p.last) + (p.bat ? ` · batteri ${p.bat.level}%${p.bat.plugged ? ' (laddar)' : ''}` : ''), `<div class="sws"><input type="text" data-phname="${esc(p.id)}" value="${esc(p.name)}" maxlength="40" title="Byt namn: skriv och tryck Enter" style="width:170px"><button class="btn g" data-phrm="${esc(p.id)}">Ta bort</button></div>`))) : '')
    + (P.phone && apps.length ? grp('APPAR', apps.map(([pkg, name]) => row(esc(name || pkg), `<span class="mono">${esc(pkg)}</span>`, sw(!(S.muted || []).includes(pkg), `data-phmute="${esc(pkg)}"`)))) : '')
    + (P.phone && (S.history || []).length ? grp('SENASTE NOTISER', [row('Rensa', 'Notiserna sparas bara på den här datorn.', '<button class="btn g" data-act="phclear">Rensa</button>'), ...S.history.slice(0, 15).map(n => row(`${esc(n.app)}${n.title ? ' · ' + esc(n.title) : ''}`, esc(n.text), `<span class="d">${ago(n.at)}</span>`))]) : '');
  }
  if (page === 'cal') {
    $('p-cal').insertAdjacentHTML('beforeend', grp('VÄDERANIMATION', [
      row('Vädret i ön', 'Regn, snö, sol, moln, dimma, åska eller stjärnor syns svagt bakom innehållet när ön är utfälld. Kräver att väder är påslaget.', sw(P.weatherFx, 'data-tg="weatherFx"')),
      row('Styrka', '', sl('weatherFxStr', 10, 100, 5, '%')),
    ]));
  }
  if (page === 'general') {
    $('p-general').insertAdjacentHTML('afterbegin', grp('PRESTANDA', [
      row('Sparläge', `För datorer med lite kraft: inga löpande animationer, ingen musikpuls, väderanimation eller konfetti, och ön kollar saker mer sällan. ${LITEI ? `Den här datorn: ${LITEI.cores} kärnor, ${LITEI.ram} GB minne${LITEI.weak ? ', räknas som svag' : ''}. Sparläget är <b>${LITEI.on ? 'på' : 'av'}</b> just nu.` : ''}`, seg('lite', [['auto', 'Automatiskt'], ['on', 'På'], ['off', 'Av']])),
    ]));
    $('p-general').insertAdjacentHTML('beforeend', grp('TOMTEJAKTEN', [
      ...[0, 1, 2].map(i => row(`Fiende ${i + 1}`, FACES?.[i] ? 'Egen bild' : 'Tecknad standardbild', `<div class="sws">${FACES?.[i] ? `<img src="${FACES[i]}" style="width:34px;height:34px;border-radius:50%">` : ''}<button class="btn g" data-face="${i}">Välj bild…</button>${FACES?.[i] ? `<button class="btn g" data-facex="${i}">Ta bort</button>` : ''}</div>`)),
    ]) + grp('UPPDATERINGAR', [row('Sök uppdateringar automatiskt', 'Ön kollar GitHub (Lillkillen46/on) några gånger om dagen. Bara versioner med rätt signatur installeras.', sw(P.updAuto, 'data-tg="updAuto"'))]));
    $('p-general').insertAdjacentHTML('beforeend', grp('DAGENS FAKTA (WIDGET)', [
      row('Innehåll', 'Lägg till widgeten "Dagens fakta" på Hem. Klicka på den för nästa.', seg('quoteKind', [['mix', 'Blandat'], ['fakta', 'Fakta'], ['kod', 'Kodtips'], ['citat', 'Citat']])),
    ]));
  }

  if (page === 'feat' || page === 'setup') {
    if (!DRAFT) draftInit();
    const TNm = { home: 'Hem', claude: 'Claude', music: 'Musik', pet: 'Glimt', jul: 'Julkalender', games: 'Spel', fivem: 'FiveM', phone: 'Telefon', net: 'Nät och VPN', focus: 'Fokus', tray: 'Fack', clips: 'Urklipp', notes: 'Anteckningar', cal: 'Kalender', proton: 'Proton' };
    const item = (attr, on, name, desc) => `<label class="fitem ${on ? 'on' : ''}">${cbx(on, attr)}<div><b>${name}</b>${desc ? `<div class="d">${desc}</div>` : ''}</div></label>`;
    $('p-' + page).innerHTML = (page === 'setup' ? `<p class="sub" style="font-size:14.5px">Hej! Bocka i det du vill ha i ön. Saker du bockar ur syns inte och kör inte. Allt kan ändras senare under <b>Mina funktioner</b>.</p>` : `<p class="sub">Bocka i det du vill ha och tryck Spara.</p>`)
      + `<div class="fall"><button class="btn g" data-dall="1">Bocka i allt</button><button class="btn g" data-dall="0">Bocka ur allt</button></div>`
      + `<div class="gl">FLIKAR LÄNGST NER</div><div class="box fgrid" style="margin-bottom:18px">${Object.entries(TNm).map(([k, l]) => item(`data-dtab="${k}"`, DRAFT.tabs.includes(k), l, '')).join('')}</div>`
      + `<div class="gl">CLAUDE CODE</div><div class="box fgrid" style="margin-bottom:18px">${item('data-dhooks="1"', DRAFT.hooks, 'Visa vad Claude Code gör', 'Kopplar ön till Claude Code (hooks, bara på din dator)')}</div>`
      + FEATS.map(([g, list]) => `<div class="gl">${g}</div><div class="box fgrid" style="margin-bottom:18px">${list.map(x => item(`data-dfeat="${x[0]}"`, DRAFT.f[x[0]], x[1], x[2])).join('')}</div>`).join('')
      + (page === 'setup' ? `<div class="setupbar"><button class="btn big" data-setupdone>Klar, starta ön ✓</button></div>` : saveBar());
  }
  if (page === 'about') {
    const u = UPD; $('p-about').innerHTML = `<p class="sub">Version v${esc(String(P.version).split('.')[1] || P.version)} · egen kod, öppen och läsbar i mappen resources\\app.</p>
    <div class="box upd" style="margin-bottom:12px"><div style="flex:1"><b>${!u ? 'Söker…' : u.newer ? `Ny version: v${u.latest}` : `Du har v${u.current}`}</b><div class="d mut" style="font-size:12.5px;margin-top:3px">${!u ? 'Kollar GitHub…' : u.newer ? (u.src === 'github' ? 'Nedladdad från GitHub och kontrollerad. Ön startar om med den nya versionen. Inställningar, anteckningar och husdjuret finns kvar.' : `Hittade ${esc(u.name)} i Hämtade filer.`) : u.gh?.error ? `Kunde inte nå GitHub: ${esc(u.gh.error)}` : u.gh?.at ? 'Du har den senaste versionen.' : u.auto ? 'Ön kollar GitHub automatiskt några gånger om dagen.' : 'Automatisk koll är avstängd. Tryck Sök efter uppdatering.'}</div></div>
      <button class="btn g" data-act="updcheck">Sök efter uppdatering</button>${u?.newer ? '<button class="btn" data-act="updrun">Uppdatera</button>' : ''}</div>
    <div class="box upd" style="margin-bottom:18px"><div style="flex:1"><b>Felsökning</b><div class="d mut" style="font-size:12.5px;margin-top:3px">Strular något? Kopiera felsökningsinfo och skicka den till den som hjälper dig. Den innehåller version, Windows-version, vilka funktioner som är på och de senaste felen, men inga lösenord, nycklar eller adresser.${DIAGMSG ? `<br><span style="color:#3ddc97">${esc(DIAGMSG)}</span>` : ''}</div></div>
      <button class="btn g" data-act="diagopen">Öppna loggmappen</button><button class="btn" data-act="diagcopy">Kopiera felsökningsinfo</button></div>
    <div class="cols" style="grid-template-columns:1fr 1fr"><div class="box"><div class="h">Det här gör den</div><div style="padding:14px 16px"><ul class="bul"><li>Visar vad Claude Code gör: status, verktyg, prompter och tokens</li><li>Chatt med Claude direkt i ön</li><li>Musik med omslag, låttext och spela/pausa/nästa</li><li>Proton Mail (olästa), Pass, VPN och Authenticator</li><li>Fokus-timer, kalender, väder, anteckningar, fack och urklipp</li><li>Glimt med kläder, pratbubblor och påminnelser</li><li>Spel, julkalender och statistik</li><li>Uppdaterar sig från zip-filer i Hämtade filer</li></ul></div></div>
    <div class="box"><div class="h">Det här gör den aldrig</div><div style="padding:14px 16px"><ul class="bul"><li>Kontaktar internet för annat än det du har bockat i (uppdateringar från GitHub, väder, låttext, omslag, kalender, FiveM)</li><li>Trycker tangenter eller klickar åt dig</li><li>Kör annan PowerShell än sina egna fasta skript, och installationsskriptet när du själv trycker Uppdatera</li><li>Läser innehållet i dina mail eller lösenord (bara antal olästa via Bridge)</li><li>Använder Google eller andra mailtjänster</li><li>Tar betalt eller kräver konto</li></ul></div></div></div>`;
  }
}

// ---- bocka i: utkast som sparas med Spara ----
const ALLT = ['home', 'claude', 'music', 'pet', 'jul', 'games', 'fivem', 'phone', 'net', 'focus', 'tray', 'clips', 'notes', 'cal', 'proton', 'set'];
const cbx = (on, attr) => `<span class="cbx"><input type="checkbox" ${attr} ${on ? 'checked' : ''}><i></i></span>`;
const FEATS = [
  ['GLIMT', [['notquiet', 'Glimt får säga till', 'Bocka ur för Stör ej: inga bubblor alls', P => !P.quiet, v => ({ quiet: !v })], ['pet', 'Glimt, husdjuret', 'Syns i ön och får XP när du jobbar', P => P.pet, v => ({ pet: v })],
    ['talk', 'Glimt pratar', 'Små bubblor när något händer', P => P.petTalk !== 'off', v => ({ petTalk: v ? (P.petTalk === 'off' ? 'some' : P.petTalk) : 'off' })],
    ['voice', 'Glimts röst', 'Ett litet pip när Glimt pratar', P => P.petVoice !== 'off', v => ({ petVoice: v ? (P.petVoice === 'off' ? 'chirp' : P.petVoice) : 'off' })],
    ['remind', 'Påminnelser', 'Vatten, sträcka på sig och paus', P => P.remind?.on !== false, v => ({ remind: { ...P.remind, on: v } })],
    ['celebrate', 'Firanden', 'Konfetti vid milstolpar, fredagsmys och nyår', P => P.celebrate !== false, v => ({ celebrate: v })]]],
  ['LJUD OCH MUSIK', [['sound', 'Ljud från ön', 'Pling när Claude är klar, alarm med mera', P => P.sound !== false, v => ({ sound: v })],
    ['pulse', 'Musikpuls', 'Ön:s kant slår i takt med musiken', P => P.pulse !== 'off', v => ({ pulse: v ? (P.pulse === 'off' ? 'beat' : P.pulse) : 'off' })],
    ['lyrics', 'Låttext', 'Hämtas från lrclib.net', P => Boolean(P.lyrics), v => ({ lyrics: v })],
    ['webArt', 'Omslag från internet', 'När Windows inte ger någon bild', P => P.webArt !== false, v => ({ webArt: v })]]],
  ['UTSEENDE', [['confetti', 'Konfetti när Claude är klar', '', P => P.confetti !== false, v => ({ confetti: v })],
    ['weatherFx', 'Väderanimation', 'Regn, snö och sol i ön (kräver väder)', P => P.weatherFx !== false, v => ({ weatherFx: v })]]],
  ['NÄTVERK', [['vpnwarn', 'Varna när VPN slås av', '', P => P.petEvents?.vpn !== false, v => ({ petEvents: { vpn: v } })],
    ['netPing', 'Ping', 'Mäter svarstiden mot en server', P => Boolean(P.netPing), v => ({ netPing: v })]]],
  ['DATORN', [['notlite', 'Alla animationer', 'Bocka ur för sparläge på svagare datorer', P => P.lite === 'off' || (P.lite !== 'on' && !LITEI?.weak), v => ({ lite: v ? 'off' : 'on' })], ['updAuto', 'Sök uppdateringar automatiskt', 'Kollar GitHub (Lillkillen46/on) några gånger om dagen', P => P.updAuto !== false, v => ({ updAuto: v })], ['autostart', 'Starta med Windows', 'Ön startar när du loggar in', P => Boolean(P.autostart), v => ({ autostart: v })]]],
];
let DRAFT = null, draftPage = '';
function draftInit() { DRAFT = { tabs: [...P.tabs], f: Object.fromEntries(FEATS.flatMap(g => g[1]).map(x => [x[0], Boolean(x[3](P))])), hooks: Boolean(hooks?.installed) }; }
function draftDirty() { if (!DRAFT) return false; const f0 = Object.fromEntries(FEATS.flatMap(g => g[1]).map(x => [x[0], Boolean(x[3](P))]));
  return JSON.stringify([...DRAFT.tabs].sort()) !== JSON.stringify([...P.tabs].sort()) || Object.keys(f0).some(k => f0[k] !== DRAFT.f[k]) || DRAFT.hooks !== Boolean(hooks?.installed); }
const saveBar = () => draftDirty() ? `<div class="savebar"><span>Du har ändringar som inte är sparade</span><button class="btn g" data-dundo>Ångra</button><button class="btn" data-dsave>Spara</button></div>` : '';
async function draftSave(setup) {
  const patch = {}, merge = (a, b) => { for (const [k, v] of Object.entries(b)) a[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' ? { ...a[k], ...v } : v; };
  for (const x of FEATS.flatMap(g => g[1])) if (Boolean(x[3](P)) !== DRAFT.f[x[0]]) merge(patch, x[4](DRAFT.f[x[0]]));
  const order = [...P.tabs, ...ALLT.filter(k => !P.tabs.includes(k))]; patch.tabs = order.filter(k => DRAFT.tabs.includes(k));
  if (setup) Object.assign(patch, { askedSetup: true, askedAutostart: true, askedHooks: true });
  await save(patch);
  if (DRAFT.hooks !== Boolean(hooks?.installed)) { if (DRAFT.hooks) await island.hooksQuick(true); else await island.remove(); hooks = await island.hooksState(); }
  DRAFT = null; if (setup) return window.close(); draw();
}
document.addEventListener('change', e => { const d = e.target.dataset || {}; if (!(d.dtab || d.dfeat || d.dhooks)) return; if (!DRAFT) draftInit(); const on = e.target.checked;
  if (d.dtab) DRAFT.tabs = on ? [...new Set([...DRAFT.tabs, d.dtab])] : DRAFT.tabs.filter(x => x !== d.dtab);
  if (d.dfeat) DRAFT.f[d.dfeat] = on; if (d.dhooks) DRAFT.hooks = on; draw(); });
let LITEI = null; const loadLite = () => island.liteInfo().then(x => { LITEI = x; if (page === 'general') draw(); }); loadLite(); island.onPrefs?.(() => setTimeout(loadLite, 50));
let FACES = null; const loadFacesS = () => island.faces.get().then(f => { FACES = f; if (page === 'general') draw(); }); loadFacesS(); island.faces.on(loadFacesS);
const RTPL = [['🟤', 'Snus', 45], ['💊', 'Ta medicin', 480], ['🍎', 'Ät något', 180], ['🚶', 'Gå en sväng', 120], ['🪟', 'Vädra rummet', 120], ['🦷', 'Borsta tänderna', 720]];
let SPHAS = false, SPMSG = ''; island.spotify?.has().then(h => { SPHAS = h; if (page === 'music') draw(); });
let LAI = null; const laiLoad = async () => { LAI = await island.local.models($('laiUrl')?.value?.trim() || P.localUrl); if (page === 'localai') draw(); };
let LPC = null, LPN = 0, LPMSG = '', SRVMSG = '', SRVI = null, SRVKEY = false, TEMPI = null; island.servers.state().then(x => { SRVI = x; if (page === 'servers') draw(); }); island.servers.on(x => { SRVI = x; if (page === 'servers') draw(); }); island.servers.hasKey().then(k => { SRVKEY = k; if (page === 'servers') draw(); });
island.temps?.get().then(x => { TEMPI = x; if (page === 'temps') draw(); }); island.temps?.on(x => { TEMPI = x; if (page === 'temps') draw(); });
let FXI = null; island.fivem.status().then(x => { FXI = x; if (page === 'fivem') draw(); });
let NETI = null; island.netx.info().then(x => { NETI = x; if (page === 'net') draw(); });
let UPD = null, DIAGMSG = ''; island.update.check().then(u => { UPD = u; if (page === 'about') draw(); });
let rq = Promise.resolve(); // spara i tur och ordning så att två snabba ändringar inte skriver över varandra
const saveR = part => (rq = rq.then(() => save({ remind: { ...P.remind, ...(typeof part === 'function' ? part(P.remind) : part) } })).catch(() => {}));
const saveItem = (id, f) => saveR(R => ({ items: R.items.map(x => x.id === id ? { ...x, ...f(x) } : x) }));
document.addEventListener('change', e => { const t = e.target, d = t.dataset || {};
  if (d.slot) return island.slotSet(d.slot, t.value).then(async () => { if (t.value === 'other') await island.proton.pick(d.slot); refresh(); });
  if (d.slothide) return save({ slotHide: { [d.slothide]: !t.checked } }).then(refresh);
  if (d.sel) return save({ [d.sel]: t.value }).then(() => island.netx.info()).then(x => { NETI = x; draw(); });
  if (d.rin) return saveItem(d.rin, () => ({ name: t.value.trim() || 'Påminnelse' }));
  if (d.rie) return saveItem(d.rie, () => ({ icon: t.value.trim() || '🔔' }));
  if (d.rev) return saveItem(d.rev, () => ({ every: Math.max(1, Math.min(480, +t.value || 30)) }));
  if (d.rsl) return saveR({ [d.rsl]: +t.value });
  if (t.id === 'rfrom' || t.id === 'rto') { delete typed[t.id]; return saveR({ [t.id === 'rfrom' ? 'from' : 'to']: t.value }); }
  if (t.id === 'petname') return save({ petName: t.value.trim() || 'Glimt' });
  if (t.id === 'laiModel') return save({ localModel: t.value });
  if (t.id === 'laiUrl') return save({ localUrl: t.value.trim() }).then(laiLoad);
  if (t.id === 'tempUrl') return save({ tempUrl: t.value.trim() }).then(async () => { TEMPI = await island.temps.poll(); draw(); });
  if (t.id === 'fxaddr') { delete typed.fxaddr; return save({ fivemAddr: t.value.trim() }).then(async () => { FXI = null; draw(); FXI = await island.fivem.status(); draw(); }); }
  if (t.id === 'fxtx') { delete typed.fxtx; return save({ fivemTx: t.value.trim() }); }
  if (t.id === 'fxres') { delete typed.fxres; return save({ fivemRes: t.value }); }
  if (t.id === 'bday') return save({ petBirthday: t.value });
  if (t.id === 'pinghost') { delete typed.pinghost; return save({ pingHost: t.value.trim() || '1.1.1.1' }); }
});
document.addEventListener('input', e => { const d = e.target.dataset || {}; if (d.rsl) { const v = document.querySelector(`[data-rslv="${d.rsl}"]`); if (v) v.textContent = d.rsl === 'idle' && +e.target.value === 0 ? 'av' : e.target.value + ' min'; } });
async function save(part) { P = { ...P, ...(await island.setPrefs(part)) }; draw(); }
async function refresh() { hooks = await island.hooksState(); prot = await island.proton.state(); draw(); }

document.addEventListener('click', async e => {
  const t = e.target, pg = t.closest('[data-p]'); if (pg) return go(pg.dataset.p);
  const pos = t.closest('[data-pos]'); if (pos) return save({ pos: pos.dataset.pos });
  const acc = t.closest('[data-acc]'); if (acc) return save({ accent: acc.dataset.acc });
  const ad = t.closest('[data-aadd]'); if (ad) { await save({ apps: [...(P.apps || []), { id: String(Date.now()), name: ad.dataset.aname2, target: ad.dataset.aadd, startup: false, dock: true }] }); return; }
  const adel = t.closest('[data-adel]'); if (adel) return save({ apps: P.apps.filter(x => x.id !== adel.dataset.adel) });
  const amv = t.closest('[data-amv]'); if (amv && !amv.disabled) { const [id, d] = amv.dataset.amv.split(':'); const a = [...P.apps], i = a.findIndex(x => x.id === id), j = i + +d; if (i >= 0 && j >= 0 && j < a.length) { [a[i], a[j]] = [a[j], a[i]]; return save({ apps: a }); } return; }
  const sc = t.closest('[data-setc]'); if (sc) return save({ [sc.dataset.setc]: sc.dataset.c });
  const cd = t.closest('[data-card]'); if (cd) { const k = cd.dataset.card, c = [...(P.cards || [])]; const i = c.indexOf(k); if (i >= 0) { if (c.length > 1) c.splice(i, 1); } else { if (c.length >= 4) c.shift(); c.push(k); } return save({ cards: c }); }
  const cc = t.closest('[data-cc]'); if (cc) return save({ clockColor: cc.dataset.cc, clockGrad: '' });
  const cgr = t.closest('[data-cg]'); if (cgr) return save({ clockGrad: cgr.dataset.cg });
  const mv = t.closest('[data-mv]'); if (mv && !mv.disabled) { const [list, k, d] = mv.dataset.mv.split(':'); const a = [...P[list]]; const i = a.indexOf(k), j = i + +d; if (i >= 0 && j >= 0 && j < a.length) { [a[i], a[j]] = [a[j], a[i]]; return save({ [list]: a }); } return; }
  const kv = t.closest('[data-k][data-v]'); if (kv) { const v = kv.dataset.k === 'clockWeight' ? +kv.dataset.v : kv.dataset.v; if (kv.dataset.k === 'pack') sample(v); return save({ [kv.dataset.k]: v }); }
  const kk = t.closest('[data-key]'); if (kk) { REC = REC === kk.dataset.key ? '' : kk.dataset.key; return draw(); }
  const fc = t.closest('[data-face]'); if (fc) return island.faces.pick(+fc.dataset.face);
  const fx2 = t.closest('[data-facex]'); if (fx2) return island.faces.reset(+fx2.dataset.facex);
  const tp = t.closest('[data-rtpl]'); if (tp) { const [icon, name, every] = RTPL[+tp.dataset.rtpl]; return saveR(R => ({ items: R.items.some(x => x.name === name) ? R.items : [...R.items, { id: 'c' + Date.now().toString(36), name, icon, every, on: true }] })); }
  const pre = t.closest('[data-pre]'); if (pre) { const want = { all: null, simple: ['home', 'claude', 'music', 'focus', 'notes'], claude: ['home', 'claude'], fun: ['home', 'claude', 'music', 'pet', 'games', 'jul'] }[pre.dataset.pre];
    if (!DRAFT) draftInit(); DRAFT.tabs = want ? [...want] : ALLT.filter(k => k !== 'set'); return draw(); }
  if (t.closest('[data-dsave]')) return draftSave();
  if (t.closest('[data-dundo]')) { DRAFT = null; return draw(); }
  if (t.closest('[data-dall]')) { const on = t.closest('[data-dall]').dataset.dall === '1'; for (const k of Object.keys(DRAFT.f)) DRAFT.f[k] = on; DRAFT.hooks = on; DRAFT.tabs = on ? ALLT.filter(k => k !== 'set') : ['home', 'claude']; return draw(); }
  if (t.closest('[data-setupdone]')) return draftSave(true);
  const rmt = t.closest('[data-rmt]'); if (rmt) return saveR(R => ({ [rmt.dataset.rmt]: !R[rmt.dataset.rmt] }));
  const pev = t.closest('[data-pev]'); if (pev) return save({ petEvents: { [pev.dataset.pev]: P.petEvents?.[pev.dataset.pev] === false } });
  const rmv = t.closest('[data-rmv]'); if (rmv) return saveR({ [rmv.dataset.rmv]: rmv.dataset.v });
  const rion = t.closest('[data-rion]'); if (rion) return saveItem(rion.dataset.rion, x => ({ on: !x.on }));
  const rdel = t.closest('[data-rdel]'); if (rdel) return saveR(R => ({ items: R.items.filter(x => x.id !== rdel.dataset.rdel) }));
  const rtest = t.closest('[data-rtest]'); if (rtest) return island.remindTest(rtest.dataset.rtest);
  const act = t.closest('[data-act]');
  if (act) { const a = act.dataset.act;
    if (a === 'vpnpick') { await island.vpnPick(); P = await island.getPrefs?.() || P; return draw(); }
    if (a === 'fxtest') { FXI = null; draw(); FXI = await island.fivem.status(); return draw(); }
    if (a === 'fxpw' || a === 'fxpwx') { const r = await island.fivem.setPw(a === 'fxpw' ? $('fxpw').value : ''); if (!r.ok) alert(r.error); delete typed.fxpw; FXI = await island.fivem.status(); return draw(); }
    if (a === 'voicetest') return island.remindTest('__voice');
    if (a === 'radd') { const n = $('rnewn').value.trim(); if (!n) return $('rnewn').focus(); const it = { id: 'c' + Date.now().toString(36), name: n, icon: $('rnewi').value.trim() || '🔔', every: +$('rneww').value || 30, on: true };
      delete typed.rnewn; delete typed.rnewi; delete typed.rneww; $('rnewn').value = ''; $('rnewi').value = ''; return saveR(R => ({ items: [...R.items, it] })); }
    if (a === 'rreset') { if (confirm('Återställa påminnelserna till standardlistan?')) return saveR({ items: null }); return; }
    if (a === 'diagcopy') { const r = await island.diag.copy(); DIAGMSG = `Kopierat (${r.lines} loggrader). Klistra in med Ctrl+V.`; return draw(); }
    if (a === 'diagopen') return island.diag.open();
    if (a === 'updcheck') { UPD = null; draw(); UPD = await island.update.check(true); return draw(); }
    if (a === 'updrun') { act.disabled = true; act.textContent = 'Uppdaterar…'; const r = await island.update.run(); if (r?.ok) { act.textContent = r.full ? 'Installerar…' : 'Startar om…'; return; } act.disabled = false; act.textContent = 'Uppdatera'; if (r?.error) alert('Uppdateringen gick inte:\n\n' + r.error); return; }
    if (a === 'restart') return island.restart(); if (a === 'quit') return island.close();
    if (a === 'reset') { if (confirm('Återställa alla inställningar till standard?')) { P = { ...P, ...(await island.reset()) }; draw(); } return; }
    if (a === 'keyreset') { P = { ...P, ...(await island.keys.reset()) }; return draw(); }
    if (a === 'stclear') { if (confirm('Rensa all statistik?')) ST = await island.stats.clear(); return draw(); }
    if (a === 'apfile') { const f = await island.apps.pickFile(); if (f) { await save({ apps: [...(P.apps || []), { id: String(Date.now()), name: f.name, target: f.target, startup: false, dock: true }] }); AICON = await island.apps.icons(); draw(); } return; }
    if (a === 'aplist') { ALIST = []; draw(); ALIST = await island.apps.startList(); return draw(); }
    if (a === 'chatdir') { await island.chat.pickDir(); return; }
    if (a === 'editpos') { EDITPOS = await island.editPos(!EDITPOS); return draw(); }
    if (a === 'grad') return save({ clockGrad: $('cg1').value + ',' + $('cg2').value });
    if (a === 'tcreset') return save({ tabColors: null });
    if (a === 'phpair') { PHQ = await island.phone.pair(); clearTimeout(PHT); PHT = setTimeout(() => { PHQ = null; if (page === 'phone') draw(); }, PHQ.until - Date.now()); return draw(); }
    if (a === 'phcancel') { PHQ = null; await island.phone.cancel(); return draw(); }
    if (a === 'laysave') { const n = $('layname').value.trim(); LAYBUSY = true; draw(); const r = await island.layouts.save(n); LAYBUSY = false; LAYMSG = r.error ? 'Gick inte: ' + esc(r.error) : `✓ Sparade ${r.count} fönster.`; LAYS = await island.layouts.list(); return draw(); }
    if (a === 'dmeasure') { DISKBUSY = true; DISKMSG = ''; draw(); DISK = await island.disk.measure() || DISK; DISKBUSY = false; return draw(); }
    if (a === 'phclear') { await island.phone.clear(); return; }
    if (a === 'nick') return save({ nick: $('nick').value.trim() });
    if (a === 'audd') return save({ auddToken: $('auddToken').value.trim() });
    if (a === 'spopen') return island.spotify.open();
    if (a === 'spsave') { act.disabled = true; act.textContent = 'Kollar…'; const r = await island.spotify.save($('spId').value, $('spSecret').value); act.disabled = false; act.textContent = 'Spara'; SPMSG = r.ok ? '' : r.error; if (r.ok) { SPHAS = true; delete typed.spId; delete typed.spSecret; } return draw(); }
    if (a === 'spclear') { await island.spotify.clear(); SPHAS = false; return draw(); }
    if (a === 'laitest') { const u = $('laiUrl').value.trim(); await save({ localUrl: u }); LAI = null; draw(); return laiLoad(); }
    if (a === 'laichat') return save({ chatModel: P.chatModel === 'local' ? 'default' : 'local' });
    if (a === 'lpcode') { LPC = await island.laptop.code(); LPN = (PHS?.laptops || []).length; LPMSG = ''; return draw(); }
    if (a === 'lpcopy') { await island.copyText?.(LPC?.cmd || ''); LPMSG = 'Kopierat ✓ Klistra in i laptopens terminal (Ctrl+Shift+V).'; return draw(); }
    if (a === 'lprm') { if (!confirm('Ta bort laptopen? Den måste kopplas igen för att kunna skicka.')) return; await island.phone.remove(act.dataset.id); return; }
    if (a === 'lptext') { const v = $('lptxt').value.trim(); if (!v) return; const n = await island.laptop.text(v); $('lptxt').value = ''; delete typed.lptxt; act.textContent = n ? 'Skickad ✓' : 'Ingen laptop'; setTimeout(() => { act.textContent = 'Skicka'; }, 2500); return; }
    if (a === 'lpfile') { const r = await island.laptop.file(); if (r?.ok) { act.textContent = 'Skickar ' + r.name + '…'; setTimeout(() => { act.textContent = 'Välj fil…'; }, 3000); } else if (r?.error) alert(r.error); return; }
    if (a === 'ptsave') { act.disabled = true; act.textContent = 'Kollar…'; const r = await island.servers.setup($('ptUrl').value, $('ptKey').value); act.disabled = false; act.textContent = 'Koppla';
      if (!r.ok) { SRVMSG = r.error; return draw(); } SRVMSG = ''; SRVKEY = true; SRVI = null; delete typed.ptKey; P.pteroUrl = $('ptUrl').value.trim().replace(/\/+$/, ''); return draw(); }
    if (a === 'ptclear') { await island.servers.clear(); SRVKEY = false; SRVI = null; P.pteroUrl = ''; return draw(); }
    if (a === 'temptest') { TEMPI = null; draw(); TEMPI = await island.temps.poll(); return draw(); }
    if (a === 'lhmdl') return island.temps.download();
    if (a === 'phtext') { const v = $('phtxt').value.trim(); if (!v) return; await island.phone.text(v); $('phtxt').value = ''; act.textContent = 'Skickad ✓'; setTimeout(() => { act.textContent = 'Skicka'; }, 2000); return; }
    if (a === 'phfile') { const r = await island.phone.file(); if (r?.ok) { act.textContent = 'Skickar ' + r.name + '…'; setTimeout(() => { act.textContent = 'Välj fil…'; }, 3000); } else if (r?.error) { act.textContent = r.error; } return; }
    if (a === 'ics') return save({ ics: $('ics').value.trim() });
    if (a === 'icsG') return save({ icsG: $('icsG').value.trim() });
    if (a === 'icsr') { ICSI = await island.ics.refresh(); return draw(); }
    if (a === 'city') return save({ city: $('city').value.trim(), weatherOn: true }); }
  const la = t.closest('[data-layapply]'); if (la) { const r = await island.layouts.apply(la.dataset.layapply); LAYMSG = r.error ? 'Gick inte: ' + esc(r.error) : `✓ Flyttade ${r.placed} fönster${r.started ? `, startade ${r.started}` : ''}${r.missing ? ` · saknas: ${esc(r.missing)}` : ''}.`; return draw(); }
  const lr = t.closest('[data-layre]'); if (lr) { const r = await island.layouts.save('', lr.dataset.layre); LAYMSG = r.error ? 'Gick inte: ' + esc(r.error) : `✓ Sparade om (${r.count} fönster).`; LAYS = await island.layouts.list(); return draw(); }
  const ld = t.closest('[data-laydel]'); if (ld) { if (!confirm('Ta bort layouten?')) return; await island.layouts.remove(ld.dataset.laydel); LAYS = await island.layouts.list(); return draw(); }
  const ll = t.closest('[data-laylaunch]'); if (ll) { await island.layouts.update(ll.dataset.laylaunch, { launch: ll.checked }); LAYS = await island.layouts.list(); return; }
  const dc = t.closest('[data-dclean]'); if (dc) {
    if (!confirm(`Töm ${dc.dataset.dname} (${dc.dataset.dsize})?\n\nCache och temp raderas (de byggs upp igen). Gamla nedladdningar flyttas till papperskorgen. Filer som används just nu hoppas över.`)) return;
    DISKBUSY = true; draw(); const r = await island.disk.clean(dc.dataset.dclean);
    DISKMSG = r?.error ? 'Gick inte: ' + esc(r.error) : `✓ Frigjorde ${r.freed >= 1e9 ? (r.freed / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.round(r.freed / 1e6) + ' MB'}${r.skipped ? ` · ${r.skipped} filer används just nu och hoppades över` : ''}.`;
    DISK = await island.disk.measure() || DISK; DISKBUSY = false; return draw();
  }
  const prm = t.closest('[data-phrm]'); if (prm) { await island.phone.remove(prm.dataset.phrm); return; }
  const pmu = t.closest('[data-phmute]'); if (pmu) { await island.phone.mute(pmu.dataset.phmute, !(PHS?.muted || []).includes(pmu.dataset.phmute)); return; }
  const tg2 = t.closest('[data-tg2]'); if (tg2) return save({ [tg2.dataset.tg2]: P[tg2.dataset.tg2] === false });
  const tg = t.closest('[data-tg]'); if (tg) return save({ [tg.dataset.tg]: !P[tg.dataset.tg] });
  if (t.closest('[data-hk]')) { hooks.installed ? await island.remove() : await island.install(); return refresh(); }
  const pp = t.closest('[data-pp]'); if (pp) { const k = pp.dataset.pp; prot[k]?.chosen ? await island.proton.clear(k) : await island.proton.pick(k); return refresh(); }
  const po = t.closest('[data-po]'); if (po) return island.proton.open(po.dataset.po);
  if (t.closest('[data-ms]')) { mailMsg = 'Testar…'; draw(); const r = await island.mail.save({ user: $('mu').value.trim(), pass: $('mp').value.trim(), port: $('mpt').value.trim() });
    if (r.ok || r.set) { delete typed.mu; delete typed.mp; } mailMsg = r.ok || r.set ? '' : ({ missing: 'Fyll i alla fält.', 'bridge-off': 'Hittar inte Bridge. Är Proton Mail Bridge igång?', login: 'Fel användarnamn eller Bridge-lösenord.', timeout: 'Bridge svarade inte.', 'no-safe-storage': 'Windows kan inte kryptera lösenordet.' }[r.error] || 'Det gick inte: ' + r.error); if (r.set) mail = r; return draw(); }
  if (t.closest('[data-mr]')) { mail = await island.mail.refresh(); return draw(); }
  if (t.closest('[data-mf]')) { mail = await island.mail.forget(); return draw(); }
});
document.addEventListener('input', e => { const d = e.target.dataset || {}; if (d.sl) { const v = document.querySelector(`[data-slv="${d.sl}"]`); if (v) v.textContent = e.target.value + v.textContent.replace(/^[\d.]+/, ''); } });
let slT = null;
document.addEventListener('change', e => { const d = e.target.dataset || {};
  if (d.cp) save({ [d.cp]: e.target.value });
  if (d.sl) save({ [d.sl]: +e.target.value });
  if (d.adock) save({ apps: P.apps.map(a => a.id === d.adock ? { ...a, dock: e.target.checked } : a) });
  if (d.astart) save({ apps: P.apps.map(a => a.id === d.astart ? { ...a, startup: e.target.checked } : a) });
  if (d.aname) save({ apps: P.apps.map(a => a.id === d.aname ? { ...a, name: e.target.value.trim() || a.name } : a) });
  if (d.pill) save({ pill: { [d.pill]: e.target.checked } });
  if (d.tab) { const on = e.target.checked, t = P.tabs.filter(x => x !== d.tab); if (on) t.splice(Math.max(0, t.length - 1), 0, d.tab); save({ tabs: t }); }
  if (d.tc) save({ tabColors: { [d.tc]: e.target.value } }); });

(async () => {
  mail = await island.mail.get(); island.mail.on(m => { mail = m; if (page === 'proton' && !document.activeElement?.matches?.('input')) draw(); });
  P = await island.prefs(); island.onPrefs(async p => { P = { ...P, ...p }; prot = await island.proton.state(); draw(); });
  snap = await island.snapshot(); island.onSnapshot(x => { snap = x; if (!document.activeElement || document.activeElement.id !== 'q') draw(); });
  const tick = () => { $('clock').textContent = new Date().toLocaleString('sv-SE', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).toUpperCase(); };
  tick(); setInterval(tick, 10000);
  setInterval(async () => { SYS = await island.sys(); if (page === 'island') draw(); }, 2000);
  go(new URLSearchParams(location.search).get('p') || 'home'); refresh();
})();

// ---- kortkommando-inspelning ----
const pretty = a => String(a).replace(/Control/g, 'Ctrl').replace(/\+/g, ' + ');
document.addEventListener('keydown', e => {
  if (!REC) return; e.preventDefault();
  if (e.key === 'Escape') { REC = ''; return draw(); }
  if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return;
  const mods = [e.ctrlKey && 'Control', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Super'].filter(Boolean);
  if (!mods.length) return;
  let k = e.code.replace(/^Key/, '').replace(/^Digit/, ''); if (k === 'Space') k = 'Space';
  if (!/^[A-Za-z0-9]+$/.test(k)) return;
  const name = REC; REC = ''; save({ keys: { [name]: [...mods, k].join('+') } });
});
// ---- prova ljudpaket ----
function sample(pack) { try { const a = new AudioContext(), w = { classic: 'sine', '8bit': 'square', soft: 'triangle', bells: 'sine' }[pack];
  [660, 880].forEach((f, i) => { const t = a.currentTime + i * 0.13, o = a.createOscillator(), g = a.createGain(); o.type = w; o.frequency.value = pack === 'soft' ? f * 0.75 : f; const v = (P.volume / 100) * (pack === '8bit' ? 0.06 : 0.18);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + (pack === 'bells' ? 0.9 : 0.22)); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1); }); } catch {} }
// ---- sök ----
// ---- sök i ALLA inställningar ----
let SIDX = null;
function buildIndex() {
  const keep = page, d = DRAFT, out = [];
  for (const [, items] of PAGES) for (const [k, l] of items) {
    out.push({ k, l, b: l, d: SUB[k] || '', sel: null, page: true });
    page = k; try { draw0(); } catch {} const el = $('p-' + k); if (!el) continue;
    el.querySelectorAll('.set, .fitem').forEach((r, i) => { const b = r.querySelector('b')?.textContent?.trim(); if (!b) return;
      out.push({ k, l, b, d: (r.querySelector('.d')?.textContent || '').trim(), sel: [r.classList.contains('fitem') ? '.fitem' : '.set', [...el.querySelectorAll(r.classList.contains('fitem') ? '.fitem' : '.set')].indexOf(r)] }); });
  }
  page = keep; DRAFT = d; draw0(); return out;
}
const norm = t => String(t).toLowerCase().normalize('NFC');
function searchHits(q) {
  const words = norm(q).split(/\s+/).filter(Boolean); if (!words.length) return [];
  return SIDX.map(x => { const hay = norm(`${x.b} ${x.d} ${x.l}`), title = norm(x.b); if (!words.every(w => hay.includes(w))) return null;
    return { ...x, score: (x.page ? 3 : 0) + words.filter(w => title.includes(w)).length * 2 + (title.startsWith(words[0]) ? 2 : 0) }; }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 12);
}
const sres = document.createElement('div'); sres.id = 'sres'; document.body.appendChild(sres);
const placeRes = () => { const r = $('srch').getBoundingClientRect(); sres.style.top = (r.bottom + 6) + 'px'; sres.style.left = Math.max(8, r.right - 420) + 'px'; };
let SH = [], SSEL = 0;
function drawRes() {
  sres.innerHTML = SH.length ? SH.map((x, i) => `<button class="sr ${i === SSEL ? 'on' : ''}" data-sr="${i}"><b>${esc(x.b)}</b><span>${esc(x.page ? 'Sida' : x.l)}</span>${x.d && !x.page ? `<small>${esc(x.d.slice(0, 90))}${x.d.length > 90 ? '…' : ''}</small>` : ''}</button>`).join('')
    : `<div class="sr none">Inget hittades för "${esc($('srch').value)}"</div>`;
  placeRes(); sres.classList.toggle('on', Boolean($('srch').value.trim()));
}
function openHit(x) {
  sres.classList.remove('on'); $('srch').value = ''; go(x.k);
  if (!x.sel) return; setTimeout(() => { const r = $('p-' + x.k).querySelectorAll(x.sel[0])[x.sel[1]]; if (!r) return; r.scrollIntoView({ block: 'center', behavior: 'smooth' }); r.classList.add('flash'); setTimeout(() => r.classList.remove('flash'), 1800); }, 60);
}
$('srch').addEventListener('focus', () => { SIDX = null; });
$('srch').addEventListener('input', () => { const q = $('srch').value.trim(); if (!q) { sres.classList.remove('on'); return; } if (!SIDX) SIDX = buildIndex(); SH = searchHits(q); SSEL = 0; drawRes(); });
$('srch').addEventListener('keydown', e => {
  if (!sres.classList.contains('on')) return;
  if (e.key === 'ArrowDown') { SSEL = Math.min(SH.length - 1, SSEL + 1); drawRes(); e.preventDefault(); }
  if (e.key === 'ArrowUp') { SSEL = Math.max(0, SSEL - 1); drawRes(); e.preventDefault(); }
  if (e.key === 'Enter' && SH[SSEL]) { openHit(SH[SSEL]); e.preventDefault(); }
  if (e.key === 'Escape') { $('srch').value = ''; sres.classList.remove('on'); }
});
sres.addEventListener('mousedown', e => { const b = e.target.closest('[data-sr]'); if (b) { e.preventDefault(); openHit(SH[+b.dataset.sr]); } });
$('srch').addEventListener('blur', () => setTimeout(() => sres.classList.remove('on'), 150));
document.addEventListener('keydown', e => { if ((e.ctrlKey && e.key.toLowerCase() === 'f') || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || ''))) { e.preventDefault(); $('srch').focus(); $('srch').select(); } });
(async () => {
  ST = await island.stats.get() || {}; island.stats.on(x => { ST = x || {}; if (page === 'stats') draw(); });
  AICON = await island.apps.icons(); island.onPrefs(async () => { AICON = await island.apps.icons(); if (page === 'apps') draw(); });
  EDITPOS = await island.editPosState(); island.onEditPos(v => { EDITPOS = v; if (page === 'island') draw(); });
  MUS = await island.music.get(); island.music.on(m => { const ch = (m?.title || '') !== (MUS?.title || ''); MUS = m; if (ch && page === 'island') draw(); });
  DISP = await island.displays(); KS = await island.keys.status(); island.keys.on(s => { KS = s; if (page === 'keys') draw(); });
  PHS = await island.phone.state(); island.phone.on(x => { const wasPair = PHS?.pairing; PHS = x; if (wasPair && !x.pairing) PHQ = null; if (page === 'phone' && !document.activeElement?.closest?.('#p-phone input')) draw(); if (page === 'laptop' && !document.activeElement?.closest?.('#p-laptop input')) { if (LPC && (x.laptops || []).length > LPN) LPC = null; draw(); } });
  document.addEventListener('change', async e => { const i = e.target.closest?.('[data-phname]'); if (i && i.value.trim()) { await island.phone.rename(i.dataset.phname, i.value.trim()); i.blur(); } });
  document.addEventListener('keydown', e => { const i = e.target.closest?.('[data-phname]'); if (i && e.key === 'Enter') i.blur(); });
  DISK = await island.disk.last(); LAYS = await island.layouts.list(); island.layouts.on(v => { LAYS = v; if (page === 'layouts' && !document.activeElement?.closest?.('#p-layouts input[type=text]')) draw(); });
  document.addEventListener('change', async e => { const i = e.target.closest?.('[data-layname]'); if (i && i.value.trim()) { await island.layouts.update(i.dataset.layname, { name: i.value.trim() }); i.blur(); } });
  ICSI = await island.ics.get(); island.ics.on(x => { ICSI = x; if (page === 'cal') draw(); });
  WXI = await island.weather.get(); island.weather.on(w => { WXI = w; if (page === 'cal') draw(); });
  draw();
})();

// ================= hemvy-redigerare (dra och släpp) =================
const WN = { servers: ['Servrar', '🖥'], fivem: ['FiveM', '🎮'], quote: ['Dagens fakta', '💡'], pet: ['Husdjur', '🐾'], stats: ['Statistik', '📊'], clock: ['Klocka', '🕒'], music: ['Musik', '♫'], claude: ['Claude', '✳'], focus: ['Fokus', '⏱'], mail: ['Proton Mail', '✉'], weather: ['Väder', '☀'], next: ['Nästa händelse', '📅'], system: ['Dator', '▤'], note: ['Anteckning', '✎'], apps: ['Appar', '▦'] };
const wName = t => t.startsWith('app:') ? ((P.apps || []).find(a => 'app:' + a.id === t)?.name || 'App') : WN[t]?.[0] || t;
const wIcon = t => t.startsWith('app:') ? (AICON[t.slice(4)] ? `<img src="${AICON[t.slice(4)]}" style="width:18px;height:18px">` : '◆') : WN[t]?.[1] || '•';
function widgetEditor() {
  const W = P.widgets || [], used = new Set(W.map(w => w.t));
  const pal = [...Object.keys(WN), ...(P.apps || []).map(a => 'app:' + a.id)].filter(t => !used.has(t));
  const units = W.reduce((a, w) => a + w.w, 0), cap = (P.widgetRows === 2 ? 2 : 1) * 6;
  return `<div class="gl">HEMVY · DRA OCH SLÄPP</div><div class="box" style="margin-bottom:18px">
    <div class="set"><div><b>Layout</b><div class="d">Redigeraren gäller layouten Widgets.</div></div>${seg('home', [['widgets', 'Widgets'], ['cards', 'Kort'], ['clock', 'Stor klocka'], ['dials', 'Mätare']])}</div>
    <div class="wed-wrap"><div class="wed-isl"><div class="wed-top"><span>${new Date().toLocaleDateString('sv-SE', { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase()}</span><span>${new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</span></div>
      <div class="wed-grid" id="wgrid" style="grid-template-rows:repeat(${P.widgetRows === 2 ? 2 : 1},1fr)">${W.map((w, i) => `<div class="wed-w" draggable="true" data-wi="${i}" style="grid-column:span ${w.w}">
        <span class="wi">${wIcon(w.t)}</span><b>${esc(wName(w.t))}</b><span class="wsz">${'SML'[w.w - 1]}</span><span class="wx" data-wx="${i}" title="Ta bort">✕</span><span class="wr" data-wr="${i}" title="Dra för att ändra bredd"></span></div>`).join('')}</div>
      <div class="wed-nav">${'<i></i>'.repeat(9)}</div></div>
      <div class="d" style="margin:10px 2px 0;${units > cap ? 'color:#ff8a8a' : ''}">${units > cap ? `För många widgets för ${cap / 6} rad${cap > 6 ? 'er' : ''}: de sista hamnar utanför. Ta bort någon, gör dem mindre eller välj 2 rader.` : `Använt ${units} av ${cap} platser. Dra för att flytta, dra i högerkanten för att ändra storlek.`}</div></div>
    <div class="set"><div><b>Rader</b><div class="d">Med 2 rader: öka gärna Höjd nedan till runt 300 px.</div></div>${seg('widgetRows', [[1, '1 rad'], [2, '2 rader']])}</div>
    <div class="set" style="display:block"><b>Lägg till</b><div class="d" style="margin:2px 0 8px">Dra in i ön ovanför, eller klicka.</div><div class="wed-pal" id="wpal">${pal.length ? pal.map(t => `<div class="wed-p" draggable="true" data-wp="${esc(t)}"><span class="wi">${wIcon(t)}</span>${esc(wName(t))}</div>`).join('') : '<span class="mut">Alla widgets är redan med.</span>'}</div></div>
  </div>`;
}
let dragFrom = null, dragNew = null;
function bindEditor() {
  const g = $('wgrid'); if (!g) return;
  const W = () => [...(P.widgets || [])];
  g.querySelectorAll('[data-wi]').forEach(el => {
    el.addEventListener('dragstart', e => { dragFrom = +el.dataset.wi; dragNew = null; el.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'w'); });
    el.addEventListener('dragend', () => { el.classList.remove('drag'); g.querySelectorAll('.over').forEach(x => x.classList.remove('over')); });
    el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('over'); });
    el.addEventListener('dragleave', () => el.classList.remove('over'));
    el.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); const to = +el.dataset.wi, a = W();
      if (dragNew) { a.splice(to, 0, { t: dragNew, w: dragNew === 'clock' ? 2 : 1 }); }
      else if (dragFrom !== null && dragFrom !== to) { const [m] = a.splice(dragFrom, 1); a.splice(to, 0, m); }
      dragFrom = dragNew = null; save({ widgets: a, home: 'widgets' }); });
  });
  g.addEventListener('dragover', e => e.preventDefault());
  g.addEventListener('drop', e => { e.preventDefault(); const a = W();
    if (dragNew) a.push({ t: dragNew, w: dragNew === 'clock' ? 2 : 1 }); else if (dragFrom !== null) { const [m] = a.splice(dragFrom, 1); a.push(m); }
    dragFrom = dragNew = null; save({ widgets: a, home: 'widgets' }); });
  document.querySelectorAll('[data-wp]').forEach(el => {
    el.addEventListener('dragstart', e => { dragNew = el.dataset.wp; dragFrom = null; e.dataTransfer.setData('text/plain', 'n'); });
    el.addEventListener('click', () => save({ widgets: [...W(), { t: el.dataset.wp, w: el.dataset.wp === 'clock' ? 2 : 1 }], home: 'widgets' }));
  });
  // ändra bredd genom att dra i högerkanten
  g.querySelectorAll('[data-wr]').forEach(h => h.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); const i = +h.dataset.wr, el = h.parentElement, unit = g.clientWidth / 6, x0 = e.clientX, w0 = W()[i].w; let w = w0;
    el.draggable = false; h.setPointerCapture(e.pointerId);
    const mv = ev => { w = Math.min(3, Math.max(1, Math.round(w0 + (ev.clientX - x0) / unit))); el.style.gridColumn = `span ${w}`; el.querySelector('.wsz').textContent = 'SML'[w - 1]; };
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); el.draggable = true; if (w !== w0) { const a = W(); a[i] = { ...a[i], w }; save({ widgets: a, home: 'widgets' }); } };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
  }));
  g.querySelectorAll('[data-wx]').forEach(x => x.addEventListener('click', e => { e.stopPropagation(); const a = W(); if (a.length > 1) { a.splice(+x.dataset.wx, 1); save({ widgets: a }); } }));
}
