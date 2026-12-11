// ================= Snabbsök (Ctrl+Alt+K) =================
// Sök bland appar, filer, flikar, inställningar, anteckningar och snabbkommandon. Räknar också ut tal ("12*7+3").
(function () {
  if (!window.island?.qs) return;
  const SETTINGS = [['island', 'Ön (storlek och plats)'], ['look', 'Utseende och färger'], ['apps', 'Appar'], ['glimt', 'Glimt och påminnelser'], ['tabs', 'Flikar och ordning'], ['general', 'Allmänt'], ['keys', 'Kortkommandon'], ['claude', 'Claude Code'], ['proton', 'Mail, lösenord och VPN'], ['cal', 'Kalender och väder'], ['phone', 'Telefon'], ['disk', 'Diskstädning'], ['layouts', 'Fönsterlayouter'], ['music', 'Musik'], ['net', 'Nätverk och VPN'], ['fivem', 'FiveM-server'], ['about', 'Om appen och uppdateringar']];
  let LAYS = []; island.layouts?.list().then(v => { LAYS = v || []; }); island.layouts?.on(v => { LAYS = v || []; });
  island.layouts?.onDone(r => say(r?.error ? '🪟 ' + r.error : `🪟 ${r.name}: ${r.placed} fönster på plats${r.missing ? ' (saknas: ' + r.missing + ')' : ''}`, { id: 'lay', force: true, ms: 4000 }));
  const ICON = { dev: '🛠', lay: '🪟', app: '🚀', file: '📄', dir: '📁', tab: '🧭', set: '⚙', note: '📝', calc: '🧮', web: '🌐', cmd: '⚡' };
  const CMDS = [
    ['Lås datorn', 'lås windows l', () => island.lockPc()],
    ['Stör ej på/av', 'stör ej tyst quiet', () => island.setPrefs({ quiet: !P.quiet })],
    ['Ljud på/av', 'ljud mute tyst', () => island.setPrefs({ sound: P.sound === false })],
    ['Hitta telefonen', 'hitta telefon ring', () => island.phone?.ring()],
    ['Skärmdump till Claude', 'skärmdump screenshot', () => { pinned = ''; setSmall(true); island.snap.start(); }],
    ['Skicka urklipp till laptopen', 'laptop skicka urklipp text länk', async () => { const r = await island.laptop.clip(); say(r.ok ? (r.n ? `💻 Skickar till laptopen: ${r.text}` : '💻 Ingen laptop kopplad. Inställningar → Laptop.') : '💻 ' + r.error, { id: 'lpq', force: true, ms: 5000 }); }],
    ['Skicka fil till laptopen…', 'laptop skicka fil', async () => { pinned = 'qs'; const r = await island.laptop.file(); if (pinned === 'qs') pinned = ''; if (r?.ok) say(r.n ? `💻 Skickar ${r.name} till laptopen…` : '💻 Ingen laptop kopplad. Inställningar → Laptop.', { id: 'lpq', force: true, ms: 5000 }); else if (r?.error) say('💻 ' + r.error, { id: 'lpq', force: true, ms: 6000, mood: 'wait' }); }],
    ['Färgväljare', 'färg pipett color picker hex rgb', () => island.ocr.color()],
    ['Text från bild', 'text ocr läs bild kopiera', () => island.ocr.start()],
    ['Vilken låt är det här?', 'låt musik shazam känn igen', () => window.ISLAND_TOOLS?.recog()],
    ['Översätt urklipp', 'översätt translate', () => island.ocr.translate()],
    ['Ny anteckning', 'anteckning note ny', () => { show('notes'); setTimeout(() => document.querySelector('[data-nnew]')?.click(), 100); }],
  ];
  let box = null, items = [], sel = 0, seq = 0;
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const hit = (text, q) => { const n = norm(text); return n.startsWith(q) ? 3 : n.split(/\s+/).some(w => w.startsWith(q)) ? 2 : n.includes(q) ? 1 : 0; };

  // liten miniräknare utan eval: + - * / % ^ och parenteser
  function calc(s) {
    if (!/^[\d\s+\-*/%^().,]+$/.test(s) || !/\d/.test(s) || !/[+\-*/%^]/.test(s)) return null;
    const t = s.replace(/,/g, '.').match(/\d*\.?\d+|[+\-*/%^()]/g); let i = 0;
    const peek = () => t[i], eat = () => t[i++];
    const prim = () => { const x = eat(); if (x === '(') { const v = expr(); eat(); return v; } if (x === '-') return -prim(); if (x === '+') return prim(); const n = parseFloat(x); if (isNaN(n)) throw 0; return n; };
    const pow = () => { const b = prim(); if (peek() === '^') { eat(); return Math.pow(b, pow()); } return b; };
    const term = () => { let v = pow(); while (['*', '/', '%'].includes(peek())) { const o = eat(), r = pow(); v = o === '*' ? v * r : o === '/' ? v / r : v % r; } return v; };
    const expr = () => { let v = term(); while (['+', '-'].includes(peek())) { const o = eat(), r = term(); v = o === '+' ? v + r : v - r; } return v; };
    try { const v = expr(); if (i !== t.length || !isFinite(v)) return null; return Math.round(v * 1e10) / 1e10; } catch { return null; }
  }

  async function search(qRaw) {
    const my = ++seq, q = norm(qRaw.trim()), out = [];
    if (!q) { items = CMDS.slice(0, 4).map(c => ({ k: 'cmd', t: c[0], s: 'Snabbkommando', run: c[2] })); return render(); }
    const dv = window.ISLAND_DEV && await ISLAND_DEV.run(qRaw, () => island.qs.clip()).catch(() => null); if (my !== seq) return;
    if (dv) { items = dv.map(x => ({ ...x, run: x.fill ? null : () => { if (!x.value) return; island.qs.copyBig(x.value); say('📋 Kopierat', { id: 'devc', force: true, ms: 2500 }); } })); sel = Math.min(sel, items.length - 1); return render(); }
    const c = calc(qRaw.trim()); if (c !== null) out.push({ k: 'calc', t: String(c).replace('.', ','), s: 'Enter kopierar svaret', run: () => island.qs.copy(String(c).replace('.', ',')), r: 100 });
    for (const [name, words, fn] of CMDS) { const h = Math.max(hit(name, q), hit(words, q)); if (h) out.push({ k: 'cmd', t: name, s: 'Snabbkommando', run: fn, r: 50 + h }); }
    for (const [k, l] of TABS) { if (k === 'set') continue; const h = hit(l, q); if (h) out.push({ k: 'tab', t: l, s: 'Flik i ön', run: () => { show(k); pinned = ''; }, r: 40 + h }); }
    for (const l of LAYS) { const h = hit('layout ' + l.name, q); if (h) out.push({ k: 'lay', t: `Layout: ${l.name}`, s: `${l.count} fönster`, run: async () => { const r = await island.layouts.apply(l.id); say(r.error ? '🪟 ' + r.error : `🪟 ${l.name}: ${r.placed} fönster på plats${r.missing ? ' (saknas: ' + r.missing + ')' : ''}`, { id: 'lay', force: true, ms: 4000 }); }, r: 55 + h }); }
    if (hit('spara layout fönster', q)) out.push({ k: 'lay', t: 'Spara fönsterlayout…', s: 'Öppnar inställningarna', run: () => island.openSettings?.('layouts'), r: 45 });
    for (const [k, l] of SETTINGS) { const h = hit(l, q); if (h) out.push({ k: 'set', t: l, s: 'Inställningar', run: () => island.openSettings?.(k), r: 30 + h }); }
    for (const n of (D.notes || [])) { const text = n.text || ''; if (norm(text).includes(q)) out.push({ k: 'note', t: text.split('\n')[0].slice(0, 60) || 'Anteckning', s: 'Anteckning', run: () => { noteId = n.id; show('notes'); }, r: 35 }); }
    out.sort((a, b) => b.r - a.r);
    items = out.slice(0, 8); render();
    const r = await island.qs.query(qRaw); if (my !== seq) return; // en nyare sökning har redan startat
    items = [...out.slice(0, 8), ...r.slice(0, 12).map(x => ({ k: x.kind, t: x.title, s: x.sub, path: x.path, run: () => island.qs.open(x.path), alt: () => island.qs.open(x.path, true) })),
      { k: 'web', t: `Sök på webben: ${qRaw.trim()}`, s: 'DuckDuckGo', run: () => island.qs.web(qRaw.trim()) }];
    sel = Math.min(sel, items.length - 1); render();
  }
  function render() {
    if (!box) return;
    box.querySelector('.qsl').innerHTML = items.map((x, i) => `<div class="qsi ${i === sel ? 'on' : ''}" data-qi="${i}"><span class="qsic">${ICON[x.k] || '•'}</span><div style="min-width:0;flex:1"><div class="ell">${esc(x.t)}</div><div class="ell qss">${esc(x.s || '')}</div></div>${x.alt ? '<span class="qsk" title="Ctrl+Enter visar i mappen">⌃↵</span>' : ''}</div>`).join('') || '<div class="qsi muted">Inget hittades</div>';
    box.querySelector('.qsi.on')?.scrollIntoView({ block: 'nearest' });
  }
  function close() { box?.remove(); box = null; document.body.classList.remove('qsopen'); if (pinned === 'qs') pinned = ''; try { updateTall(); } catch {} }
  function run(i, alt) { const x = items[i]; if (!x) return; if (x.fill) { const inp = box?.querySelector('input'); if (inp) { inp.value = x.fill; inp.focus(); sel = 0; search(inp.value); } return; } close(); (alt && x.alt ? x.alt : x.run)(); }
  function open() {
    if (box) { box.querySelector('input').focus(); return; }
    pinned = 'qs'; setSmall(false); document.body.classList.add('qsopen'); try { updateTall(); } catch {}
    box = document.createElement('div'); box.id = 'qs'; box.className = 'pop on';
    box.innerHTML = `<input placeholder="Sök appar, filer, inställningar… räkna (12*7) eller skriv dev för verktyg" spellcheck="false"><div class="qsl"></div><div class="qsh">↑↓ välj · Enter öppna · Ctrl+Enter visa i mappen · Esc stäng</div>`;
    document.getElementById('big').appendChild(box);
    const inp = box.querySelector('input'); sel = 0; search('');
    setTimeout(() => inp.focus(), 30);
    inp.addEventListener('input', () => { sel = 0; search(inp.value); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); render(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(sel, e.ctrlKey); }
    });
    inp.addEventListener('blur', () => setTimeout(() => { if (box && document.hasFocus() && !box.contains(document.activeElement)) close(); }, 200));
    window.addEventListener('blur', function wb() { setTimeout(() => { if (box && !document.hasFocus()) close(); }, 300); window.removeEventListener('blur', wb); });
    box.addEventListener('mousedown', e => { const r = e.target.closest('[data-qi]'); if (r) { e.preventDefault(); run(+r.dataset.qi, e.ctrlKey); } });
  }
  island.qs.onOpen(open);
  window.ISLAND_QS = { open };
})();
