// Telefonen i ön: notiser som pratbubbla (med Svara), batteri, och kvitton när något kommit fram.
// Följer Stör ej (inga notiser när det är på).
(function () {
  if (!window.island?.phone) return;
  let last = '';
  island.phone.onNotify(n => {
    const key = n.pkg + '|' + n.title + '|' + n.text; if (key === last) return; last = key; // samma notis två gånger i rad (vanligt på Android)
    const head = n.app ? n.app + (n.title ? ' · ' + n.title : '') : n.title;
    const body = n.text ? (n.text.length > 140 ? n.text.slice(0, 139) + '…' : n.text) : '';
    if (P.phoneInGame !== false && !P.quiet && (document.body.classList.contains('ghost') || document.body.classList.contains('autohide') || ISLAND_GAMES?.playing?.())) island.peek(n.rk ? 12000 : 8000); // i spel: visa ön en stund ovanpå
    say(`📱 ${head}${body ? ': ' + body : ''}`, { id: 'ph-' + n.at, force: true, ms: n.rk ? 12000 : 8000, mood: 'happy', buttons: n.rk ? [['Svara', () => openReply(n)]] : undefined });
  });

  // ---- svara: en liten ruta i ön, svaret skickas via telefonen ----
  function openReply(n) {
    document.getElementById('phreply')?.remove();
    pinned = 'phone'; setSmall(false);
    const box = document.createElement('div'); box.className = 'pop on'; box.id = 'phreply';
    box.style.cssText = 'left:50%;transform:translateX(-50%);top:34px;width:min(460px,94%);padding:10px 12px;z-index:50';
    box.innerHTML = `<div style="font-size:12px;margin-bottom:6px" class="ell"><b>Svara ${esc(n.title || '')}</b> <span class="muted">· ${esc(n.app)}</span></div>
      <div class="muted ell" style="font-size:11.5px;margin-bottom:8px">${esc(n.text || '')}</div>
      <div style="display:flex;gap:6px"><input id="phrt" maxlength="2000" placeholder="Skriv ett svar…" style="flex:1;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:inherit;border-radius:8px;padding:7px 9px;font:inherit;font-size:13px"><button class="btn ghost sm" data-phr="x">Avbryt</button><button class="btn sm" data-phr="send">Skicka</button></div>`;
    document.getElementById('big').appendChild(box);
    const inp = box.querySelector('#phrt'); setTimeout(() => inp.focus(), 60);
    const close = () => { box.remove(); if (pinned === 'phone') pinned = ''; };
    const go = async () => { const t = inp.value.trim(); if (!t) return; close(); const ok = await island.phone.reply(n.pid, n.rk, t); say(ok ? '📱 Svaret skickas via telefonen…' : '📱 Kunde inte skicka: telefonen är inte kopplad', { id: 'phsend', force: true, ms: 4000 }); };
    box.addEventListener('click', e => { const b = e.target.closest('[data-phr]'); if (!b) return; if (b.dataset.phr === 'send') go(); else close(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } if (e.key === 'Escape') close(); });
  }

  // ---- egen flik: Telefon ----
  let PH = null;
  island.phone.state().then(s => { PH = s; if (tab === 'phone') drawPhone(); });
  island.phone.on(s => { PH = s; if (tab === 'phone') drawPhone(); });
  const agoTxt = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'nyss' : s < 3600 ? Math.round(s / 60) + ' min' : s < 86400 ? Math.round(s / 3600) + ' h' : Math.round(s / 86400) + ' d'; };
  let PHV = 'msg', PHT = '';
  const DAYS = ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag'];
  const hm = t => new Date(t).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
  const letter = a => esc((a || '?').trim()[0]?.toUpperCase() || '?');
  const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  function mockPhone(p, b, hist, threads) {
    const now = new Date();
    return `<div class="phmock"><div class="pmscreen">
      <div class="pmstat"><span>${hm(now)}</span><i class="pmcam"></i><span>${b ? (b.plugged ? '⚡' : '') + b.level + '%' : ''}</span></div>
      <div class="pmclock">${hm(now)}</div><div class="pmdate">${DAYS[now.getDay()]} ${now.getDate()} ${now.toLocaleDateString('sv-SE', { month: 'long' })}</div>
      <div class="pmnotes">${hist.slice(0, 6).map(n => { const t = threads.find(x => x.pkg === n.pkg && x.title === n.title); return `<div class="pmn" ${t ? `data-phth="${esc(t.key)}"` : ''}><div class="pmh"><span class="pmi" style="background:hsl(${hue(n.app)} 55% 45%)">${letter(n.app)}</span><span class="ell">${esc(n.app)}</span><span class="pmago">${agoTxt(n.at)}</span></div>${n.title ? `<b class="ell">${esc(n.title)}</b>` : ''}<div class="pmt">${esc(n.text)}</div></div>`; }).join('') || '<div class="pmempty">Inga notiser</div>'}</div>
      <div class="pmbar"></div></div></div>`;
  }
  function viewMsgs(threads) {
    if (!threads.length) return '<div class="muted" style="padding:10px">Inga meddelanden än. Meddelanden från appar som går att svara på (SMS, Messenger, WhatsApp m.fl.) samlas här.</div>';
    const t = threads.find(x => x.key === PHT) || null;
    const list = `<div class="thl">${threads.map(x => `<div class="thi ${x.key === PHT ? 'on' : ''}" data-phth="${esc(x.key)}"><span class="pmi" style="background:hsl(${hue(x.title)} 50% 42%)">${letter(x.title)}</span><div style="min-width:0;flex:1"><div class="ell"><b>${esc(x.title || x.app)}</b></div><div class="ell muted" style="font-size:11px">${x.msgs.length ? (x.msgs[x.msgs.length - 1].in ? '' : 'Du: ') + esc(x.msgs[x.msgs.length - 1].text) : ''}</div></div>${x.unread ? `<span class="thu">${x.unread}</span>` : `<span class="muted" style="font-size:10px">${agoTxt(x.last)}</span>`}</div>`).join('')}</div>`;
    const conv = t ? `<div class="thv"><div class="thh"><b class="ell">${esc(t.title)}</b><span class="muted" style="font-size:11px">${esc(t.app)}</span><span style="flex:1"></span><span class="x" data-phdrop="${esc(t.key)}" title="Ta bort tråden">✕</span></div>
      <div class="thm">${t.msgs.map(m => `<div class="bub ${m.in ? 'in' : 'out'}"><div>${esc(m.text)}</div><span>${hm(m.at)}</span></div>`).join('')}</div>
      ${t.canReply ? `<div class="thr"><input id="phrep" maxlength="2000" placeholder="Svara ${esc(t.title)}…"><button class="btn sm" data-phsend="${esc(t.key)}">Skicka</button></div>` : '<div class="muted" style="font-size:11px;padding:6px 2px">Går inte att svara: notisen finns inte kvar på telefonen.</div>'}</div>`
      : '<div class="thv thempty muted">Välj en konversation</div>';
    return `<div class="thwrap">${list}${conv}</div>`;
  }
  function viewAll(hist) {
    return `${hist.length ? '<div class="phclrbar"><button class="lbtn" data-phclr>🗑 Rensa alla</button><button class="lbtn" data-phclrall title="Tar också bort notiserna på telefonen">🗑 Rensa även på telefonen</button></div>' : ''}<div class="phlist">${hist.length ? hist.map((n, i) => `<div class="phi"><div class="ell"><b>${esc(n.app)}</b>${n.title ? ' · ' + esc(n.title) : ''} <span class="muted mono" style="font-size:10.5px">${agoTxt(n.at)}</span></div>${n.text ? `<div class="muted phtxt">${esc(n.text)}</div>` : ''}${n.rk && n.pid && Date.now() - n.at < 3600e3 ? `<button class="lbtn" data-phrep="${i}">Svara</button>` : ''}</div>`).join('') : '<div class="muted" style="padding:6px 2px">Inga notiser än.</div>'}</div>`;
  }
  function viewSend() {
    return `<div class="phsendv"><div class="phsend"><input id="phtx" maxlength="20000" placeholder="Skicka text till telefonen…"><button class="btn sm" data-phtx title="Hamnar i telefonens urklipp">Skicka</button></div>
      <button class="btn ghost sm" data-phfile style="margin-top:8px;width:100%">📎 Skicka fil till telefonen…</button>
      <div class="muted" style="font-size:11.5px;margin-top:10px">Från telefonen: Dela → <b>Datorn (Claude Island)</b>. Text hamnar i urklipp, filer i Hämtade filer\Claude Island.</div></div>`;
  }
  function drawPhone() {
    const el = document.getElementById('t-phone'); if (!el) return;
    if (document.activeElement?.closest?.('#t-phone input')) return; // skriver du något ritas inget om
    const p = PH?.phones?.[0];
    if (!PH?.on || !p) {
      el.innerHTML = `<div class="phempty"><div style="font-size:30px">📱</div><b>${PH?.on ? 'Ingen telefon kopplad än' : 'Telefonen är inte påslagen'}</b><div class="muted">Få telefonens notiser här, svara på meddelanden, se batteriet och skicka text och filer till telefonen. Bara Android.</div><button class="btn sm" data-phset>Koppla telefon</button></div>`;
      return;
    }
    const keepM = el.querySelector('.thm'), atBottom = keepM ? keepM.scrollHeight - keepM.scrollTop - keepM.clientHeight < 30 : true, keepL = el.querySelector('.phlist, .thl')?.scrollTop || 0;
    const b = p.bat && Date.now() - p.bat.at < 3 * 3600e3 ? p.bat : null;
    const hist = (PH.history || []).slice(0, 25), threads = PH.threads || [], unread = threads.reduce((a, t) => a + (t.unread || 0), 0);
    el.innerHTML = `<div class="phv2">${mockPhone(p, b, hist, threads)}<div class="phmain">
      <div class="phtop"><span class="phdot ${p.online ? 'on' : ''}"></span><b class="ell" style="max-width:180px">${esc(p.name)}</b>${b ? `<span class="mono phb">${b.plugged ? '⚡' : ''}${b.level}%</span>` : ''}<button class="lbtn" data-phring title="Får telefonen att låta högt i 30 sekunder, även på ljudlöst">📳 Hitta</button><span style="flex:1"></span>
        <div class="phtabs">${[['msg', 'Meddelanden' + (unread ? ` <i>${unread}</i>` : '')], ['all', 'Notiser'], ['send', 'Skicka']].map(([k, l]) => `<button class="${PHV === k ? 'on' : ''}" data-phv="${k}">${l}</button>`).join('')}</div></div>
      <div class="phbody">${PHV === 'msg' ? viewMsgs(threads) : PHV === 'all' ? viewAll(hist) : viewSend()}</div></div></div>`;
    const m = el.querySelector('.thm'); if (m && atBottom) { m.scrollTop = m.scrollHeight; requestAnimationFrame(() => { m.scrollTop = m.scrollHeight; }); }
    const l = el.querySelector('.phlist, .thl'); if (l) { l.scrollTop = keepL; requestAnimationFrame(() => { l.scrollTop = keepL; }); }
  }
  const _drawPh = draw; draw = function () { _drawPh.apply(this, arguments); if (tab === 'phone') drawPhone(); };
  document.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('[data-phset]')) return island.openSettings?.('phone');
    const v = t.closest('[data-phv]'); if (v) { PHV = v.dataset.phv; return drawPhone(); }
    const th = t.closest('[data-phth]'); if (th) { PHV = 'msg'; PHT = th.dataset.phth; island.phone.read(PHT); drawPhone(); setTimeout(() => document.getElementById('phrep')?.focus(), 50); return; }
    const dr = t.closest('[data-phdrop]'); if (dr) { PHT = ''; return island.phone.drop(dr.dataset.phdrop); }
    const sd = t.closest('[data-phsend]'); if (sd) { const i = document.getElementById('phrep'), v2 = i?.value.trim(); const tt = (PH.threads || []).find(x => x.key === sd.dataset.phsend); if (!v2 || !tt) return; i.value = ''; i.blur(); await island.phone.reply(tt.pid, tt.rk, v2); return; }
    const r = t.closest('[data-phrep]'); if (r) { const n = (PH.history || [])[+r.dataset.phrep]; if (n) openReply(n); return; }
    if (t.closest('[data-phclrall]')) { await island.phone.clearPhone(); return island.phone.clear(); }
    if (t.closest('[data-phclr]')) return island.phone.clear();
    if (t.closest('[data-phring]')) { const n = await island.phone.ring(); say(n ? '📳 Telefonen ringer… (svara i appen eller tryck Stoppa i notisen)' : '📱 Ingen telefon kopplad', { id: 'phring', force: true, ms: 6000, buttons: n ? [['Sluta ringa', () => island.phone.ring(true)]] : undefined }); return; }
    if (t.closest('[data-phfile]')) { pinned = 'phone'; const x = await island.phone.file(); if (pinned === 'phone') pinned = ''; if (x?.ok) say(`📱 Skickar ${x.name} till telefonen…`, { id: 'phfs', force: true, ms: 4000 }); else if (x?.error) say('📱 ' + x.error, { id: 'phfs', force: true, ms: 5000 }); return; }
    if (t.closest('[data-phtx]')) { const i = document.getElementById('phtx'), v3 = i.value.trim(); if (!v3) return; await island.phone.text(v3); i.value = ''; i.blur(); say('📱 Texten skickas till telefonen…', { id: 'phts', force: true, ms: 3000 }); drawPhone(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'phtx') document.querySelector('[data-phtx]')?.click();
    if (e.key === 'Enter' && e.target.id === 'phrep') document.querySelector('[data-phsend]')?.click();
  });

  // ---- batteri och kvitton ----
  let full = false, low = false;
  const setBat = b => { window.PHONEBAT = b; try { clock(); } catch {} };
  island.phone.state().then(s => { const b = s?.phones?.find(p => p.bat)?.bat; if (b && Date.now() - b.at < 3600e3) setBat(b); });
  island.phone.onEvent(e => {
    if (e.type === 'bat') {
      setBat(e.bat);
      if (e.bat.plugged && e.bat.level >= 100 && !full) { full = true; say('📱 Telefonen är fulladdad', { id: 'phfull', force: true, ms: 7000, mood: 'happy' }); }
      if (!e.bat.plugged) full = false;
      if (!e.bat.plugged && e.bat.level <= 15 && !low) { low = true; say(`📱 Telefonen har bara ${e.bat.level}% kvar`, { id: 'phlow', force: true, ms: 9000, mood: 'wait' }); }
      if (e.bat.plugged || e.bat.level > 20) low = false;
    }
    const lap = e.from === 'laptop', ic = lap ? '💻' : '📱', who = lap ? 'laptopen' : 'telefonen';
    if (e.type === 'text') say(`${ic} Text från ${who}, kopierad: ${e.text.length > 120 ? e.text.slice(0, 119) + '…' : e.text}`, { id: 'phtxt-' + Date.now(), force: true, ms: 8000, mood: 'happy' });
    if (e.type === 'file') say(`${ic} Fil från ${who}: ${e.name}`, { id: 'phfile-' + Date.now(), force: true, ms: 12000, mood: 'happy', buttons: [['Öppna', () => island.phone.open(e.file)], ['Visa i mappen', () => island.phone.open(e.file, true)]] });
    if (e.type === 'ack') {
      if (e.what === 'ring') { if (!e.ok) say('📳 Telefonen kunde inte ringa: ' + (e.error || 'okänt fel'), { id: 'phring', force: true, ms: 6000 }); return; }
      if (e.what === 'clear') { say(e.ok ? '🗑 Notiserna är borttagna på telefonen ✓' : '🗑 Kunde inte rensa på telefonen: ' + (e.error || ''), { id: 'phclr', force: true, ms: 4000 }); return; }
      const what = { reply: 'Svaret', text: 'Texten', file: 'Filen' }[e.what] || 'Det';
      say(e.ok ? `${ic} ${what} kom fram${lap ? ' till laptopen' : ''} ✓` : `${ic} ${what} gick inte fram: ${e.error || 'okänt fel'}`, { id: 'phack-' + Date.now(), force: true, ms: 5000, mood: e.ok ? 'happy' : 'wait' });
    }
  });
})();
