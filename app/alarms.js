// ================= Larm (under Fokus) =================
// Egna larm på klockslag, t.ex. "ta medicin". Inga färdiga larm: listan är tom tills man lägger till själv.
// Larm ringer även i Stör ej, eftersom man har ställt dem själv.
(function () {
  const KEY = 'alarms', DAYS = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'];
  const load = () => LS.get(KEY, []).filter(a => a && /^\d\d:\d\d$/.test(a.time));
  const save = list => { LS.set(KEY, list); };
  const wd = d => (d.getDay() + 6) % 7; // måndag = 0
  const dayKey = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const daysText = a => !a.days.length ? 'En gång' : a.days.length === 7 ? 'Varje dag' : a.days.join(',') === '0,1,2,3,4' ? 'Vardagar' : a.days.join(',') === '5,6' ? 'Helger' : a.days.map(i => DAYS[i]).join(' ');
  let view = false, newDays = [0, 1, 2, 3, 4, 5, 6];

  window.alarmBtn = () => { const n = load().filter(a => a.on).length; return `<button class="lbtn" data-alv title="Egna larm, t.ex. medicin" style="white-space:nowrap">⏰ Larm${n ? ' · ' + n : ''}</button>`; };

  function render() {
    const el = document.getElementById('t-focus'); if (!el) return;
    const list = load().sort((a, b) => a.time.localeCompare(b.time));
    el.dataset.al = '1';
    el.innerHTML = `<div class="alwrap">
      <div class="alhead"><b>⏰ Larm</b><span class="muted" style="font-size:11px">Ringer även i Stör ej · bara när ön är igång</span><span style="flex:1"></span><button class="lbtn" data-alv>‹ Fokus</button></div>
      <div class="allist">${list.length ? list.map(a => `<div class="alrow ${a.on ? '' : 'off'}">
          <b class="mono">${a.time}</b><span class="alname">${esc(a.name || 'Larm')}</span><span class="muted">${daysText(a)}${a.snooze ? ' · snooze ' + new Date(a.snooze).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }) : ''}</span><span style="flex:1"></span>
          <label class="altog" title="${a.on ? 'Stäng av' : 'Sätt på'}"><input type="checkbox" data-alon="${a.id}" ${a.on ? 'checked' : ''}><i></i></label>
          <button class="lbtn" data-aldel="${a.id}" title="Ta bort">✕</button></div>`).join('')
        : '<div class="muted" style="font-size:12px;padding:6px 2px">Inga larm än. Lägg till ett nedan, t.ex. för medicin.</div>'}</div>
      <div class="aladd"><span class="fown" style="margin:0"><input id="alh" type="number" min="0" max="23" value="8" title="Timme"><span class="muted mono">:</span><input id="alm" type="number" min="0" max="59" value="0" title="Minut"></span><input id="alname" maxlength="40" placeholder="Vad gäller det?">
        <span class="aldays" title="Vilka dagar larmet ringer. Inga dagar valda = bara en gång.">${DAYS.map((d, i) => `<button class="chip ${newDays.includes(i) ? 'on' : ''}" data-alday="${i}" title="${d}">${d[0]}</button>`).join('')}</span>
        <button class="btn sm" data-aladd>Lägg till</button></div></div>`;
  }
  const keepInputs = fn => { const g = id => document.getElementById(id), h = g('alh')?.value, m = g('alm')?.value, n = g('alname')?.value; fn(); if (h != null && g('alh')) { g('alh').value = h; g('alm').value = m; g('alname').value = n; } };

  const _de = drawExtra;
  drawExtra = function () {
    _de.apply(this, arguments);
    const el = document.getElementById('t-focus'); if (!el) return;
    if (tab === 'focus' && view) { if (el.dataset.al !== '1') render(); }
    else if (el.dataset.al === '1') delete el.dataset.al;
  };

  document.addEventListener('click', e => {
    if (e.target.closest('[data-alv]')) { view = !view; window.ALARM_VIEW = view; const el = document.getElementById('t-focus'); if (el) delete el.dataset.al; draw(); return; }
    const d = e.target.closest('[data-alday]'); if (d) { const i = +d.dataset.alday; newDays = newDays.includes(i) ? newDays.filter(x => x !== i) : [...newDays, i].sort(); keepInputs(render); return; }
    if (e.target.closest('[data-aladd]')) {
      const h = parseInt(document.getElementById('alh').value, 10), m = parseInt(document.getElementById('alm').value, 10), name = document.getElementById('alname').value.trim();
      if (!(h >= 0 && h <= 23 && m >= 0 && m <= 59)) return;
      const time = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
      const list = load(); list.push({ id: Date.now().toString(36), time, name, days: [...newDays], on: true, last: '' }); save(list);
      render(); return;
    }
    const x = e.target.closest('[data-aldel]'); if (x) { save(load().filter(a => a.id !== x.dataset.aldel)); keepInputs(render); return; }
  });
  document.addEventListener('change', e => {
    const c = e.target.closest('[data-alon]'); if (!c) return;
    const list = load(), a = list.find(a => a.id === c.dataset.alon); if (!a) return;
    a.on = c.checked; a.snooze = 0; if (a.on) a.last = a.days.length ? a.last : ''; save(list); keepInputs(render);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'alname') document.querySelector('[data-aladd]')?.click(); });

  // ---- ringa ----
  let ringing = null, ringT = null, queue = [];
  function ring(a) {
    if (ringing) { if (ringing.id !== a.id && !queue.some(q => q.id === a.id)) queue.push(a); return; }
    ringing = a; const end = Date.now() + 10 * 60000;
    const beep = () => { if (Date.now() > end) return done(false); sound('alarm'); };
    beep(); ringT = setInterval(beep, 1600);
    island.alert(); pinned = 'alarm'; setSmall(false);
    document.getElementById('alring')?.remove();
    const box = document.createElement('div'); box.className = 'pop on'; box.id = 'alring';
    box.style.cssText = 'left:50%;transform:translateX(-50%);top:34px;width:min(440px,92%);padding:10px 12px;z-index:50;display:flex;align-items:center;gap:10px';
    box.innerHTML = `<span style="font-size:24px">⏰</span><div style="flex:1;min-width:0"><b style="font-size:14px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(a.name || 'Larm')}</b><span class="muted mono" style="font-size:11.5px">Larm ${a.time}</span></div><button class="btn ghost sm" data-alr="snooze">+5 min</button><button class="btn sm" data-alr="ok">Klar</button>`;
    document.getElementById('big').appendChild(box);
    box.onclick = e => { const b = e.target.closest('[data-alr]'); if (b) done(b.dataset.alr === 'snooze'); };
  }
  function done(snooze) {
    clearInterval(ringT); ringT = null; document.getElementById('alring')?.remove();
    if (ringing) { const list = load(), a = list.find(x => x.id === ringing.id); if (a) { a.snooze = snooze ? Date.now() + 5 * 60000 : 0; save(list); } }
    ringing = null; if (pinned === 'alarm') pinned = '';
    if (view && tab === 'focus') keepInputs(render);
    const nx = queue.shift(); if (nx) setTimeout(() => ring(nx), 400);
  }

  function check() {
    const now = new Date(), list = load(); let changed = false;
    for (const a of list) {
      if (!a.on) continue;
      if (a.snooze) { if (now >= a.snooze) { a.snooze = 0; changed = true; ring(a); } continue; }
      const [h, m] = a.time.split(':').map(Number), at = new Date(now); at.setHours(h, m, 0, 0);
      const late = now - at, key = dayKey(at) + ' ' + a.time;
      // ringer på slaget, eller upp till 10 min sent (t.ex. om datorn vaknade ur vila)
      if (late < 0 || late > 10 * 60000 || a.last === key) continue;
      if (a.days.length && !a.days.includes(wd(at))) continue;
      a.last = key; if (!a.days.length) a.on = false; changed = true; ring(a);
    }
    if (changed) { save(list); if (view && tab === 'focus') keepInputs(render); }
  }
  setInterval(check, 5000); setTimeout(check, 1500);
  window.ISLAND_ALARMS = { check, ring, load };
})();
