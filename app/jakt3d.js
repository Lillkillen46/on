// Tomtejakten 3D: samma labyrint och samma jagare som Tomtejakten, men i förstapersonsvy (Three.js, laddas först när spelet startar).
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
  const DIRS = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }, OPP = { l: 'r', r: 'l', u: 'd', d: 'u' };
  const LEFT = { u: 'l', l: 'd', d: 'r', r: 'u' }, RIGHT = { u: 'r', r: 'd', d: 'l', l: 'u' };
  const YAW = { u: 0, l: Math.PI / 2, d: Math.PI, r: -Math.PI / 2 }; // kamerans riktning per rörelseriktning (−z = norr)

  let loading = null;
  const loadThree = () => loading || (loading = new Promise((res, rej) => { if (window.THREE) return res(); const s = document.createElement('script'); s.src = 'vendor/three.min.js'; s.onload = res; s.onerror = () => rej(new Error('Kunde inte ladda 3D-motorn')); document.head.appendChild(s); }));

  // runt ansikte med röd kant som textur
  function faceTexture(src, i) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.encoding = THREE.sRGBEncoding;
    const paint = img => { g.clearRect(0, 0, 256, 256); g.save(); g.beginPath(); g.arc(128, 128, 120, 0, 7); g.clip();
      if (img) g.drawImage(img, 0, 0, 256, 256); else { g.fillStyle = ['#c33', '#c63', '#a3c'][i]; g.fillRect(0, 0, 256, 256); } g.restore();
      g.lineWidth = 10; g.strokeStyle = '#ff3b3b'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.stroke(); T.needsUpdate = true; };
    paint(null); const im = new Image(); im.onload = () => paint(im); im.src = src; return T;
  }

  async function run(hud, api) {
    await loadThree();
    const lite = document.body.classList.contains('lite');
    const wrap = hud.parentElement, gl = document.createElement('canvas'); gl.className = 'j3d'; wrap.insertBefore(gl, hud); hud.classList.add('j3dhud');
    const H = hud.getContext('2d');
    const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: !lite, powerPreference: lite ? 'low-power' : 'high-performance' });
    renderer.setPixelRatio(lite ? 0.6 : Math.min(1.5, window.devicePixelRatio || 1));
    const scene = new THREE.Scene(), A = new THREE.Color(api.accent());
    scene.background = new THREE.Color(0x05050b); scene.fog = new THREE.Fog(0x05050b, 1.5, lite ? 8 : 12);
    const cam = new THREE.PerspectiveCamera(78, 1, 0.05, 40);
    scene.add(new THREE.HemisphereLight(0x8899ff, 0x221111, lite ? 0.8 : 0.45));
    const torch = new THREE.PointLight(0xffe2b0, lite ? 0.8 : 1.4, 7, 1.6); cam.add(torch); scene.add(cam);

    // golv och väggar
    const tex = (draw, rep) => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = lite ? 1 : 4; return t; };
    const acc = '#' + A.getHexString();
    // golv: mörka plattor med fogar
    const floorTex = tex(g => { g.fillStyle = '#16161f'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1c1c28'; g.fillRect(4, 4, 56, 56); g.fillRect(68, 68, 56, 56); g.fillStyle = '#191923'; g.fillRect(68, 4, 56, 56); g.fillRect(4, 68, 56, 56); }, [(COLS + 4) / 2, (ROWS + 4) / 2]);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(COLS + 4, ROWS + 4), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(COLS / 2 - 0.5, 0, ROWS / 2 - 0.5); scene.add(floor);
    const walls = []; MAP.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') walls.push([x, y]); }));
    // väggar: paneler med en tunn lysande list i temafärgen
    const wallTex = tex(g => { g.fillStyle = '#1d1d2e'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#262640'; g.fillRect(6, 6, 116, 50); g.fillRect(6, 64, 116, 58); g.fillStyle = 'rgba(255,255,255,.04)'; for (let y = 10; y < 120; y += 8) g.fillRect(10, y, 108, 1); g.fillStyle = acc; g.globalAlpha = .55; g.fillRect(0, 58, 128, 3); });
    const glowTex = tex(g => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = acc; g.fillRect(0, 58, 128, 3); });
    const wallMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.3, 1), new THREE.MeshStandardMaterial({ map: wallTex, emissive: 0xffffff, emissiveMap: glowTex, emissiveIntensity: 0.9, roughness: 0.7 }), walls.length);
    const M = new THREE.Matrix4(); walls.forEach(([x, y], i) => { M.makeTranslation(x, 0.65, y); wallMesh.setMatrixAt(i, M); }); scene.add(wallMesh);
    // lysande kant i ögonhöjd på väggarna
    const edge = new THREE.InstancedMesh(new THREE.BoxGeometry(1.002, 0.04, 1.002), new THREE.MeshBasicMaterial({ color: A }), walls.length);
    walls.forEach(([x, y], i) => { M.makeTranslation(x, 1.3, y); edge.setMatrixAt(i, M); }); scene.add(edge);

    // natthimmel: stjärnor, och snö som faller (inte i sparläge)
    { const n = 400, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * (COLS + 20) - 10; p[i * 3 + 1] = 6 + Math.random() * 6; p[i * 3 + 2] = Math.random() * (ROWS + 20) - 10; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, fog: false }))); }
    let snow = null;
    if (!lite) { const n = 500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * COLS; p[i * 3 + 1] = Math.random() * 4; p[i * 3 + 2] = Math.random() * ROWS; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.8 })); scene.add(snow); }
    // ljuspunkter och pepparkakor
    let pellets; const dotKeys = [], bigKeys = [];
    MAP.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') dotKeys.push([x, y]); if (c === 'o') bigKeys.push([x, y]); }));
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9b0 }), dotKeys.length);
    const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? 0.14 : 0.27; i ? starShape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : starShape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const bigs = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xb5652b, emissive: 0x5a2a08, roughness: 0.7 }), bigKeys.length);
    scene.add(dots, bigs);
    const Z = new THREE.Matrix4().makeScale(0, 0, 0);
    function resetPellets() {
      pellets = new Map(); dotKeys.forEach(([x, y], i) => { if (x === 13 && y === 10) { dots.setMatrixAt(i, Z); return; } pellets.set(x + ',' + y, { v: 1, i }); M.makeTranslation(x, 0.32, y); dots.setMatrixAt(i, M); });
      bigKeys.forEach(([x, y], i) => pellets.set(x + ',' + y, { v: 2, i })); dots.instanceMatrix.needsUpdate = true;
    }

    // jagarna: ansikte (alltid mot kameran) + tomteluva + rött sken
    const faceSrc = [0, 1, 2].map(i => (window.JAKT_FACES && window.JAKT_FACES[i]) || `assets/face${i}.png`);
    const ghosts3 = faceSrc.map((src, i) => {
      const grp = new THREE.Group();
      const mat = new THREE.SpriteMaterial({ map: faceTexture(src, i), fog: true, transparent: true, alphaTest: 0.4 }); const sp = new THREE.Sprite(mat); sp.scale.set(0.9, 0.9, 1); sp.position.y = 0.62; grp.add(sp);
      const hat = new THREE.Group(); hat.position.set(0, 1.02, 0); hat.rotation.z = -0.25;
      hat.add(new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.55, 16), new THREE.MeshStandardMaterial({ color: 0xd6202a, roughness: 0.8 }))); hat.children[0].position.y = 0.27;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.07, 8, 20), new THREE.MeshStandardMaterial({ color: 0xffffff })); band.rotation.x = Math.PI / 2; hat.add(band);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff })); pom.position.y = 0.57; hat.add(pom);
      grp.add(hat);
      const glow = new THREE.PointLight(0xff2020, lite ? 0 : 0.9, 3.2, 2); glow.position.y = 0.6; grp.add(glow);
      scene.add(grp); return { grp, mat, hat, glow };
    });

    const wall = (x, y) => { if (y < 0 || y >= ROWS) return true; x = (x + COLS) % COLS; return MAP[y][x] === '#'; };
    const canGo = (e, d) => { const [dx, dy] = DIRS[d]; return !wall(Math.round(e.x) + dx, Math.round(e.y) + dy); };
    let level = 1, lives = 3, score = 0, over = false, paused = false, scaredT = 0, combo = 0, readyT = 0, flash = 0, hurtT = 0;
    const player = { x: 13, y: 10, dir: 'l', want: 'l', sp: 3.2 }, START = [{ x: 12, y: 6 }, { x: 13, y: 6 }, { x: 14, y: 6 }];
    let ghosts, yaw = YAW.l;
    function resetPos() {
      Object.assign(player, { x: 13, y: 10, dir: 'l', want: 'l' }); yaw = YAW.l;
      ghosts = START.map((s, i) => ({ x: s.x, y: s.y, dir: 'u', home: { ...s }, i, state: 'wait', wait: 2 + i * 2.6, sp: Math.min(3.0, 2.5 + level * 0.1) })); scaredT = 0; readyT = 1.8;
    }
    function step(e, sp, dt, choose) {
      let left = sp * dt, guard = 0;
      while (left > 1e-6 && guard++ < 8) {
        const [dx, dy] = DIRS[e.dir];
        const tx = dx > 0 ? Math.ceil(e.x - 1e-9) : dx < 0 ? Math.floor(e.x + 1e-9) : e.x, ty = dy > 0 ? Math.ceil(e.y - 1e-9) : dy < 0 ? Math.floor(e.y + 1e-9) : e.y;
        const d = Math.abs(tx - e.x) + Math.abs(ty - e.y);
        if (d > 1e-6) { const m = Math.min(left, d); e.x += dx * m; e.y += dy * m; left -= m; continue; }
        e.x = Math.round(e.x); e.y = Math.round(e.y); if (e.x < 0) e.x += COLS; if (e.x >= COLS) e.x -= COLS;
        choose(e); if (!canGo(e, e.dir)) return;
        const m = Math.min(left, 0.5); e.x += DIRS[e.dir][0] * m; e.y += DIRS[e.dir][1] * m; left -= m;
      }
      if (e.x < -0.5) e.x += COLS; if (e.x > COLS - 0.5) e.x -= COLS;
    }
    // går den inte rakt fram svänger den själv runt hörn; i en T-korsning väntar den på dig
    const choosePlayer = p => { if (canGo(p, p.want)) { p.dir = p.want; return; } if (canGo(p, p.dir)) return;
      const opts = Object.keys(DIRS).filter(d => d !== OPP[p.dir] && canGo(p, d)); if (opts.length === 1) p.dir = p.want = opts[0]; };
    function chooseGhost(h) {
      const opts = Object.keys(DIRS).filter(d => d !== OPP[h.dir] && canGo(h, d)); if (!opts.length) { h.dir = OPP[h.dir]; return; }
      let tx, ty;
      if (h.state === 'eaten') { tx = h.home.x; ty = h.home.y; }
      else if (h.state === 'scared') { h.dir = opts.map(d => ({ d, v: Math.hypot(h.x + DIRS[d][0] - player.x, h.y + DIRS[d][1] - player.y) + Math.random() * 2 })).sort((a, b) => b.v - a.v)[0].d; return; }
      else if (h.i === 0) { tx = player.x; ty = player.y; }
      else if (h.i === 1) { tx = player.x + DIRS[player.dir][0] * 4; ty = player.y + DIRS[player.dir][1] * 4; }
      else { const d = Math.hypot(h.x - player.x, h.y - player.y); if (d > 6) { tx = player.x; ty = player.y; } else { tx = 1; ty = ROWS - 2; } }
      if (Math.random() < 0.15) { h.dir = opts[(Math.random() * opts.length) | 0]; return; }
      h.dir = opts.map(d => ({ d, v: Math.hypot(h.x + DIRS[d][0] - tx, h.y + DIRS[d][1] - ty) })).sort((a, b) => a.v - b.v)[0].d;
    }
    resetPellets(); resetPos();
    if (window.__J3D_TEST) window.__J3D_TEST = { player, ghosts: () => ghosts, setReady: v => { readyT = v; } };

    // styrning: vänster/höger svänger (vid nästa korsning), upp = rakt fram, ner = vänd
    const onKey = e => {
      const k = e.key.toLowerCase();
      if (['arrowleft', 'a'].includes(k)) { e.preventDefault(); player.want = LEFT[player.dir]; }
      else if (['arrowright', 'd'].includes(k)) { e.preventDefault(); player.want = RIGHT[player.dir]; }
      else if (['arrowup', 'w'].includes(k)) { e.preventDefault(); player.want = player.dir; }
      else if (['arrowdown', 's'].includes(k)) { e.preventDefault(); player.want = player.dir = OPP[player.dir]; }
      else if (k === ' ' || k === 'enter') { e.preventDefault(); if (over) { level = 1; lives = 3; score = 0; over = false; resetPellets(); resetPos(); api.score(0); } else paused = !paused; }
      else if (k === 'p') paused = !paused;
    };
    document.addEventListener('keydown', onKey, true);
    hud.addEventListener('mousedown', e => { const r = hud.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; player.want = x < 0.33 ? LEFT[player.dir] : x > 0.67 ? RIGHT[player.dir] : player.dir; });

    function resize() { const w = Math.max(100, hud.clientWidth), h = Math.max(60, hud.clientHeight); Object.assign(gl.style, { left: hud.offsetLeft + 'px', top: hud.offsetTop + 'px', width: w + 'px', height: h + 'px' }); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); hud.width = w; hud.height = h; }
    resize(); const ro = new ResizeObserver(resize); ro.observe(hud);

    let last = 0, raf = 0, dead = false;
    function frame(t) {
      if (dead) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0); last = t; flash += dt;
      if (!over && !paused) {
        if (readyT > 0) readyT -= dt;
        else {
          step(player, player.sp, dt, choosePlayer);
          const key = Math.round(player.x) + ',' + Math.round(player.y), pv = pellets.get(key);
          if (pv) { pellets.delete(key); if (pv.v === 1) { dots.setMatrixAt(pv.i, Z); dots.instanceMatrix.needsUpdate = true; score += 10; }
            else { bigs.setMatrixAt(pv.i, Z); score += 50; scaredT = Math.max(4, 8 - level); combo = 0; ghosts.forEach(h => { if (h.state === 'chase') { h.state = 'scared'; h.dir = OPP[h.dir]; } }); } api.score(score); }
          if (scaredT > 0) { scaredT -= dt; if (scaredT <= 0) ghosts.forEach(h => { if (h.state === 'scared') h.state = 'chase'; }); }
          for (const h of ghosts) {
            if (h.state === 'wait') { h.wait -= dt; if (h.wait <= 0) { h.state = 'chase'; h.dir = h.i === 1 ? 'l' : 'r'; } continue; }
            step(h, h.state === 'eaten' ? 8 : h.state === 'scared' ? h.sp * 0.55 : h.sp, dt, chooseGhost);
            if (h.state === 'eaten' && Math.round(h.x) === h.home.x && Math.round(h.y) === h.home.y) h.state = 'chase';
            if (Math.hypot(h.x - player.x, h.y - player.y) < 0.6) {
              if (h.state === 'scared') { h.state = 'eaten'; combo++; score += 200 * 2 ** (combo - 1); api.score(score); api.event?.('jaktcombo', combo); }
              else if (h.state === 'chase') { lives--; hurtT = 0.6; if (lives <= 0) { over = true; api.end(score); } else resetPos(); break; }
            }
          }
          if (!pellets.size) { level++; api.event?.('jaktlevel', level); resetPellets(); bigKeys.forEach(([x, y], i) => { M.makeTranslation(x, 0.5, y); bigs.setMatrixAt(i, M); }); resetPos(); }
        }
      }
      // kamera: mjuk sväng mot rörelseriktningen
      let dy = YAW[player.dir] - yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; yaw += dy * Math.min(1, dt * 10);
      const bob = over || paused || readyT > 0 ? 0 : Math.sin(t / 110) * 0.025;
      cam.position.set(player.x + Math.sin(yaw) * 0.32, 0.62 + bob, player.y + Math.cos(yaw) * 0.32); cam.rotation.set(0, yaw, 0); // lite bakom spelaren: man ser mer
      if (snow) { const a = snow.geometry.attributes.position, arr = a.array; for (let i = 0; i < arr.length; i += 3) { arr[i + 1] -= dt * 0.35; arr[i] += Math.sin(t / 900 + i) * dt * 0.05; if (arr[i + 1] < 0) arr[i + 1] = 4; } a.needsUpdate = true; }
      // pepparkakor snurrar
      bigKeys.forEach(([x, y], i) => { if (!pellets.has(x + ',' + y)) return; M.makeRotationY(t / 600); M.setPosition(x, 0.5 + Math.sin(t / 300 + i) * 0.05, y); bigs.setMatrixAt(i, M); }); bigs.instanceMatrix.needsUpdate = true;
      // jagare
      ghosts.forEach((h, i) => { const G = ghosts3[i]; G.grp.position.set(h.x, h.state === 'wait' ? Math.sin(t / 220 + i) * 0.08 : 0, h.y); G.grp.visible = true;
        const blink = h.state === 'scared' && scaredT < 2 && Math.floor(flash * 6) % 2;
        G.mat.color.set(h.state === 'scared' ? (blink ? 0xffffff : 0x5a7dff) : 0xffffff); G.mat.opacity = h.state === 'eaten' ? 0.15 : 1; G.mat.transparent = h.state === 'eaten';
        G.glow.color.set(h.state === 'scared' ? 0x3355ff : 0xff2020); G.hat.rotation.y = t / 900 + i; });
      renderer.render(scene, cam);
      drawHud(t);
    }
    function drawHud(t) {
      const w = hud.width, h = hud.height; H.clearRect(0, 0, w, h);
      if (hurtT > 0) { hurtT -= 1 / 60; H.fillStyle = `rgba(255,30,30,${hurtT * 0.5})`; H.fillRect(0, 0, w, h); }
      // minikarta
      const s = Math.max(3, Math.min(6, Math.floor(w * 0.22 / COLS))), mx = w - COLS * s - 10, my = 10;
      H.fillStyle = 'rgba(0,0,0,.55)'; H.fillRect(mx - 4, my - 4, COLS * s + 8, ROWS * s + 8);
      H.fillStyle = api.accent(); MAP.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') H.fillRect(mx + x * s, my + y * s, s, s); }));
      H.fillStyle = '#ffe9b0'; for (const k of pellets.keys()) { const [x, y] = k.split(',').map(Number); H.fillRect(mx + x * s + s / 2 - 0.5, my + y * s + s / 2 - 0.5, 1.2, 1.2); }
      ghosts.forEach(g => { if (g.state === 'eaten') return; H.fillStyle = g.state === 'scared' ? '#6ea0ff' : '#ff3b3b'; H.beginPath(); H.arc(mx + g.x * s + s / 2, my + g.y * s + s / 2, s * 0.55, 0, 7); H.fill(); });
      H.fillStyle = '#ffd84d'; H.beginPath(); H.arc(mx + player.x * s + s / 2, my + player.y * s + s / 2, s * 0.6, 0, 7); H.fill();
      // liv, nivå, sikte
      H.fillStyle = '#ffd84d'; for (let i = 0; i < lives; i++) { H.beginPath(); H.arc(16 + i * 16, h - 12, 5, 0, 7); H.fill(); }
      H.fillStyle = '#cfcfd6'; H.font = '700 11px monospace'; H.textAlign = 'left'; H.fillText('NIVÅ ' + level, 16 + lives * 16 + 6, h - 8);
      if (scaredT > 0) { H.fillStyle = '#6ea0ff'; H.font = '800 13px system-ui'; H.textAlign = 'center'; H.fillText('🍪 Pepparkakskraft! ' + Math.ceil(scaredT), w / 2, h - 14); }
      const lbl = (a, b) => { H.fillStyle = 'rgba(0,0,0,.6)'; H.fillRect(0, h / 2 - 28, w, 50); H.fillStyle = '#fff'; H.textAlign = 'center'; H.font = '800 20px system-ui'; H.fillText(a, w / 2, h / 2 - 4); H.font = '500 12px system-ui'; H.fillStyle = '#cfcfd6'; H.fillText(b, w / 2, h / 2 + 14); };
      if (!over && !paused && readyT <= 0 && !canGo(player, player.dir)) { const L = canGo(player, LEFT[player.dir]), R = canGo(player, RIGHT[player.dir]);
        H.font = '800 34px system-ui'; H.textAlign = 'center'; H.fillStyle = 'rgba(255,216,77,' + (0.55 + Math.sin(t / 150) * 0.35) + ')'; if (L) H.fillText('◀', w * 0.2, h / 2 + 12); if (R) H.fillText('▶', w * 0.8, h / 2 + 12); }
      if (readyT > 0 && !over) lbl('Redo?', 'Vänster/höger svänger · upp rakt fram · ner vänder');
      if (paused) lbl('Paus', 'Mellanslag för att fortsätta');
      if (over) lbl('Fångad! ' + score + ' poäng', 'Mellanslag för att spela igen');
    }
    raf = requestAnimationFrame(frame);
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keydown', onKey, true);
      renderer.dispose(); scene.traverse(o => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { x.map?.dispose?.(); x.dispose?.(); }); }); gl.remove(); hud.classList.remove('j3dhud'); };
  }
  window.ISLAND_JAKT3D = { run };
})();
