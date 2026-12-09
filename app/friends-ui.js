// Glimt-vänner i Glimt-fliken: topplista, vinka, ge godis, och vännernas Glimt hälsar på.
(function () {
  if (!window.island?.friends) return;
  let FR = null, FV = false, VISIT = null;
  island.friends.state().then(s => { FR = s; });
  island.friends.on(s => { FR = s; if (tab === 'pet' && FV) drawPetTab(); });

  // min Glimt till vännerna (main skickar bara om något ändrats)
  const mine = () => ({ name: P.petName || 'Glimt', color: P.petColor || '#7a5cff', acc: window.ISLAND_PET?.acc || {}, level: lvl(PN().xp || 0), xp: Math.round(PN().xp || 0), nick: P.nick || P.name || '' });
  setInterval(() => { if (P.friendsOn) island.friends.mine(mine()); }, 60000);
  setTimeout(() => { if (P.friendsOn) island.friends.mine(mine()); }, 5000);

  // besök: vinkning eller godis från en vän
  island.friends.onEvent(e => {
    const who = e.from, pn = e.pet?.name || 'Glimt';
    if (e.pet) VISIT = { pet: e.pet, until: Date.now() + 120000 };
    if (e.type === 'gift') { const n = decay(); n.happy = Math.min(100, n.happy + 10); n.full = Math.min(100, n.full + 8); n.xp = (n.xp || 0) + 3; savePN(n); }
    say(e.type === 'gift' ? `🍪 ${who} skickade godis till ${P.petName || 'Glimt'}!` : `👋 ${who}s ${pn} hälsar på!`, { id: 'friend-' + Date.now(), force: true, ms: 8000, mood: 'happy', buttons: [['Vinka tillbaka', () => { const f = FR?.friends?.find(x => x.nick === who || x.pet?.nick === who); if (f) island.friends.send(f.id, 'wave'); }]] });
    if (tab === 'pet') drawPetTab();
  });

  const svgOf = (pet, size) => window.ISLAND_PET.svg(size, pet.color || '#7a5cff', 'happy', pet.acc || {});
  function view() {
    if (!P.friendsOn) return `<div class="frempty"><b>Glimt-vänner</b><div class="muted">Se polarnas Glimt, tävla om XP, vinka och skicka godis. Det enda som skickas är din Glimts namn, färg, kläder, nivå och XP plus ditt smeknamn, krypterat via ntfy.sh.</div><button class="btn sm" data-fron>Slå på</button></div>`;
    const me = { id: 'me', nick: P.nick || P.name || 'Du', pet: mine(), me: true };
    const all = [me, ...(FR?.friends || []).filter(f => f.pet)].sort((a, b) => (b.pet.xp || 0) - (a.pet.xp || 0));
    const waiting = (FR?.friends || []).filter(f => !f.pet);
    return `<div class="frv">
      <div class="frtop"><span class="muted" style="font-size:11px;white-space:nowrap">Din kod</span><code class="frcode" title="Ge den här koden till dina polare">${esc(FR?.code || '…')}</code><button class="lbtn" data-frcopy>Kopiera</button></div>
      <div class="frlist">${all.map((f, i) => `<div class="fri ${f.me ? 'me' : ''}"><span class="frn">${i + 1}</span><span class="frp">${svgOf(f.pet, 30)}</span><div style="min-width:0;flex:1"><div class="ell"><b>${esc(f.pet.name)}</b> <span class="muted" style="font-size:11px">${f.me ? '(din)' : esc(f.nick || f.pet.nick || '')}</span></div><div class="muted mono" style="font-size:10.5px">NIVÅ ${f.pet.level} · ${f.pet.xp} XP</div></div>${f.me ? '' : `<button class="lbtn" data-frsend="${f.id}" data-k="wave" title="Vinka">👋</button><button class="lbtn" data-frsend="${f.id}" data-k="gift" title="Skicka godis (max 3/dag)">🍪</button><span class="x" data-frrm="${f.id}" title="Ta bort vän">✕</span>`}</div>`).join('')}
        ${waiting.map(f => `<div class="fri"><span class="frn">·</span><div class="muted" style="flex:1;font-size:11.5px">${esc(f.nick || 'Ny vän')}: väntar på att deras ö ska synas…</div><span class="x" data-frrm="${f.id}">✕</span></div>`).join('')}
        ${all.length === 1 && !waiting.length ? '<div class="muted" style="font-size:11.5px;padding:4px 2px">Inga vänner än. Be en polare om deras vänkod och lägg till den nedan.</div>' : ''}</div>
      <div class="fradd"><input id="frcode" placeholder="Vänkod (glimt-…)" spellcheck="false"><input id="frnick" placeholder="Namn" maxlength="24" style="width:90px"><button class="btn sm" data-fradd>Lägg till</button></div>
    </div>`;
  }

  const _dp = drawPetTab;
  drawPetTab = function () {
    if (FV && document.activeElement?.closest?.('#t-pet .fradd')) return; // skriver du en kod ritas inget om
    const keep = document.querySelector('#t-pet .frlist')?.scrollTop || 0;
    _dp.apply(this, arguments);
    const head = document.querySelector('#t-pet .phead'); if (head && !head.querySelector('[data-frv]')) head.insertAdjacentHTML('beforeend', `<button class="lbtn" data-frv title="Glimt-vänner">${FV ? '‹ Tillbaka' : '👥 Vänner'}</button>`);
    if (VISIT && Date.now() < VISIT.until) { const big = document.querySelector('#t-pet .pbig'); if (big && !big.querySelector('.pvisit')) big.insertAdjacentHTML('beforeend', `<span class="pvisit" title="${esc(VISIT.pet.name)} hälsar på">${svgOf(VISIT.pet, 70)}</span>`); } else VISIT = null;
    if (FV) { const box = document.querySelector('#t-pet .pinfo'); if (box) { box.querySelector('.pwbtn')?.remove(); const h = box.querySelector('.phead')?.outerHTML || ''; box.innerHTML = h + view(); const l = box.querySelector('.frlist'); if (l) l.scrollTop = keep; } }
  };

  document.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('[data-frv]')) { FV = !FV; if (FV) island.friends.refresh(); return drawPetTab(); }
    if (t.closest('[data-fron]')) { await island.setPrefs({ friendsOn: true }); setTimeout(() => island.friends.mine(mine()), 500); return; }
    if (t.closest('[data-frcopy]')) { navigator.clipboard?.writeText(FR?.code || ''); t.textContent = 'Kopierad ✓'; return; }
    if (t.closest('[data-fradd]')) {
      const c = document.getElementById('frcode'), n = document.getElementById('frnick'); if (!c.value.trim()) return;
      const r = await island.friends.add(c.value.trim(), n.value.trim());
      if (r.ok) { c.value = ''; n.value = ''; c.blur(); n.blur(); say('👥 Vän tillagd! Deras Glimt syns så fort deras ö har skickat sin status.', { id: 'fradd', force: true, ms: 6000 }); drawPetTab(); }
      else say('👥 ' + (r.error || 'Gick inte'), { id: 'fradd', force: true, ms: 5000 });
      return;
    }
    const s = t.closest('[data-frsend]'); if (s) { const r = await island.friends.send(s.dataset.frsend, s.dataset.k); say(r.ok ? (s.dataset.k === 'gift' ? '🍪 Godis skickat!' : '👋 Du vinkade!') : '👥 ' + (r.error || 'Gick inte'), { id: 'frs', force: true, ms: 3500 }); return; }
    const rm = t.closest('[data-frrm]'); if (rm) { island.friends.remove(rm.dataset.frrm); return; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest?.('.fradd')) document.querySelector('[data-fradd]')?.click(); });
})();
