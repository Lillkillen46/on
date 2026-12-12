// Prata med Glimt: korta svar från din lokala AI (LM Studio), i Glimts egen stil. Allt stannar på datorn.
(function () {
  if (!window.island?.local) return;
  const talk = []; let busy = false;
  const name = () => P.petName || 'Glimt';
  function panel() {
    return `<div id="ptalk" class="ptalk"><div class="phead"><b>💬 Prata med ${esc(name())}</b><span style="flex:1"></span><button class="lbtn" data-ptalk-x>Klar</button></div>
      <div class="ptmsgs" id="ptmsgs">${talk.length ? talk.map(m => `<div class="ptm ${m.r}">${esc(m.t)}</div>`).join('') : `<div class="muted" style="font-size:12px">Skriv något till ${esc(name())}. Svaren kommer från din lokala AI i LM Studio, så inget lämnar datorn.</div>`}${busy ? '<div class="ptm a muted">…</div>' : ''}</div>
      <div class="ptin"><input id="ptinp" placeholder="Säg något till ${esc(name())}…" maxlength="500" autocomplete="off"><button class="lbtn" data-ptalk-send>Skicka</button></div></div>`;
  }
  function render(keepFocus) {
    const box = document.querySelector('#t-pet .pinfo'); if (!box) return;
    const old = document.getElementById('ptinp'), val = old ? old.value : '', foc = document.activeElement === old;
    box.innerHTML = panel();
    const inp = document.getElementById('ptinp'); inp.value = val; if (keepFocus || foc) inp.focus({ preventScroll: true });
    const ms = document.getElementById('ptmsgs'); ms.scrollTop = ms.scrollHeight;
  }
  const _d = drawPetTab;
  drawPetTab = function () {
    // i pratläget ritas inte fliken om varje sekund (då skulle det du skriver försvinna)
    if (petView === 'talk' && document.getElementById('ptalk')) return;
    _d.apply(this, arguments);
    if (petView === 'talk') return render(true);
    const h = document.querySelector('#t-pet .phead'); if (h && !h.querySelector('[data-ptalk]')) h.querySelector('.pwbtn')?.insertAdjacentHTML('beforebegin', '<button class="lbtn" data-ptalk title="Prata med din lokala AI">💬 Prata</button>');
  };
  async function sendMsg() {
    const inp = document.getElementById('ptinp'), t = (inp?.value || '').trim(); if (!t || busy) return;
    inp.value = ''; talk.push({ r: 'u', t }); busy = true; render(true);
    let info = {}; try { const n = decay(); info = { full: n.full, happy: n.happy, energy: n.energy, level: lvl(n.xp) }; } catch {}
    const r = await island.local.talk(t, info); busy = false;
    if (r.ok) { talk.push({ r: 'a', t: r.text }); say(r.text, { id: 'pettalk', force: true, ms: Math.min(14000, 4000 + r.text.length * 60), mood: 'happy' }); }
    else talk.push({ r: 'e', t: '⚠ ' + (r.error || 'Något gick fel') + ' (Inställningar → Lokal AI)' });
    while (talk.length > 30) talk.shift();
    if (petView === 'talk') render(true);
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-ptalk]')) { petView = 'talk'; const box = document.querySelector('#t-pet .pinfo'); if (box) render(true); return; }
    if (e.target.closest('[data-ptalk-x]')) { petView = ''; drawPetTab(); return; }
    if (e.target.closest('[data-ptalk-send]')) sendMsg();
  });
  document.addEventListener('keydown', e => { if (e.target?.id === 'ptinp' && e.key === 'Enter') { e.preventDefault(); sendMsg(); } }, true);
})();
