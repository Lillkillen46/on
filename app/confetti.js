// Konfetti över hela skärmen. Färger och antal kommer via URL (#accent).
const c = document.getElementById('c'), g = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight;
const acc = decodeURIComponent(location.hash.slice(1) || '%23d4733a');
const cols = [acc, '#ffffff', '#4be39b', '#ffb547', '#7a5cff', '#2f8cff', '#ff5d73'];
const ps = [];
for (let s = 0; s < 3; s++) for (let i = 0; i < 90; i++) {
  const fromLeft = s === 0, fromRight = s === 1;
  ps.push({ x: fromLeft ? -10 : fromRight ? W + 10 : W / 2 + (Math.random() - 0.5) * W * 0.4, y: fromLeft || fromRight ? H * 0.75 : -20,
    vx: fromLeft ? 8 + Math.random() * 12 : fromRight ? -8 - Math.random() * 12 : (Math.random() - 0.5) * 6,
    vy: fromLeft || fromRight ? -14 - Math.random() * 12 : Math.random() * 4, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4,
    s: 6 + Math.random() * 8, c: cols[(Math.random() * cols.length) | 0], d: Math.random() * 40 });
}
let f = 0;
(function step() {
  g.clearRect(0, 0, W, H);
  for (const p of ps) { if (f < p.d) continue; p.vy += 0.32; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr;
    g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
  if (++f < 260) requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
})();
