// Telefonen i ön: notiser som pratbubbla (med Svara), batteri, och kvitton när något kommit fram.
// Följer Stör ej (inga notiser när det är på).
(function () {
  if (!window.island?.phone) return;
  let last = '';
  island.phone.onNotify(n => {
    const key = n.pkg + '|' + n.title + '|' + n.text; if (key === last) return; last = key; // samma notis två gånger i rad (vanligt på Android)
    const head = n.app ? n.app + (n.title ? ' · ' + n.title : '') : n.title;
    const body = n.text ? (n.text.length > 140 ? n.text.slice(0, 139) + '…' : n.text) : '';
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
  function drawPhone() {
    const el = document.getElementById('t-phone'); if (!el) return;
    if (document.activeElement?.closest?.('#t-phone input')) return; // skriver du något ritas inget om
    const p = PH?.phones?.[0];
    if (!PH?.on || !p) {
      el.innerHTML = `<div class="phempty"><div style="font-size:30px">📱</div><b>${PH?.on ? 'Ingen telefon kopplad än' : 'Telefonen är inte påslagen'}</b><div class="muted">Få telefonens notiser här, svara på meddelanden, se batteriet och skicka text och filer till telefonen. Bara Android.</div><button class="btn sm" data-phset>Koppla telefon</button></div>`;
      return;
    }
    const keep = el.querySelector('.phlist')?.scrollTop || 0;
    const b = p.bat && Date.now() - p.bat.at < 3 * 3600e3 ? p.bat : null;
    const hist = (PH.history || []).slice(0, 25);
    el.innerHTML = `<div class="phv">
      <div class="phl">
        <div class="phn"><span class="phdot ${p.online ? 'on' : ''}"></span><b class="ell">${esc(p.name)}</b><span class="muted" style="font-size:11px">${p.online ? 'ansluten' : 'senast ' + agoTxt(p.last)}</span></div>
        ${b ? `<div class="phbat"><span class="mono">${b.level}%</span>${b.plugged ? '<span class="phchg">⚡ laddar</span>' : ''}</div><div class="phbar"><i style="width:${b.level}%;background:${b.level <= 15 && !b.plugged ? '#ff5a5a' : b.plugged ? '#5ee08a' : 'var(--accent,#d4733a)'}"></i></div>` : '<div class="muted" style="font-size:12px;margin:6px 0 10px">Inget batteri än</div>'}
        <div class="phsend"><input id="phtx" maxlength="20000" placeholder="Skicka text till telefonen…"><button class="btn sm" data-phtx title="Hamnar i telefonens urklipp">Skicka</button></div>
        <button class="btn ghost sm" data-phfile style="margin-top:6px;width:100%">📎 Skicka fil…</button>
      </div>
      <div class="phr"><div class="phh"><span>NOTISER · ${hist.length}</span>${hist.length ? '<span class="x" data-phclr title="Rensa">Rensa</span>' : ''}</div>
        <div class="phlist">${hist.length ? hist.map((n, i) => `<div class="phi"><div class="ell"><b>${esc(n.app)}</b>${n.title ? ' · ' + esc(n.title) : ''} <span class="muted mono" style="font-size:10.5px">${agoTxt(n.at)}</span></div>${n.text ? `<div class="muted phtxt">${esc(n.text)}</div>` : ''}${n.rk && n.pid && Date.now() - n.at < 3600e3 ? `<button class="lbtn" data-phrep="${i}">Svara</button>` : ''}</div>`).join('') : '<div class="muted" style="padding:6px 2px">Inga notiser än.</div>'}</div></div>
    </div>`;
    const l = el.querySelector('.phlist'); if (l) { l.scrollTop = keep; requestAnimationFrame(() => { l.scrollTop = keep; }); }
  }
  const _drawPh = draw; draw = function () { _drawPh.apply(this, arguments); if (tab === 'phone') drawPhone(); };
  document.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('[data-phset]')) return island.openSettings?.('phone');
    const r = t.closest('[data-phrep]'); if (r) { const n = (PH.history || [])[+r.dataset.phrep]; if (n) openReply(n); return; }
    if (t.closest('[data-phclr]')) return island.phone.clear();
    if (t.closest('[data-phfile]')) { pinned = 'phone'; const x = await island.phone.file(); if (pinned === 'phone') pinned = ''; if (x?.ok) say(`📱 Skickar ${x.name} till telefonen…`, { id: 'phfs', force: true, ms: 4000 }); else if (x?.error) say('📱 ' + x.error, { id: 'phfs', force: true, ms: 5000 }); return; }
    if (t.closest('[data-phtx]')) { const i = document.getElementById('phtx'), v = i.value.trim(); if (!v) return; await island.phone.text(v); i.value = ''; i.blur(); say('📱 Texten skickas till telefonen…', { id: 'phts', force: true, ms: 3000 }); drawPhone(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'phtx') document.querySelector('[data-phtx]')?.click(); });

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
    if (e.type === 'text') say(`📱 Text från telefonen, kopierad: ${e.text.length > 120 ? e.text.slice(0, 119) + '…' : e.text}`, { id: 'phtxt-' + Date.now(), force: true, ms: 8000, mood: 'happy' });
    if (e.type === 'file') say(`📱 Fil från telefonen: ${e.name}`, { id: 'phfile-' + Date.now(), force: true, ms: 12000, mood: 'happy', buttons: [['Öppna', () => island.phone.open(e.file)], ['Visa i mappen', () => island.phone.open(e.file, true)]] });
    if (e.type === 'ack') {
      const what = { reply: 'Svaret', text: 'Texten', file: 'Filen' }[e.what] || 'Det';
      say(e.ok ? `📱 ${what} kom fram ✓` : `📱 ${what} gick inte fram: ${e.error || 'okänt fel'}`, { id: 'phack-' + Date.now(), force: true, ms: 5000, mood: e.ok ? 'happy' : 'wait' });
    }
  });
})();
