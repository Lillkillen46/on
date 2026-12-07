// Tomtejakten: eget labyrintspel. Du = statusringen. Jagare = tre ansikten med tomteluva och röda ögon.
(() => {
  const MAP = [
    "###########################",
    "#o.....#...........#.....o#",
    "#.###.##.####.####.##.###.#",
    "#.#..........#..........#.#",
    "#.#.##.###.#.#.#.###.##.#.#",
    "#......#.....#.....#......#",
    "###.##.#.###...###.#.##.###",
    "   .#.......#.#.......#.   ",
    "###.#.######.#.######.#.###",
    "#............#............#",
    "#.###.##.###...###.##.###.#",
    "#o...........#...........o#",
    "###########################"];
  const COLS = MAP[0].length, ROWS = MAP.length;
  const faces = [0, 1, 2].map(i => { const im = new Image(); im.src = (window.JAKT_FACES && window.JAKT_FACES[i]) || `assets/face${i}.png`; return im; });
  const DIRS = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }, OPP = { l: 'r', r: 'l', u: 'd', d: 'u' };

  function run(cv, ctx, api) {
    const g = cv.getContext('2d'); let T, OX, OY;
    const fit = () => { T = Math.floor(Math.min(cv.width / COLS, (cv.height - 4) / ROWS)); OX = Math.floor((cv.width - COLS * T) / 2); OY = Math.floor((cv.height - ROWS * T) / 2); };
    fit();
    const wall = (x, y) => { if (y < 0 || y >= ROWS) return true; x = (x + COLS) % COLS; return MAP[y][x] === '#'; };
    let pellets, level = 1, lives = 3, score = 0, over = false, paused = false, scaredT = 0, combo = 0, readyT = 0;
    const player = { x: 13, y: 10, dir: 'l', want: 'l', sp: 6.2 };
    const START = [{ x: 12, y: 6 }, { x: 13, y: 6 }, { x: 14, y: 6 }];
    let ghosts;
    function resetPellets() { pellets = new Map(); MAP.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.' || c === 'o') pellets.set(x + ',' + y, c === 'o' ? 2 : 1); })); pellets.delete('13,10'); }
    function resetPos() {
      Object.assign(player, { x: 13, y: 10, dir: 'l', want: 'l' });
      ghosts = START.map((s, i) => ({ x: s.x, y: s.y, dir: 'u', home: { ...s }, i, state: 'wait', wait: 1.2 + i * 2.2, sp: 4.6 + level * 0.35 }));
      scaredT = 0; readyT = 1.6;
    }
    resetPellets(); resetPos();
    const canGo = (e, d) => { const [dx, dy] = DIRS[d]; return !wall(Math.round(e.x) + dx, Math.round(e.y) + dy); };
    const atCenter = e => Math.abs(e.x - Math.round(e.x)) < 0.06 && Math.abs(e.y - Math.round(e.y)) < 0.06;
    function step(e, sp, dt, choose) {
      let left = sp * dt, guard = 0;
      while (left > 1e-6 && guard++ < 8) {
        const [dx, dy] = DIRS[e.dir];
        // nästa rutmitt i färdriktningen
        const tx = dx > 0 ? Math.ceil(e.x - 1e-9) : dx < 0 ? Math.floor(e.x + 1e-9) : e.x;
        const ty = dy > 0 ? Math.ceil(e.y - 1e-9) : dy < 0 ? Math.floor(e.y + 1e-9) : e.y;
        const d = Math.abs(tx - e.x) + Math.abs(ty - e.y);
        if (d > 1e-6) { const m = Math.min(left, d); e.x += dx * m; e.y += dy * m; left -= m; continue; }
        e.x = Math.round(e.x); e.y = Math.round(e.y);
        if (e.x < 0) e.x += COLS; if (e.x >= COLS) e.x -= COLS;
        choose(e);
        if (!canGo(e, e.dir)) return;
        const m = Math.min(left, 0.5); e.x += DIRS[e.dir][0] * m; e.y += DIRS[e.dir][1] * m; left -= m;
      }
      if (e.x < -0.5) e.x += COLS; if (e.x > COLS - 0.5) e.x -= COLS;
    }
    function choosePlayer(p) { if (canGo(p, p.want)) p.dir = p.want; }
    function chooseGhost(h) {
      const opts = Object.keys(DIRS).filter(d => d !== OPP[h.dir] && canGo(h, d)); if (!opts.length) { h.dir = OPP[h.dir]; return; }
      let tx, ty;
      if (h.state === 'eaten') { tx = h.home.x; ty = h.home.y; }
      else if (h.state === 'scared') { const best = opts.map(d => ({ d, v: Math.hypot(h.x + DIRS[d][0] - player.x, h.y + DIRS[d][1] - player.y) + Math.random() * 2 })).sort((a, b) => b.v - a.v); h.dir = best[0].d; return; }
      else if (h.i === 0) { tx = player.x; ty = player.y; }
      else if (h.i === 1) { tx = player.x + DIRS[player.dir][0] * 4; ty = player.y + DIRS[player.dir][1] * 4; }
      else { const d = Math.hypot(h.x - player.x, h.y - player.y); if (d > 6) { tx = player.x; ty = player.y; } else { tx = 1; ty = ROWS - 2; } }
      if (Math.random() < 0.12) { h.dir = opts[(Math.random() * opts.length) | 0]; return; }
      h.dir = opts.map(d => ({ d, v: Math.hypot(h.x + DIRS[d][0] - tx, h.y + DIRS[d][1] - ty) })).sort((a, b) => a.v - b.v)[0].d;
    }
    const keyMap = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd' };
    const onKey = e => { const k = e.key.toLowerCase(); if (keyMap[k]) { e.preventDefault(); player.want = keyMap[k]; if (OPP[player.dir] === player.want) player.dir = player.want; }
      if (k === ' ' || k === 'enter') { e.preventDefault(); if (over) { level = 1; lives = 3; score = 0; over = false; resetPellets(); resetPos(); api.score(0); } else paused = !paused; }
      if (k === 'p') paused = !paused; };
    let last = 0, raf = 0, flash = 0;
    function frame(t) {
      raf = requestAnimationFrame(frame); const dt = Math.min(0.05, last ? (t - last) / 1000 : 0); last = t; flash += dt;
      if (!over && !paused) {
        if (readyT > 0) readyT -= dt;
        else {
          step(player, player.sp, dt, choosePlayer);
          const key = Math.round(player.x) + ',' + Math.round(player.y), pv = pellets.get(key);
          if (pv) { pellets.delete(key); score += pv === 2 ? 50 : 10; if (pv === 2) { scaredT = Math.max(4, 8 - level); combo = 0; ghosts.forEach(h => { if (h.state === 'chase') { h.state = 'scared'; h.dir = OPP[h.dir]; } }); } api.score(score); }
          if (scaredT > 0) { scaredT -= dt; if (scaredT <= 0) ghosts.forEach(h => { if (h.state === 'scared') h.state = 'chase'; }); }
          for (const h of ghosts) {
            if (h.state === 'wait') { h.wait -= dt; h.y = h.home.y + Math.sin(t / 200 + h.i) * 0.15; if (h.wait <= 0) { h.state = 'chase'; h.y = h.home.y; h.dir = h.i === 1 ? 'l' : 'r'; } continue; }
            const sp = h.state === 'eaten' ? 11 : h.state === 'scared' ? h.sp * 0.55 : h.sp;
            step(h, sp, dt, chooseGhost);
            if (h.state === 'eaten' && Math.round(h.x) === h.home.x && Math.round(h.y) === h.home.y) { h.state = 'chase'; }
            if (Math.hypot(h.x - player.x, h.y - player.y) < 0.65) {
              if (h.state === 'scared') { h.state = 'eaten'; combo++; score += 200 * 2 ** (combo - 1); api.score(score); api.event?.('jaktcombo', combo); }
              else if (h.state === 'chase') { lives--; if (lives <= 0) { over = true; api.end(score); } else resetPos(); break; }
            }
          }
          if (!pellets.size) { level++; api.event?.('jaktlevel', level); resetPellets(); resetPos(); }
        }
      }
      draw(t);
    }
    function draw(t) {
      g.clearRect(0, 0, cv.width, cv.height);
      const A = api.accent();
      // väggar
      g.save(); g.shadowColor = A; g.shadowBlur = 8; g.strokeStyle = A; g.lineWidth = Math.max(2, T * 0.14); g.lineCap = 'round';
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (MAP[y][x] === '#') {
        const px = OX + x * T + T / 2, py = OY + y * T + T / 2;
        if (wall(x + 1, y) && x + 1 < COLS) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + T, py); g.stroke(); }
        if (y + 1 < ROWS && MAP[y + 1][x] === '#') { g.beginPath(); g.moveTo(px, py); g.lineTo(px, py + T); g.stroke(); }
        g.beginPath(); g.arc(px, py, g.lineWidth / 2, 0, 7); g.fillStyle = A; g.fill();
      }
      g.restore();
      // ljuspunkter och pepparkakor
      for (const [k, v] of pellets) { const [x, y] = k.split(',').map(Number), px = OX + x * T + T / 2, py = OY + y * T + T / 2;
        if (v === 1) { g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(px, py, Math.max(1.6, T * 0.09), 0, 7); g.fill(); }
        else { const r = T * 0.32 * (1 + Math.sin(t / 180) * 0.08); g.fillStyle = '#b5652b'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.55 : r; g.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.arc(px, py, r * 0.35, 0, 7); g.stroke(); }
      }
      // spelaren: lysande ring som "pulserar"
      { const px = OX + player.x * T + T / 2, py = OY + player.y * T + T / 2, r = T * 0.36;
        g.save(); g.shadowColor = '#ffd84d'; g.shadowBlur = 14; g.strokeStyle = '#ffd84d'; g.lineWidth = Math.max(2.5, T * 0.16);
        const open = 0.25 + Math.abs(Math.sin(t / 90)) * 0.35, ang = { r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 }[player.dir];
        g.beginPath(); g.arc(px, py, r, ang + open, ang + Math.PI * 2 - open); g.stroke(); g.restore(); }
      // jagarna
      for (const h of ghosts) {
        const px = OX + h.x * T + T / 2, py = OY + h.y * T + T / 2, r = T * 0.48;
        if (h.state !== 'eaten') {
          g.save(); g.beginPath(); g.arc(px, py, r, 0, 7); g.closePath(); g.clip();
          if (faces[h.i].complete && faces[h.i].naturalWidth) g.drawImage(faces[h.i], px - r, py - r, r * 2, r * 2); else { g.fillStyle = '#c33'; g.fillRect(px - r, py - r, r * 2, r * 2); }
          if (h.state === 'scared') { const blink = scaredT < 2 && Math.floor(flash * 6) % 2; g.fillStyle = blink ? 'rgba(255,255,255,.55)' : 'rgba(40,90,255,.55)'; g.fillRect(px - r, py - r, r * 2, r * 2); }
          g.restore();
          g.strokeStyle = h.state === 'scared' ? '#6ea0ff' : '#ff3b3b'; g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, r, 0, 7); g.stroke();
        }
        drawHat(px, py - r * 0.55, r, h.state === 'eaten' ? 0.5 : 1);
      }
      if (readyT > 0 && !over) label('Redo?', 'Pilar / WASD');
      if (paused) label('Paus', 'Mellanslag för att fortsätta');
      if (over) label('Fångad! ' + score + ' poäng', 'Mellanslag för att spela igen');
      // liv och nivå
      g.fillStyle = '#ffd84d'; for (let i = 0; i < lives; i++) { g.beginPath(); g.arc(cv.width - 14 - i * 16, cv.height - 10, 4.5, 0, 7); g.fill(); }
      g.fillStyle = '#9a9aa6'; g.font = '700 10px monospace'; g.textAlign = 'left'; g.fillText('NIVÅ ' + level, 8, cv.height - 6);
    }
    function drawHat(x, y, r, alpha) {
      g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(-0.28);
      const w = r * 1.5, h = r * 1.15;
      g.fillStyle = '#d6202a'; g.beginPath(); g.moveTo(-w / 2, 0); g.quadraticCurveTo(-w * 0.05, -h * 0.9, w * 0.55, -h * 0.75); g.quadraticCurveTo(w * 0.2, -h * 0.35, w / 2, 0); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, w * 0.58, r * 0.2, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(w * 0.58, -h * 0.75, r * 0.2, 0, 7); g.fill();
      g.restore();
    }
    function label(a, b) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, cv.height / 2 - 26, cv.width, 46); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 18px system-ui'; g.fillText(a, cv.width / 2, cv.height / 2 - 4); g.font = '500 11px system-ui'; g.fillStyle = '#bbb'; g.fillText(b, cv.width / 2, cv.height / 2 + 13); }
    document.addEventListener('keydown', onKey, true);
    // svep/klick: styr mot klickad sida
    cv.addEventListener('mousedown', e => { const r = cv.getBoundingClientRect(), mx = e.clientX - r.left - (OX + player.x * T + T / 2), my = e.clientY - r.top - (OY + player.y * T + T / 2); player.want = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'r' : 'l') : (my > 0 ? 'd' : 'u'); cv.focus(); });
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey, true); };
  }
  window.ISLAND_JAKT = { run };
})();
