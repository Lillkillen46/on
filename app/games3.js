// Pingis: klassiskt retrotennis i svartvitt. Du mot Glimt (W/S, pilarna eller musen) eller två spelare (W/S mot ↑/↓). Först till 11.
(() => {
  // siffror som klossar, 3×5 rutor (som de gamla arkadspelen)
  const FONT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
  function pingis(cv, api) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, WIN = 11;
    const U = Math.max(3, Math.round(H / 64)), PH = U * 9, PW = U * 1.6, BS = U * 1.6, PX = Math.round(W * 0.09);
    let mode = null, sc = [0, 0], over = false, serveT = 0, server = 0, raf = 0, last = 0;
    let streak = +(localStorage.getItem('pingis-streak') || 0);
    const p = [{ y: H / 2, vy: 0 }, { y: H / 2, vy: 0 }], ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, live: false };
    let mouseY = null, aiErr = 0;
    const keys = new Set();
    api.score(streak);

    function serve() { ball.x = W / 2; ball.y = H * (0.25 + Math.random() * 0.5); ball.live = false; serveT = 45; }
    function launch() { const sp = H * 0.012, a = (Math.random() - 0.5) * 0.8; ball.vx = (server === 0 ? -1 : 1) * sp * Math.cos(a); ball.vy = sp * Math.sin(a); ball.live = true; aiErr = (Math.random() - 0.5) * PH * 0.9; }
    function newMatch(m) { mode = m; sc = [0, 0]; over = false; p[0].y = p[1].y = H / 2; server = Math.random() < 0.5 ? 0 : 1; serve(); }

    const onMove = e => { const r = cv.getBoundingClientRect(); mouseY = (e.clientY - r.top) * H / r.height; };
    const onDown = e => { cv.focus({ preventScroll: true }); if (!mode) { const r = cv.getBoundingClientRect(); newMatch((e.clientX - r.left) / r.width < 0.5 ? 1 : 2); } else if (over) newMatch(mode); };
    const onKey = e => {
      const k = e.key.toLowerCase();
      if (e.type === 'keydown') {
        if (!mode && (k === '1' || k === '2')) { newMatch(+k); return e.preventDefault(); }
        if ((k === ' ' || k === 'enter') && over) { newMatch(mode); return e.preventDefault(); }
        if (k === 'escape' && mode) { mode = null; return e.preventDefault(); }
      }
      if (['w', 's', 'arrowup', 'arrowdown'].includes(k)) { e.preventDefault(); if (e.type === 'keydown') { keys.add(k); if (mode === 1) mouseY = null; } else keys.delete(k); }
    };
    cv.addEventListener('mousemove', onMove); cv.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true); document.addEventListener('keyup', onKey, true);

    const clampP = q => { q.y = Math.max(PH / 2, Math.min(H - PH / 2, q.y)); };
    function movePaddle(q, up, down, dt, sp) { const oy = q.y; q.y += ((down ? 1 : 0) - (up ? 1 : 0)) * sp * dt; clampP(q); q.vy = (q.y - oy) / dt; }
    function step(dt) {
      const sp = H * 0.022;
      if (mode === 1) {
        if (mouseY != null) { const oy = p[0].y; p[0].y += Math.max(-sp * 1.6 * dt, Math.min(sp * 1.6 * dt, mouseY - p[0].y)); clampP(p[0]); p[0].vy = (p[0].y - oy) / dt; }
        else movePaddle(p[0], keys.has('w') || keys.has('arrowup'), keys.has('s') || keys.has('arrowdown'), dt, sp);
        // Glimt följer bollen, med lite slarv och en hastighetsgräns som höjs när du vinner i rad
        const ty = ball.vx > 0 ? ball.y + aiErr * (1 - Math.min(1, streak * 0.08)) : H / 2, aiSp = sp * (0.55 + Math.min(streak, 10) * 0.05), oy = p[1].y;
        p[1].y += Math.max(-aiSp * dt, Math.min(aiSp * dt, ty - p[1].y)); clampP(p[1]); p[1].vy = (p[1].y - oy) / dt;
      } else {
        movePaddle(p[0], keys.has('w'), keys.has('s'), dt, sp);
        movePaddle(p[1], keys.has('arrowup'), keys.has('arrowdown'), dt, sp);
      }
      if (!ball.live) { serveT -= dt; if (serveT <= 0) launch(); return; }
      const n = 4;
      for (let i = 0; i < n; i++) {
        const f = dt / n; ball.x += ball.vx * f; ball.y += ball.vy * f;
        if (ball.y < BS / 2) { ball.y = BS / 2; ball.vy = Math.abs(ball.vy); }
        if (ball.y > H - BS / 2) { ball.y = H - BS / 2; ball.vy = -Math.abs(ball.vy); }
        for (const side of [0, 1]) {
          const px = side === 0 ? PX : W - PX, q = p[side], dir = side === 0 ? -1 : 1;
          if (Math.sign(ball.vx) !== dir) continue;
          const face = px - dir * PW / 2;
          if (Math.abs(ball.x - face) <= BS / 2 + Math.abs(ball.vx * f) && Math.abs(ball.y - q.y) <= PH / 2 + BS / 2) {
            const rel = (ball.y - q.y) / (PH / 2 + BS / 2), ang = rel * 1.0, speed = Math.min(H * 0.035, Math.hypot(ball.vx, ball.vy) * 1.06);
            ball.vx = -dir * speed * Math.cos(ang); ball.vy = speed * Math.sin(ang) + q.vy * 0.15; ball.x = face - dir * (BS / 2 + 0.5);
            if (side === 0) aiErr = (Math.random() - 0.5) * PH * 0.9;
          }
        }
        if (ball.x < -BS) return point(1);
        if (ball.x > W + BS) return point(0);
      }
    }
    function point(who) {
      sc[who]++; server = who === 0 ? 1 : 0;
      if (sc[who] >= WIN) {
        over = true;
        if (mode === 1) { if (who === 0) { streak++; api.event('pingiswin', streak); } else streak = 0; try { localStorage.setItem('pingis-streak', streak); } catch {} api.score(streak); }
      }
      serve();
    }

    function digits(n, cx, y, u) {
      const s = String(n).padStart(2, '0'), cw = u * 3, gap = u;
      const total = s.length * cw + (s.length - 1) * gap; let x = Math.round(cx - total / 2); y = Math.round(y);
      for (const ch of s) { const f = FONT[+ch]; for (let i = 0; i < 15; i++) if (f[i] === '1') g.fillRect(x + (i % 3) * u, y + Math.floor(i / 3) * u, u, u); x += cw + gap; }
    }
    function draw() {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff';
      const dash = U * 2; for (let y = U; y < H; y += dash * 2) g.fillRect(W / 2 - U / 4, y, Math.max(1, U / 2), dash);
      const du = Math.max(3, Math.round(H / 26));
      digits(sc[0], W / 2 - W * 0.13, U * 3, du); digits(sc[1], W / 2 + W * 0.13, U * 3, du);
      g.fillRect(PX - PW / 2, p[0].y - PH / 2, PW, PH); g.fillRect(W - PX - PW / 2, p[1].y - PH / 2, PW, PH);
      if (mode && !over && (ball.live || Math.floor(serveT / 8) % 2 === 0)) g.fillRect(ball.x - BS / 2, ball.y - BS / 2, BS, BS);
      if (!mode) overlay('PINGIS', ['1  SPELARE  MOT  GLIMT   (W/S, PILAR ELLER MUS)', '2  SPELARE   (W/S  MOT  ↑/↓)', '', `KLICKA VÄNSTER/HÖGER ELLER TRYCK 1/2 · FÖRST TILL ${WIN}`, `REKORD: ${+(localStorage.getItem('best-pingis') || 0)} VINSTER I RAD`]);
      else if (over) overlay(mode === 1 ? (sc[0] > sc[1] ? 'DU VANN!' : 'GLIMT VANN') : (sc[0] > sc[1] ? 'VÄNSTER VANN' : 'HÖGER VANN'),
        [`${sc[0]} – ${sc[1]}`, ...(mode === 1 && sc[0] > sc[1] ? [`${streak} ${streak === 1 ? 'VINST' : 'VINSTER'} I RAD`] : []), '', 'MELLANSLAG ELLER KLICK FÖR NY MATCH']);
    }
    function overlay(title, lines) {
      g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(0, H * 0.22, W, H * 0.62); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${Math.round(H * 0.09)}px ui-monospace, Consolas, monospace`; g.fillText(title, W / 2, H * 0.33);
      g.font = `600 ${Math.max(10, Math.round(H * 0.04))}px ui-monospace, Consolas, monospace`;
      lines.forEach((l, i) => g.fillText(l, W / 2, H * 0.45 + i * H * 0.065));
    }
    const tick = t => {
      raf = requestAnimationFrame(tick); const dt = Math.min(2, last ? (t - last) / 16.67 : 1); last = t;
      if (mode && !over) step(dt);
      draw();
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); cv.removeEventListener('mousemove', onMove); cv.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey, true); document.removeEventListener('keyup', onKey, true); };
  }
  window.ISLAND_GAMES3 = { pingis };
})();
