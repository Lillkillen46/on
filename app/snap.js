const bg = document.getElementById('bg'), sel = document.getElementById('sel'), dim = document.getElementById('dim'), sz = document.getElementById('sz');
snapApi.image().then(u => { bg.style.backgroundImage = `url(${u})`; sel.style.backgroundImage = `url(${u})`; });
let x0 = 0, y0 = 0, drag = false;
const rect = e => { const x = Math.min(x0, e.clientX), y = Math.min(y0, e.clientY), w = Math.abs(e.clientX - x0), h = Math.abs(e.clientY - y0); return { x, y, w, h }; };
addEventListener('mousedown', e => { drag = true; x0 = e.clientX; y0 = e.clientY; sel.style.display = 'block'; dim.style.display = 'none'; document.getElementById('help').style.display = 'none'; });
addEventListener('mousemove', e => { if (!drag) return; const r = rect(e); Object.assign(sel.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', backgroundSize: innerWidth + 'px ' + innerHeight + 'px', backgroundPosition: `${-r.x - 2}px ${-r.y - 2}px` });
  sz.style.display = 'block'; sz.textContent = `${r.w} × ${r.h}`; sz.style.left = (r.x) + 'px'; sz.style.top = Math.max(0, r.y - 22) + 'px'; });
addEventListener('mouseup', e => { if (!drag) return; drag = false; const r = rect(e); if (r.w < 8 || r.h < 8) { snapApi.done(null); return; } snapApi.done(r); });
addEventListener('keydown', e => { if (e.key === 'Escape') snapApi.done(null); if (e.key === 'Enter') snapApi.done({ x: 0, y: 0, w: innerWidth, h: innerHeight }); });
