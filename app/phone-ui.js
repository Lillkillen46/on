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
    if (e.type === 'ack') {
      const what = { reply: 'Svaret', text: 'Texten', file: 'Filen' }[e.what] || 'Det';
      say(e.ok ? `📱 ${what} kom fram ✓` : `📱 ${what} gick inte fram: ${e.error || 'okänt fel'}`, { id: 'phack-' + Date.now(), force: true, ms: 5000, mood: e.ok ? 'happy' : 'wait' });
    }
  });
})();
