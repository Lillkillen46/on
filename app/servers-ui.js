// Servrar-fliken: Pterodactyl-servrar med status, spelare, CPU/RAM och start/stopp/omstart.
(function () {
  if (!window.island?.servers) return;
  window.SRV = { set: false, servers: [] };
  const confirmAt = new Map(); // dubbelklick för att stoppa/starta om
  const take = s => { const n = window.SRV?.servers?.length; window.SRV = s || { set: false, servers: [] }; if (tab === 'servers') { drawServers(); if (n !== SRV.servers.length) try { updateTall(); } catch {} } };
  island.servers.state().then(take); island.servers.on(take);
  island.servers.onAlert(a => say(a.state === 'offline' ? `🖥 ${a.name} har gått ner` : `🖥 ${a.name} är igång igen`, { id: 'srv-' + a.name, force: true, ms: 9000, mood: a.state === 'offline' ? 'wait' : 'happy' }));

  const GB = b => (b / 1073741824).toFixed(b >= 10737418240 ? 0 : 1);
  const upt = s => { s = Math.floor(s / 1000); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`; };
  const ST = { running: 'Igång', offline: 'Avstängd', starting: 'Startar…', stopping: 'Stänger…', suspended: 'Spärrad', error: 'Svarar inte', unknown: 'Okänt' };
  const bar = (l, v, max, txt) => { const pc = max ? Math.min(100, v / max * 100) : Math.min(100, v); return `<div class="svr"><span class="muted">${l}</span><div class="svbar" style="--c:${pc > 85 ? '#ff5d73' : '#4dabf7'}"><i style="width:${pc}%"></i></div><span class="mono" style="text-align:right">${txt}</span></div>`; };

  window.drawServers = function () {
    const el = $('t-servers'); if (!el) return;
    const S = window.SRV;
    if (!P.pteroUrl) { el.innerHTML = '<div class="chint"><b>Koppla din serverpanel</b><div class="muted">Lägg in adressen till din Pterodactyl-panel och en Client API-nyckel under Inställningar → Servrar. Då syns alla servrar här med spelare, CPU och RAM, och du kan starta om dem.</div><button class="lbtn" data-q="set" data-sp="servers" style="margin-top:8px">Öppna inställningar</button></div>'; return; }
    if (!S.set && !S.servers?.length) { el.innerHTML = '<div class="chint"><b>Hämtar servrarna…</b></div>'; island.servers.poll(); return; }
    const head = `<div class="svhd"><b style="flex:1">Servrar</b>${S.error ? `<span class="muted" style="color:#ff8a8a;font-size:11.5px">${esc(S.error)}</span>` : `<span class="muted" style="font-size:11px">uppdaterad ${new Date(S.at).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</span>`}<button class="lbtn" data-sv="poll">↻</button><button class="lbtn" data-sv="panel">Panelen</button></div>`;
    if (!S.servers.length) { el.innerHTML = head + '<div class="muted">Inga servrar på det här kontot.</div>'; return; }
    el.innerHTML = head + `<div class="svl" style="grid-template-columns:repeat(${Math.min(3, S.servers.length)},minmax(0,1fr))">${S.servers.map(s => {
      const on = s.state === 'running', pl = s.players, c = confirmAt.get(s.id), want = c && Date.now() - c.at < 4000 ? c.sig : '';
      return `<div class="svc"><div class="svh"><span class="svdot ${s.state}"></span><b title="${esc(s.name)}">${esc(s.name)}</b><span class="muted" style="font-weight:500;font-size:11px">${ST[s.state] || esc(s.state)}</span></div>
        <div class="svm muted ell">${pl ? `<b style="color:inherit">${pl.online}</b> / ${pl.max} spelare${pl.ms != null ? ` · ${pl.ms} ms` : ''}${pl.version ? ' · ' + esc(pl.version) : ''}` : on ? 'Spelare: –' : s.addr ? esc(s.addr) : ''}</div>
        ${on ? bar('CPU', s.cpu, s.cpuMax || 100, s.cpu + '%') + bar('RAM', s.mem, s.memMax || s.mem * 1.25, GB(s.mem) + (s.memMax ? '/' + GB(s.memMax) : '') + ' GB') : ''}
        ${pl?.names?.length ? `<div class="svnames muted ell">👤 ${pl.names.map(esc).join(', ')}</div>` : ''}
        ${on && s.up ? `<div class="muted" style="font-size:10.5px;margin-top:3px">Uppe i ${upt(s.up)}</div>` : ''}
        <div class="svb">${on || s.state === 'starting' ? `<button class="lbtn ${want === 'restart' ? 'warn' : ''}" data-sv="restart" data-id="${esc(s.id)}">${want === 'restart' ? 'Säker? Klicka igen' : '↻ Starta om'}</button><button class="lbtn ${want === 'stop' ? 'warn' : ''}" data-sv="stop" data-id="${esc(s.id)}">${want === 'stop' ? 'Säker? Klicka igen' : '■ Stoppa'}</button>`
          : s.state === 'offline' ? `<button class="lbtn" data-sv="start" data-id="${esc(s.id)}">▶ Starta</button>` : ''}${s.game === 'mc' && on && s.addr ? `<button class="lbtn" data-sv="copy" data-addr="${esc(s.addr)}">Kopiera adress</button>` : ''}</div></div>`;
    }).join('')}</div>`;
  };
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-sv]'); if (!b) return; const a = b.dataset.sv, id = b.dataset.id;
    if (a === 'poll') { b.textContent = '…'; return island.servers.poll(); }
    if (a === 'panel') return island.servers.open();
    if (a === 'copy') { island.copyText(b.dataset.addr); return say('📋 Adressen kopierad', { id: 'srvc', force: true, ms: 3000 }); }
    const name = SRV.servers.find(x => x.id === id)?.name || 'Servern';
    if (a === 'restart' || a === 'stop') { const c = confirmAt.get(id); if (!c || c.sig !== a || Date.now() - c.at > 4000) { confirmAt.set(id, { sig: a, at: Date.now() }); drawServers(); setTimeout(() => tab === 'servers' && drawServers(), 4100); return; } confirmAt.delete(id); }
    b.disabled = true; b.textContent = '…';
    const r = await island.servers.power(id, a);
    say(r.ok ? `🖥 ${name}: ${a === 'restart' ? 'startar om' : a === 'stop' ? 'stängs av' : 'startar'}…` : `🖥 Gick inte: ${r.error}`, { id: 'srvp', force: true, ms: 6000, mood: r.ok ? 'happy' : 'wait' });
    island.servers.poll();
  });
  const _d = draw; draw = function () { _d.apply(this, arguments); if (tab === 'servers') drawServers(); };

  // ---- widget på hemvyn ----
  const _wh = widgetHtml; widgetHtml = function (w, s, st) {
    if (w.t !== 'servers') return _wh(w, s, st);
    const S = window.SRV, list = S.servers || [], down = list.filter(x => x.state !== 'running'), pl = list.reduce((a, x) => a + (x.players?.online || 0), 0);
    return `<div class="wg w${w.w}" data-go="servers"><div class="k">SERVRAR</div>${!P.pteroUrl ? '<div class="sub">Inte kopplad</div>' : !list.length ? '<div class="sub">…</div>'
      : `<div class="row2"><span class="svdot ${down.length ? 'offline' : 'running'}"></span><div class="big mono">${down.length ? down.length + ' nere' : pl + '<small style="font-size:.55em;color:#8b8b95"> inne</small>'}</div></div><div class="sub ell">${esc(down.length ? down.map(x => x.name).join(', ') : list.length + (list.length === 1 ? ' server igång' : ' servrar igång'))}</div>`}</div>`;
  };
  WNAMES.servers = 'Servrar';

  // ---- temperaturer ----
  window.TEMP = null;
  const tk = v => { window.TEMP = v; };
  island.temps.get().then(tk); island.temps.on(tk);
  island.temps.onWarn(w => say(`🌡 ${w.part}:n är ${w.t} °C (gränsen är ${w.max} °C)`, { id: 'temp', force: true, ms: 10000, mood: 'wait', urgent: true }));
})();
