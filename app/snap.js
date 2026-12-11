const MODE = new URLSearchParams(location.search).get("mode");
if (MODE === "ocr") document.getElementById("help").innerHTML = "Dra en ruta runt texten du vill kopiera · <b>Esc</b> avbryter · <b>Enter</b> tar hela skärmen";
const bg = document.getElementById('bg'), sel = document.getElementById('sel'), dim = document.getElementById('dim'), sz = document.getElementById('sz');
snapApi.image().then(u => { bg.style.backgroundImage = `url(${u})`; sel.style.backgroundImage = `url(${u})`; });
let x0 = 0, y0 = 0, drag = false;
const rect = e => { const x = Math.min(x0, e.clientX), y = Math.min(y0, e.clientY), w = Math.abs(e.clientX - x0), h = Math.abs(e.clientY - y0); return { x, y, w, h }; };
addEventListener('mousedown', e => { drag = true; x0 = e.clientX; y0 = e.clientY; sel.style.display = 'block'; dim.style.display = 'none'; document.getElementById('help').style.display = 'none'; });
addEventListener('mousemove', e => { if (!drag) return; const r = rect(e); Object.assign(sel.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', backgroundSize: innerWidth + 'px ' + innerHeight + 'px', backgroundPosition: `${-r.x - 2}px ${-r.y - 2}px` });
  sz.style.display = 'block'; sz.textContent = `${r.w} × ${r.h}`; sz.style.left = (r.x) + 'px'; sz.style.top = Math.max(0, r.y - 22) + 'px'; });
addEventListener('mouseup', e => { if (!drag) return; drag = false; const r = rect(e); if (r.w < 8 || r.h < 8) { snapApi.done(null); return; } snapApi.done(r); });
addEventListener('keydown', e => { if (e.key === 'Escape') snapApi.done(null); if (e.key === 'Enter') snapApi.done({ x: 0, y: 0, w: innerWidth, h: innerHeight }); });

// ---- färgväljare: lupp som följer musen, klick tar färgen ----
if (MODE === 'color') {
  document.getElementById('dim').style.display = 'none';
  const help = document.getElementById('help'); help.innerHTML = 'Klicka på färgen du vill ha · <b>Piltangenter</b> flyttar en pixel · <b>Enter</b> tar den · <b>Esc</b> avbryter';
  const lp = document.createElement('div'); lp.id = 'loupe'; lp.innerHTML = '<canvas width="132" height="132"></canvas><div class="lt"></div>'; document.body.appendChild(lp);
  const lc = lp.querySelector('canvas').getContext('2d'), lt = lp.querySelector('.lt'); lc.imageSmoothingEnabled = false;
  const src = document.createElement('canvas'), sc = src.getContext('2d', { willReadFrequently: true });
  let ready = false, px = 0, py = 0, cur = null;
  snapApi.image().then(u => { const im = new Image(); im.onload = () => { src.width = im.naturalWidth; src.height = im.naturalHeight; sc.drawImage(im, 0, 0); ready = true; draw(); }; im.src = u; });
  const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  function draw() {
    if (!ready) return;
    const kx = src.width / innerWidth, ky = src.height / innerHeight, sx = Math.min(src.width - 1, Math.max(0, Math.floor(px * kx))), sy = Math.min(src.height - 1, Math.max(0, Math.floor(py * ky)));
    const d = sc.getImageData(sx, sy, 1, 1).data; cur = { r: d[0], g: d[1], b: d[2] };
    lc.fillStyle = '#000'; lc.fillRect(0, 0, 132, 132); lc.drawImage(src, sx - 5, sy - 5, 11, 11, 0, 0, 132, 132);
    lc.strokeStyle = '#fff'; lc.lineWidth = 2; lc.strokeRect(60, 60, 12, 12); lc.strokeStyle = '#000'; lc.lineWidth = 1; lc.strokeRect(58.5, 58.5, 15, 15);
    const h = hex(cur.r, cur.g, cur.b); lt.innerHTML = `<i style="background:${h}"></i>${h}`;
    const L = px + 24 + 150 > innerWidth ? px - 24 - 140 : px + 24, T = py + 24 + 170 > innerHeight ? py - 24 - 160 : py + 24;
    lp.style.left = L + 'px'; lp.style.top = T + 'px'; lp.style.display = 'block';
  }
  addEventListener('mousemove', e => { px = e.clientX; py = e.clientY; help.style.opacity = py < 70 ? '0' : '1'; draw(); }, true);
  addEventListener('mousedown', e => { e.stopImmediatePropagation(); if (e.button === 0) { px = e.clientX; py = e.clientY; draw(); cur && snapApi.done({ color: cur }); } else snapApi.done(null); }, true);
  addEventListener('mouseup', e => e.stopImmediatePropagation(), true);
  addEventListener('keydown', e => { e.stopImmediatePropagation(); const k = e.key, st = e.shiftKey ? 10 : 1;
    if (k === 'Escape') return snapApi.done(null); if (k === 'Enter') return cur && snapApi.done({ color: cur });
    if (k === 'ArrowLeft') px -= st; else if (k === 'ArrowRight') px += st; else if (k === 'ArrowUp') py -= st; else if (k === 'ArrowDown') py += st; else return;
    px = Math.max(0, Math.min(innerWidth - 1, px)); py = Math.max(0, Math.min(innerHeight - 1, py)); draw(); }, true);
}
