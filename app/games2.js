// Fler spel i ön: Blockfall (fallande block), 2048 och Minröj. Egen design.
(() => {
  const label = (g, cv, a, b) => { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, cv.height / 2 - 26, cv.width, 46); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 18px system-ui'; g.fillText(a, cv.width / 2, cv.height / 2 - 4); g.font = '500 11px system-ui'; g.fillStyle = '#bbb'; g.fillText(b, cv.width / 2, cv.height / 2 + 13); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };

  // ---------------- Blockfall ----------------
  function blockfall(cv, api) {
    const g = cv.getContext('2d'), C = 10, R = 20;
    const SH = { I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]] };
    const COL = { I: '#66d9e8', O: '#ffd43b', T: '#b197fc', S: '#69db7c', Z: '#ff6b81', J: '#4dabf7', L: '#ffa94d' };
    let board, cur, nxt, bag = [], score, lines, level, over, paused, dropT, lastT = 0, lock = 0;
    const draw7 = () => { if (!bag.length) bag = Object.keys(SH).sort(() => Math.random() - 0.5); return bag.pop(); };
    const piece = k => ({ k, c: SH[k].map(p => [...p]), x: 3, y: k === 'I' ? -1 : 0 });
    const cells = p => p.c.map(([x, y]) => [x + p.x, y + p.y]);
    const fits = p => cells(p).every(([x, y]) => x >= 0 && x < C && y < R && (y < 0 || !board[y][x]));
    const rotate = p => { if (p.k === 'O') return p; const cx = p.k === 'I' ? 1.5 : 1, cy = p.k === 'I' ? 1.5 : 1; return { ...p, c: p.c.map(([x, y]) => [Math.round(cx - (y - cy)), Math.round(cy + (x - cx))]) }; };
    function reset() { board = Array.from({ length: R }, () => Array(C).fill(null)); score = 0; lines = 0; level = 1; over = false; paused = false; cur = piece(draw7()); nxt = draw7(); dropT = 0; api.score(0); }
    function lockPiece() {
      for (const [x, y] of cells(cur)) { if (y < 0) { over = true; api.end(score); return; } board[y][x] = cur.k; }
      let n = 0; for (let y = R - 1; y >= 0; y--) if (board[y].every(Boolean)) { board.splice(y, 1); board.unshift(Array(C).fill(null)); n++; y++; }
      if (n) { lines += n; score += [0, 100, 300, 500, 800][n] * level; level = 1 + Math.floor(lines / 10); api.score(score); api.event?.('lines', n); }
      cur = piece(nxt); nxt = draw7(); if (!fits(cur)) { over = true; api.end(score); }
    }
    const move = (dx, dy) => { const p = { ...cur, x: cur.x + dx, y: cur.y + dy }; if (fits(p)) { cur = p; return true; } return false; };
    const onKey = e => { const k = e.key.toLowerCase(); if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'a', 'd', 'w', 's', 'p', 'enter'].includes(k)) e.preventDefault(); else return;
      if (over) { if (k === ' ' || k === 'enter') reset(); return; } if (k === 'p' || k === 'enter') { paused = !paused; return; } if (paused) return;
      if (k === 'arrowleft' || k === 'a') move(-1, 0); if (k === 'arrowright' || k === 'd') move(1, 0);
      if (k === 'arrowdown' || k === 's') { if (move(0, 1)) score += 1; }
      if (k === 'arrowup' || k === 'w') { const r = rotate(cur); for (const kick of [0, -1, 1, -2, 2]) { const p = { ...r, x: r.x + kick }; if (fits(p)) { cur = p; break; } } }
      if (k === ' ') { let d = 0; while (move(0, 1)) d++; score += d * 2; api.score(score); lockPiece(); } };
    reset(); document.addEventListener('keydown', onKey, true);
    let raf = 0;
    const frame = t => { raf = requestAnimationFrame(frame); const dt = lastT ? t - lastT : 0; lastT = t;
      if (!over && !paused) { dropT += dt; const iv = Math.max(80, 700 - (level - 1) * 60); if (dropT > iv) { dropT = 0; if (!move(0, 1)) lockPiece(); } }
      const S = Math.floor(Math.min((cv.height - 10) / R, (cv.width * 0.6) / C)), W = S * C, H = S * R, ox = Math.floor((cv.width - W) / 2) - S * 2, oy = Math.floor((cv.height - H) / 2);
      g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(255,255,255,.04)'; rr(g, ox - 3, oy - 3, W + 6, H + 6, 8); g.fill();
      const cell = (x, y, k, a = 1) => { g.globalAlpha = a; g.fillStyle = COL[k]; rr(g, ox + x * S + 1, oy + y * S + 1, S - 2, S - 2, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(ox + x * S + 3, oy + y * S + 3, S - 8, 2); g.globalAlpha = 1; };
      board.forEach((row, y) => row.forEach((k, x) => k && cell(x, y, k)));
      if (!over) { let gy = 0; while (fits({ ...cur, y: cur.y + gy + 1 })) gy++; for (const [x, y] of cells({ ...cur, y: cur.y + gy })) if (y >= 0) cell(x, y, cur.k, 0.18); for (const [x, y] of cells(cur)) if (y >= 0) cell(x, y, cur.k); }
      const px = ox + W + S * 1.5; g.fillStyle = '#9a9aa6'; g.font = '700 10px monospace'; g.textAlign = 'left'; g.fillText('NÄSTA', px, oy + 12);
      SH[nxt].forEach(([x, y]) => { g.fillStyle = COL[nxt]; rr(g, px + x * S * 0.7, oy + 22 + y * S * 0.7, S * 0.7 - 2, S * 0.7 - 2, 3); g.fill(); });
      g.fillStyle = '#9a9aa6'; g.fillText('RADER ' + lines, px, oy + 22 + S * 2.4); g.fillText('NIVÅ ' + level, px, oy + 36 + S * 2.4);
      g.fillText('← → flytta  ↑ vrid', px, oy + H - 30); g.fillText('↓ snabbt  mellanslag släpp', px, oy + H - 16); g.fillText('P paus', px, oy + H - 2);
      if (over) label(g, cv, 'Slut! ' + score + ' poäng', 'Mellanslag för att spela igen'); else if (paused) label(g, cv, 'Paus', 'P för att fortsätta');
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey, true); };
  }

  // ---------------- 2048 ----------------
  function g2048(cv, api) {
    const g = cv.getContext('2d'), N = 4; let grid, score, over, won, anim = [];
    const TC = { 2: '#3a3a46', 4: '#4a4458', 8: '#d4733a', 16: '#e0457b', 32: '#c2255c', 64: '#ff6b81', 128: '#ffd43b', 256: '#fcc419', 512: '#69db7c', 1024: '#4dabf7', 2048: '#b197fc' };
    const empty = () => { const e = []; grid.forEach((r, y) => r.forEach((v, x) => !v && e.push([x, y]))); return e; };
    const add = () => { const e = empty(); if (!e.length) return; const [x, y] = e[(Math.random() * e.length) | 0]; grid[y][x] = Math.random() < 0.9 ? 2 : 4; anim.push({ x, y, t: 0 }); };
    function reset() { grid = Array.from({ length: N }, () => Array(N).fill(0)); score = 0; over = false; won = false; add(); add(); api.score(0); }
    function slide(dir) {
      let moved = false; const get = (i, j) => dir === 'l' ? [j, i] : dir === 'r' ? [N - 1 - j, i] : dir === 'u' ? [i, j] : [i, N - 1 - j];
      for (let i = 0; i < N; i++) {
        const line = []; for (let j = 0; j < N; j++) { const [x, y] = get(i, j); if (grid[y][x]) line.push(grid[y][x]); }
        const out = []; for (let k = 0; k < line.length; k++) { if (line[k] === line[k + 1]) { out.push(line[k] * 2); score += line[k] * 2; if (line[k] * 2 === 2048) won = true; api.event?.('tile', line[k] * 2); k++; } else out.push(line[k]); }
        for (let j = 0; j < N; j++) { const [x, y] = get(i, j), v = out[j] || 0; if (grid[y][x] !== v) { moved = true; grid[y][x] = v; } }
      }
      if (moved) { add(); api.score(score); if (!empty().length && !canMove()) { over = true; api.end(score); } }
    }
    const canMove = () => grid.some((r, y) => r.some((v, x) => !v || (x < N - 1 && r[x + 1] === v) || (y < N - 1 && grid[y + 1][x] === v)));
    const onKey = e => { const m = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd' }[e.key.toLowerCase()];
      if (m) { e.preventDefault(); if (!over) slide(m); } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (over) reset(); } };
    reset(); document.addEventListener('keydown', onKey, true);
    let raf = 0, sx = 0, sy = 0;
    cv.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
    cv.addEventListener('pointerup', e => { const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 25 || over) return; slide(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u')); });
    const frame = () => { raf = requestAnimationFrame(frame);
      const S = Math.floor(Math.min(cv.height - 16, cv.width) / N), W = S * N, ox = (cv.width - W) / 2, oy = (cv.height - W) / 2;
      g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(255,255,255,.04)'; rr(g, ox - 6, oy - 6, W + 12, W + 12, 14); g.fill();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = grid[y][x]; const a = anim.find(q => q.x === x && q.y === y); const sc = a ? Math.min(1, 0.5 + a.t) : 1;
        const cx = ox + x * S + S / 2, cy = oy + y * S + S / 2, s = (S - 10) * sc;
        g.fillStyle = v ? (TC[v] || '#e64980') : 'rgba(255,255,255,.05)'; rr(g, cx - s / 2, cy - s / 2, s, s, 10); g.fill();
        if (v) { g.fillStyle = '#fff'; g.font = `800 ${Math.round(S * (v >= 1000 ? 0.26 : v >= 100 ? 0.32 : 0.38))}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, cx, cy + 1); g.textBaseline = 'alphabetic'; } }
      anim.forEach(a => a.t += 0.08); anim = anim.filter(a => a.t < 0.6);
      g.fillStyle = '#9a9aa6'; g.font = '700 10px monospace'; g.textAlign = 'left'; g.fillText('PILAR ELLER SVEP', 8, cv.height - 6);
      if (over) label(g, cv, 'Inga drag kvar · ' + score, 'Mellanslag för att spela igen'); else if (won) { g.fillStyle = '#ffd43b'; g.font = '800 12px system-ui'; g.textAlign = 'right'; g.fillText('2048! Fortsätt gärna', cv.width - 10, cv.height - 6); }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey, true); };
  }

  // ---------------- Minröj ----------------
  function mines(cv, api) {
    const g = cv.getContext('2d');
    const S0 = 26, COLS = Math.max(9, Math.min(24, Math.floor((cv.width - 20) / S0))), ROWS = Math.max(6, Math.min(14, Math.floor((cv.height - 30) / S0))), MINES = Math.round(COLS * ROWS * 0.15);
    let cells, started, over, win, t0, tEnd, flags;
    function reset() { cells = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ m: false, o: false, f: false, n: 0 }))); started = false; over = false; win = false; t0 = 0; tEnd = 0; flags = 0; api.score(0); }
    const nb = (x, y) => { const r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS) r.push([nx, ny]); } return r; };
    function plant(sx, sy) { let n = 0; while (n < MINES) { const x = (Math.random() * COLS) | 0, y = (Math.random() * ROWS) | 0; if (cells[y][x].m || (Math.abs(x - sx) <= 1 && Math.abs(y - sy) <= 1)) continue; cells[y][x].m = true; n++; }
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) cells[y][x].n = nb(x, y).filter(([a, b]) => cells[b][a].m).length; }
    function open(x, y) { const c = cells[y][x]; if (c.o || c.f) return; c.o = true; if (c.m) { over = true; tEnd = Date.now(); cells.forEach(r => r.forEach(q => { if (q.m) q.o = true; })); api.end(0); return; }
      if (!c.n) nb(x, y).forEach(([a, b]) => open(a, b)); }
    function check() { if (!over && cells.every(r => r.every(c => c.m || c.o))) { over = win = true; tEnd = Date.now(); const s = Math.max(1, Math.round(10000 / Math.max(1, (tEnd - t0) / 1000))); api.score(s); api.end(s); api.event?.('mineswin', Math.round((tEnd - t0) / 1000)); } }
    reset();
    const geo = () => { const S = Math.floor(Math.min((cv.width - 20) / COLS, (cv.height - 26) / ROWS)); return { S, ox: Math.floor((cv.width - S * COLS) / 2), oy: Math.floor((cv.height - 18 - S * ROWS) / 2) + 2 }; };
    const at = e => { const r = cv.getBoundingClientRect(), { S, ox, oy } = geo(); const x = Math.floor((e.clientX - r.left - ox) / S), y = Math.floor((e.clientY - r.top - oy) / S); return x >= 0 && y >= 0 && x < COLS && y < ROWS ? [x, y] : null; };
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mousedown', e => { e.preventDefault(); if (over) { reset(); return; } const p = at(e); if (!p) return; const [x, y] = p, c = cells[y][x];
      if (e.button === 2) { if (!c.o) { c.f = !c.f; flags += c.f ? 1 : -1; } return; }
      if (!started) { started = true; t0 = Date.now(); plant(x, y); }
      if (c.o && c.n) { const f = nb(x, y).filter(([a, b]) => cells[b][a].f).length; if (f === c.n) nb(x, y).forEach(([a, b]) => open(a, b)); } else open(x, y);
      check(); });
    const onKey = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (over) reset(); } };
    document.addEventListener('keydown', onKey, true);
    const NC = ['', '#4dabf7', '#69db7c', '#ff6b81', '#b197fc', '#ffa94d', '#66d9e8', '#fff', '#adb5bd'];
    let raf = 0;
    const frame = () => { raf = requestAnimationFrame(frame); const { S, ox, oy } = geo(); g.clearRect(0, 0, cv.width, cv.height);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = cells[y][x], px = ox + x * S, py = oy + y * S;
        g.fillStyle = c.o ? (c.m ? '#c92a2a' : 'rgba(255,255,255,.05)') : 'rgba(255,255,255,.14)'; rr(g, px + 1, py + 1, S - 2, S - 2, 4); g.fill();
        g.textAlign = 'center'; g.textBaseline = 'middle';
        if (c.o && c.m) { g.fillStyle = '#fff'; g.beginPath(); g.arc(px + S / 2, py + S / 2, S * 0.22, 0, 7); g.fill(); }
        else if (c.o && c.n) { g.fillStyle = NC[c.n]; g.font = `800 ${Math.round(S * 0.5)}px system-ui`; g.fillText(c.n, px + S / 2, py + S / 2 + 1); }
        else if (c.f) { g.fillStyle = '#ff6b81'; g.font = `${Math.round(S * 0.55)}px system-ui`; g.fillText('⚑', px + S / 2, py + S / 2 + 1); }
        g.textBaseline = 'alphabetic'; }
      const secs = started ? Math.floor(((over ? tEnd : Date.now()) - t0) / 1000) : 0;
      g.fillStyle = '#9a9aa6'; g.font = '700 10px monospace'; g.textAlign = 'left'; g.fillText(`MINOR ${MINES - flags}   TID ${secs}s   VÄNSTER = ÖPPNA · HÖGER = FLAGGA`, 8, cv.height - 5);
      if (over) label(g, cv, win ? `Klart på ${secs} s!` : 'Pang! Du hittade en mina', 'Klicka eller mellanslag för en ny omgång');
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey, true); };
  }
  window.ISLAND_GAMES2 = { blockfall, g2048, mines };
})();
