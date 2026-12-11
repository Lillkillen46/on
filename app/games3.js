// Airhockey: du mot Glimt (mus eller WASD), eller två spelare vid samma tangentbord (WASD mot pilar). Först till 7.
(() => {
  function airhockey(cv, api) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, A = api.accent();
    const M = 6, PR = Math.max(6, H * 0.05), MR = Math.max(10, H * 0.085), GOAL = H * 0.4, WIN = 7;
    const L = M, R = W - M, T = M, B = H - M, CX = W / 2, CY = H / 2;
    let mode = null, sc = [0, 0], streak = +(localStorage.getItem('air-streak') || 0), raf = 0, last = 0, pause = 0, over = false, msg = '', trail = [];
    const p1 = { x: W * 0.15, y: CY, vx: 0, vy: 0 }, p2 = { x: W * 0.85, y: CY, vx: 0, vy: 0 }, puck = { x: CX, y: CY, vx: 0, vy: 0 };
    let target = { x: p1.x, y: p1.y }, mouse = false, aim = 0;
    const keys = new Set();
    api.score(streak);

    function reset(towards) {
      puck.x = towards === 0 ? W * 0.32 : towards === 1 ? W * 0.68 : CX; puck.y = CY; puck.vx = puck.vy = 0; trail = [];
      aim = Math.random() - 0.5; p1.x = W * 0.12; p1.y = CY; p2.x = W * 0.88; p2.y = CY; target = { x: p1.x, y: p1.y };
    }
    function newMatch(m) { mode = m; sc = [0, 0]; over = false; msg = ''; reset(Math.random() < 0.5 ? 0 : 1); pause = 40; }

    // ---- styrning ----
    const onMove = e => { const r = cv.getBoundingClientRect(); target = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; mouse = true; };
    const onDown = e => {
      cv.focus({ preventScroll: true });
      if (!mode) { const r = cv.getBoundingClientRect(); newMatch((e.clientX - r.left) / r.width < 0.5 ? 1 : 2); return; }
      if (over) newMatch(mode);
    };
    const onKey = e => {
      const k = e.key.toLowerCase();
      if (e.type === 'keydown') {
        if (!mode && (k === '1' || k === '2')) { newMatch(+k); return e.preventDefault(); }
        if ((k === ' ' || k === 'enter') && over) { newMatch(mode); return e.preventDefault(); }
        if (k === 'escape' && mode && !over) { mode = null; return e.preventDefault(); }
      }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); if (e.type === 'keydown') { keys.add(k); if (/^[wasd]$/.test(k)) mouse = false; } else keys.delete(k); }
    };
    cv.addEventListener('mousemove', onMove); cv.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true); document.addEventListener('keyup', onKey, true);

    // ---- fysik ----
    const clampMallet = (m, left) => { m.x = Math.max(left ? L + MR : CX + MR, Math.min(left ? CX - MR : R - MR, m.x)); m.y = Math.max(T + MR, Math.min(B - MR, m.y)); };
    function moveTo(m, tx, ty, maxV, dt, left) {
      const ox = m.x, oy = m.y; let dx = tx - m.x, dy = ty - m.y; const d = Math.hypot(dx, dy), mv = maxV * dt;
      if (d > mv) { dx *= mv / d; dy *= mv / d; } m.x += dx; m.y += dy; clampMallet(m, left);
      m.vx = (m.x - ox) / dt; m.vy = (m.y - oy) / dt;
    }
    function keyMove(m, up, dn, lf, rt, v, dt, left) {
      let dx = (keys.has(rt) ? 1 : 0) - (keys.has(lf) ? 1 : 0), dy = (keys.has(dn) ? 1 : 0) - (keys.has(up) ? 1 : 0); const n = Math.hypot(dx, dy) || 1;
      moveTo(m, m.x + dx / n * v * dt * 3, m.y + dy / n * v * dt * 3, v, dt, left);
    }
    function ai(dt) {
      const sp = H * (0.07 + Math.min(streak, 10) * 0.006), defX = R - MR - W * 0.04;
      let tx, ty;
      if (puck.x > CX - PR) { // pucken på Glimts sida: gå bakom den och slå mot ditt mål
        const gx = L, gy = CY + aim * GOAL * 0.3, dx = puck.x - gx, dy = puck.y - gy, d = Math.hypot(dx, dy) || 1;
        tx = puck.x + dx / d * (MR + PR) * 0.6; ty = puck.y + dy / d * (MR + PR) * 0.6;
        if (p2.x < puck.x - 2) { tx = puck.x + MR + PR; ty = puck.y + (p2.y < puck.y ? -1 : 1) * (MR + PR); } // kom runt pucken
      } else { tx = defX; ty = CY + (puck.y - CY) * 0.6; }
      moveTo(p2, tx, ty, sp, dt, false);
    }
    function hit(m) {
      const dx = puck.x - m.x, dy = puck.y - m.y, d = Math.hypot(dx, dy), min = PR + MR;
      if (d >= min || d === 0) return;
      const nx = dx / d, ny = dy / d; puck.x = m.x + nx * min; puck.y = m.y + ny * min;
      const rv = (puck.vx - m.vx) * nx + (puck.vy - m.vy) * ny;
      if (rv < 0) { puck.vx -= 1.9 * rv * nx; puck.vy -= 1.9 * rv * ny; }
      const s = Math.hypot(puck.vx, puck.vy), max = H * 0.16; if (s > max) { puck.vx *= max / s; puck.vy *= max / s; }
    }
    function goal(who) { // who = 0 du (vänster) gjorde mål, 1 = höger
      sc[who]++; pause = 55; msg = mode === 1 ? (who === 0 ? 'MÅL!' : 'Glimt gjorde mål') : (who === 0 ? 'Mål för vänster' : 'Mål för höger');
      if (sc[who] >= WIN) {
        over = true;
        if (mode === 1) { if (who === 0) { streak++; api.event('airwin', streak); } else streak = 0; try { localStorage.setItem('air-streak', streak); } catch {} api.score(streak); }
      }
      reset(who === 0 ? 1 : 0);
    }
    function physics(dt) {
      const steps = 6;
      for (let i = 0; i < steps; i++) {
        const f = dt / steps; // klubborna flyttas i små steg också, så att pucken inte kan "gå igenom" en snabb klubba
        if (mode === 1) { if (mouse) moveTo(p1, target.x, target.y, H * 0.2, f, true); else keyMove(p1, 'w', 's', 'a', 'd', H * 0.09, f, true); ai(f); }
        else { keyMove(p1, 'w', 's', 'a', 'd', H * 0.09, f, true); keyMove(p2, 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', H * 0.09, f, false); }
        puck.x += puck.vx * f; puck.y += puck.vy * f;
        if (puck.y - PR < T) { puck.y = T + PR; puck.vy = Math.abs(puck.vy) * 0.9; }
        if (puck.y + PR > B) { puck.y = B - PR; puck.vy = -Math.abs(puck.vy) * 0.9; }
        const inGoal = Math.abs(puck.y - CY) < GOAL / 2 - PR * 0.3;
        if (puck.x - PR < L) { if (inGoal) { if (puck.x < L - PR) return goal(1); } else { puck.x = L + PR; puck.vx = Math.abs(puck.vx) * 0.9; } }
        if (puck.x + PR > R) { if (inGoal) { if (puck.x > R + PR) return goal(0); } else { puck.x = R - PR; puck.vx = -Math.abs(puck.vx) * 0.9; } }
        hit(p1); hit(p2);
      }
      const fr = Math.pow(0.995, dt); puck.vx *= fr; puck.vy *= fr;
    }

    // ---- ritning ----
    function draw() {
      g.clearRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.035)'; g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2;
      g.beginPath(); g.roundRect ? g.roundRect(L, T, R - L, B - T, 14) : g.rect(L, T, R - L, B - T); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(CX, T); g.lineTo(CX, B); g.stroke(); g.beginPath(); g.arc(CX, CY, H * 0.16, 0, 7); g.stroke();
      for (const [x, c] of [[L, A], [R, '#ff5d73']]) { g.save(); g.shadowColor = c; g.shadowBlur = 12; g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(x, CY - GOAL / 2); g.lineTo(x, CY + GOAL / 2); g.stroke(); g.restore(); }
      g.font = `800 ${Math.round(H * 0.3)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.06)';
      g.fillText(sc[0], CX - W * 0.2, CY); g.fillText(sc[1], CX + W * 0.2, CY);
      trail.forEach((t, i) => { g.globalAlpha = i / trail.length * 0.25; g.fillStyle = '#fff'; g.beginPath(); g.arc(t.x, t.y, PR * (0.5 + i / trail.length * 0.5), 0, 7); g.fill(); }); g.globalAlpha = 1;
      const mallet = (m, c) => { g.save(); g.shadowColor = c; g.shadowBlur = 14; g.fillStyle = c; g.beginPath(); g.arc(m.x, m.y, MR, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(m.x, m.y, MR * 0.45, 0, 7); g.fill(); g.restore(); };
      mallet(p1, A); mallet(p2, '#ff5d73');
      g.save(); g.shadowColor = '#fff'; g.shadowBlur = 10; g.fillStyle = '#fff'; g.beginPath(); g.arc(puck.x, puck.y, PR, 0, 7); g.fill(); g.restore();
      g.font = '700 11px system-ui'; g.fillStyle = 'rgba(255,255,255,.55)'; g.textBaseline = 'bottom';
      if (mode) { g.textAlign = 'left'; g.fillText(mode === 1 ? 'Du' : 'WASD', L + 10, B - 6); g.textAlign = 'right'; g.fillText(mode === 1 ? 'Glimt' : 'Pilar', R - 10, B - 6); }
      if (!mode) overlay('Airhockey', '', true);
      else if (over) overlay(mode === 1 ? (sc[0] > sc[1] ? `Du vann ${sc[0]}–${sc[1]}! 🏆` : `Glimt vann ${sc[1]}–${sc[0]}`) : `${sc[0] > sc[1] ? 'Vänster' : 'Höger'} vann ${Math.max(...sc)}–${Math.min(...sc)}!`,
        (mode === 1 && sc[0] > sc[1] ? `${streak} ${streak === 1 ? 'vinst' : 'vinster'} i rad · ` : '') + 'Mellanslag eller klick för en ny match');
      else if (pause > 0 && msg) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.round(H * 0.12)}px system-ui`; g.fillStyle = '#fff'; g.fillText(msg, CX, CY); }
    }
    function overlay(t, s, menu) {
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 20px system-ui'; g.fillText(t, CX, menu ? H * 0.26 : CY - 8);
      if (!menu) { g.font = '500 12px system-ui'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(s, CX, CY + 16); return; }
      const bw = Math.min(W * 0.36, 230), bh = Math.min(H * 0.34, 64), y = H * 0.42;
      [[CX - bw - 10, '1 spelare', 'Du mot Glimt · mus eller WASD', A], [CX + 10, '2 spelare', 'WASD mot pilarna', '#ff5d73']].forEach(([x, a, b, c]) => {
        g.fillStyle = 'rgba(255,255,255,.08)'; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(x, y, bw, bh, 12) : g.rect(x, y, bw, bh); g.fill(); g.stroke();
        g.fillStyle = '#fff'; g.font = '800 14px system-ui'; g.fillText(a, x + bw / 2, y + bh * 0.38); g.font = '500 11px system-ui'; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText(b, x + bw / 2, y + bh * 0.72);
      });
      g.font = '500 11px system-ui'; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(`Klicka eller tryck 1 / 2 · först till ${WIN} · rekord ${+(localStorage.getItem('best-air') || 0)} vinster i rad`, CX, Math.min(H - 12, y + bh + 18));
    }
    const tick = t => {
      raf = requestAnimationFrame(tick); const dt = Math.min(2, last ? (t - last) / 16.67 : 1); last = t;
      if (mode && !over) { if (pause > 0) pause -= dt; else { msg = ''; physics(dt); } }
      trail.push({ x: puck.x, y: puck.y }); if (trail.length > 8) trail.shift();
      draw();
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); cv.removeEventListener('mousemove', onMove); cv.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey, true); document.removeEventListener('keyup', onKey, true); };
  }
  window.ISLAND_GAMES3 = { airhockey };
})();
