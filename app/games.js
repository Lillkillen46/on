// Spel i ön: Snake och Flaxa (egen design). Laddas av index.html. Rekord sparas lokalt.
(() => {
  const best = k => +(localStorage.getItem('best-' + k) || 0), setBest = (k, v) => { try { if (v > best(k)) localStorage.setItem('best-' + k, v); } catch {} };
  let game = null, raf = 0, keyH = null, clickH = null, jaktStop = null;
  function stop() { if (jaktStop) { jaktStop(); jaktStop = null; } cancelAnimationFrame(raf); raf = 0; if (keyH) document.removeEventListener('keydown', keyH, true); keyH = null; game = null; }
  function accent() { return getComputedStyle(document.documentElement).getPropertyValue('--glow').trim() || '#d4733a'; }

  const LIST = [['snake', '🐍', 'Snake', 'Pilar / WASD'], ['flaxa', '◯', 'Flaxa', 'Mellanslag / klick'], ['jakt', '🎅', 'Tomtejakten', 'Pilar / WASD'], ['jakt3d', '🎄', 'Tomtejakten 3D', 'Pilar / WASD'],
    ['block', '🧱', 'Blockfall', 'Pilar, mellanslag'], ['2048', '🔢', '2048', 'Pilar eller svep'], ['mines', '💣', 'Minröj', 'Vänster/höger klick'], ['pingis', '🏓', 'Pingis', 'W/S, pilar, mus · 2 spelare']];
  const ACH = [
    ['snake10', 'Hungrig orm', '10 äpplen i Snake', s => best('snake') >= 10], ['snake100', 'Jätteorm', '100 äpplen i Snake', s => best('snake') >= 100],
    ['flaxa10', 'Lyftet', '10 rör i Flaxa', s => best('flaxa') >= 10], ['flaxa50', 'Pilot', '50 rör i Flaxa', s => best('flaxa') >= 50],
    ['jakt3d1k', '3D-jägare', '1000 poäng i Tomtejakten 3D', s => best('jakt3d') >= 1000], ['jakt3', 'Tomtefångare', 'Fånga alla tre lärarna på en pepparkaka', s => s.jaktcombo >= 3], ['jaktlvl3', 'Labyrintmästare', 'Nå nivå 3 i Tomtejakten', s => s.jaktlevel >= 3],
    ['block4', 'Fyrling', 'Rensa fyra rader på en gång i Blockfall', s => s.lines4], ['block50', 'Murbrytare', '50 rader i Blockfall', s => (s.linesTotal || 0) >= 50],
    ['t512', 'Halvvägs', 'Nå 512 i 2048', s => (s.tileMax || 0) >= 512], ['t2048', '2048!', 'Nå 2048', s => (s.tileMax || 0) >= 2048],
    ['mines1', 'Minröjare', 'Klara en omgång Minröj', s => s.minesWins >= 1], ['mines60', 'Snabb röjare', 'Klara Minröj på under 60 s', s => s.minesFast],
    ['ping1', 'Retromästare', 'Vinn en match Pingis mot Glimt', s => (s.pingisBest || 0) >= 1], ['ping5', 'Oslagbar', '5 vinster i rad i Pingis', s => (s.pingisBest || 0) >= 5],
    ['all', 'Allätare', 'Spela alla spel', s => LIST.every(([k]) => (s.played || {})[k])],
  ];
  const st = () => { try { return JSON.parse(localStorage.getItem('game-stats') || '{}'); } catch { return {}; } };
  const saveSt = s => { try { localStorage.setItem('game-stats', JSON.stringify(s)); } catch {} };
  const unlocked = () => { try { return JSON.parse(localStorage.getItem('ach') || '{}'); } catch { return {}; } };
  function checkAch() {
    const s = st(), u = unlocked(); let fresh = [];
    for (const [id, name, desc, f] of ACH) if (!u[id] && f(s)) { u[id] = Date.now(); fresh.push(name); }
    if (fresh.length) { try { localStorage.setItem('ach', JSON.stringify(u)); } catch {} fresh.forEach((n, i) => setTimeout(() => toast('🏆 ' + n), i * 1800)); }
  }
  function toast(t) { const d = document.createElement('div'); d.className = 'gtoast'; d.textContent = t; document.querySelector('.island')?.appendChild(d); setTimeout(() => d.remove(), 2600); }
  function event(kind, name, v) {
    const s = st();
    if (name === 'jaktcombo') s.jaktcombo = Math.max(s.jaktcombo || 0, v);
    if (name === 'jaktlevel') s.jaktlevel = Math.max(s.jaktlevel || 0, v);
    if (name === 'lines') { s.linesTotal = (s.linesTotal || 0) + v; if (v >= 4) s.lines4 = true; }
    if (name === 'pingiswin') s.pingisBest = Math.max(s.pingisBest || 0, v);
    if (name === 'tile') s.tileMax = Math.max(s.tileMax || 0, v);
    if (name === 'mineswin') { s.minesWins = (s.minesWins || 0) + 1; if (v < 60) s.minesFast = true; }
    saveSt(s); checkAch();
  }
  function menu(el) {
    stop();
    el.innerHTML = `<div class="gmenu2">${LIST.map(([k, ico, name, help]) => `<div class="gcard" data-game="${k}"><div class="gico">${ico}</div><b>${name}</b><small>${help} · rekord ${best(k)}</small></div>`).join('')}</div>
      <div class="gfoot"><button class="lbtn" data-gtop>🏆 Topplista och prestationer (${Object.keys(unlocked()).length}/${ACH.length})</button></div>`;
  }
  function toplist(el) {
    stop(); const u = unlocked();
    el.innerHTML = `<div class="gtop"><div class="gtop-l"><div class="k">REKORD</div>${LIST.map(([k, ico, name]) => `<div class="gtr"><span>${ico} ${name}</span><b class="mono">${best(k) || '–'}</b></div>`).join('')}</div>
      <div class="gtop-r"><div class="k">PRESTATIONER ${Object.keys(u).length}/${ACH.length}</div><div class="gach">${ACH.map(([id, name, desc]) => `<div class="ga ${u[id] ? 'on' : ''}" title="${desc}"><span>${u[id] ? '🏆' : '🔒'}</span><div><b>${name}</b><small>${desc}</small></div></div>`).join('')}</div></div></div>
      <div class="gfoot"><button class="lbtn" data-gback>‹ Spel</button></div>`;
  }
  function start(el, kind, onPin) {
    stop();
    el.innerHTML = `<div class="gwrap"><canvas id="gcv" tabindex="0"></canvas><div class="ghud"><span id="gscore">0</span><span class="muted" id="gbest"></span><button class="lbtn" data-gback>‹ Spel</button></div></div>`;
    const cv = el.querySelector('#gcv'), g = cv.getContext('2d');
    const fit = () => { const r = cv.getBoundingClientRect(); cv.width = Math.max(100, Math.round(r.width)); cv.height = Math.max(60, Math.round(r.height)); };
    fit(); cv.focus({ preventScroll: true }); onPin(true);
    const onRs = () => { if (game === kind && cv.isConnected) { window.removeEventListener('resize', onRs); start(el, kind, onPin); } };
    setTimeout(() => window.addEventListener('resize', onRs), 500);
    const A = accent(); let score = 0, over = false, paused = false;
    { const s = st(); s.played = { ...(s.played || {}), [kind]: true }; saveSt(s); window.island?.stat?.('game', kind); checkAch(); }
    const hud = () => { el.querySelector('#gscore').textContent = score; el.querySelector('#gbest').textContent = 'rekord ' + Math.max(best(kind), score); };
    const end = () => { over = true; setBest(kind, score); hud(); checkAch(); };
    const overlay = (t, s) => { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 20px system-ui'; g.fillText(t, cv.width / 2, cv.height / 2 - 4); g.font = '500 12px system-ui'; g.fillStyle = '#bbb'; g.fillText(s, cv.width / 2, cv.height / 2 + 16); };

    const api = { accent, score: v => { score = v; hud(); if (v > best(kind)) setBest(kind, v); }, end: v => { score = v; end(); }, event: (n, v) => event(kind, n, v) };
    if (kind === 'jakt') jaktStop = window.ISLAND_JAKT.run(cv, null, api);
    if (kind === 'jakt3d') { let fn = null, gone = false; jaktStop = () => { gone = true; fn?.(); };
      window.ISLAND_JAKT3D.run(cv, api).then(f => { if (gone) f(); else fn = f; }).catch(e => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 13px system-ui'; g.fillText('3D fungerar inte här: ' + e.message, cv.width / 2, cv.height / 2); }); }
    if (kind === 'block') jaktStop = window.ISLAND_GAMES2.blockfall(cv, api);
    if (kind === '2048') jaktStop = window.ISLAND_GAMES2.g2048(cv, api);
    if (kind === 'mines') jaktStop = window.ISLAND_GAMES2.mines(cv, api);
    if (kind === 'pingis') jaktStop = window.ISLAND_GAMES3.pingis(cv, api);

    if (kind === 'snake') {
      const S = 12, cols = Math.floor(cv.width / S), rows = Math.floor(cv.height / S), ox = (cv.width - cols * S) / 2, oy = (cv.height - rows * S) / 2;
      let snake, dir, next, food, acc = 0, last = 0, speed;
      const reset = () => { snake = [{ x: 5, y: rows >> 1 }, { x: 4, y: rows >> 1 }, { x: 3, y: rows >> 1 }]; dir = next = { x: 1, y: 0 }; score = 0; over = false; speed = 110; place(); hud(); };
      const place = () => { do { food = { x: (Math.random() * cols) | 0, y: (Math.random() * rows) | 0 }; } while (snake.some(p => p.x === food.x && p.y === food.y)); };
      reset();
      keyH = e => { const k = e.key.toLowerCase(), m = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k];
        if (m) { e.preventDefault(); if (m[0] !== -dir.x || m[1] !== -dir.y) next = { x: m[0], y: m[1] }; }
        if (k === ' ' || k === 'enter') { e.preventDefault(); if (over) reset(); else paused = !paused; } };
      document.addEventListener('keydown', keyH, true);
      const tick = t => {
        raf = requestAnimationFrame(tick); if (!last) last = t; acc += t - last; last = t;
        while (acc >= speed && !over && !paused) { acc -= speed; dir = next; const h = { x: (snake[0].x + dir.x + cols) % cols, y: (snake[0].y + dir.y + rows) % rows }; // genom kanten -> ut på andra sidan
          if (snake.slice(0, -1).some(p => p.x === h.x && p.y === h.y)) { end(); break; }
          snake.unshift(h); if (h.x === food.x && h.y === food.y) { score++; speed = Math.max(55, speed - 3); place(); hud(); } else snake.pop(); }
        if (paused || over) acc = 0;
        g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(ox, oy, cols * S, rows * S);
        g.fillStyle = '#ff5d73'; g.beginPath(); g.arc(ox + food.x * S + S / 2, oy + food.y * S + S / 2, S / 2 - 1.5, 0, 7); g.fill();
        snake.forEach((p, i) => { g.fillStyle = i ? A : '#fff'; g.globalAlpha = i ? Math.max(.35, 1 - i / (snake.length + 4)) : 1; const r = 3, x = ox + p.x * S + 1, y = oy + p.y * S + 1, w = S - 2;
          g.beginPath(); g.roundRect ? g.roundRect(x, y, w, w, r) : g.rect(x, y, w, w); g.fill(); });
        g.globalAlpha = 1;
        if (over) overlay('Game over · ' + score, 'Mellanslag för att spela igen'); else if (paused) overlay('Paus', 'Mellanslag för att fortsätta');
      };
      raf = requestAnimationFrame(tick);
    }

    if (kind === 'flaxa') {
      const H = cv.height, W = cv.width, R = Math.max(7, H * 0.045), GAP = Math.max(58, H * 0.42), PW = 34;
      let y, vy, pipes, t0, started;
      const reset = () => { y = H / 2; vy = 0; pipes = []; t0 = 0; score = 0; over = false; started = false; hud(); };
      reset();
      const flap = () => { if (over) return reset(); started = true; vy = -Math.max(3.6, H * 0.022); };
      keyH = e => { if (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') { e.preventDefault(); flap(); } if (e.key.toLowerCase() === 'p') paused = !paused; };
      document.addEventListener('keydown', keyH, true);
      cv.addEventListener('mousedown', e => { e.preventDefault(); cv.focus({ preventScroll: true }); flap(); });
      let last = 0;
      const tick = t => {
        raf = requestAnimationFrame(tick); const dt = Math.min(2, last ? (t - last) / 16.67 : 1); last = t;
        if (started && !over && !paused) {
          vy += Math.max(0.2, H * 0.0013) * dt; y += vy * dt; t0 += dt;
          if (!pipes.length || pipes[pipes.length - 1].x < W - 150) pipes.push({ x: W + 10, gy: GAP / 2 + 8 + Math.random() * (H - GAP - 16), passed: false });
          for (const p of pipes) { p.x -= 2.4 * dt; if (!p.passed && p.x + PW < W * 0.25) { p.passed = true; score++; hud(); } }
          pipes = pipes.filter(p => p.x > -PW - 5);
          const bx = W * 0.25;
          if (y + R > H || y - R < 0 || pipes.some(p => bx + R > p.x && bx - R < p.x + PW && (y - R < p.gy - GAP / 2 || y + R > p.gy + GAP / 2))) end();
        }
        g.clearRect(0, 0, W, H);
        for (const p of pipes) { g.fillStyle = 'rgba(255,255,255,.12)'; g.strokeStyle = 'rgba(255,255,255,.25)';
          g.beginPath(); g.roundRect ? g.roundRect(p.x, -10, PW, p.gy - GAP / 2 + 10, 8) : g.rect(p.x, 0, PW, p.gy - GAP / 2); g.fill(); g.stroke();
          g.beginPath(); g.roundRect ? g.roundRect(p.x, p.gy + GAP / 2, PW, H - p.gy - GAP / 2 + 10, 8) : g.rect(p.x, p.gy + GAP / 2, PW, H); g.fill(); g.stroke(); }
        const bx = W * 0.25; g.save(); g.translate(bx, y); g.rotate(Math.max(-0.5, Math.min(1, vy * 0.08)));
        g.shadowColor = A; g.shadowBlur = 14; g.strokeStyle = A; g.lineWidth = Math.max(3, R * 0.45); g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); g.restore();
        if (!started && !over) overlay('Flaxa', 'Mellanslag eller klick för att flyga');
        if (over) overlay('Krasch · ' + score, 'Mellanslag eller klick för att spela igen'); else if (paused) overlay('Paus', 'P för att fortsätta');
      };
      raf = requestAnimationFrame(tick);
    }
    game = kind;
  }
  window.ISLAND_GAMES = { menu, start, stop, toplist, playing: () => game };
})();
