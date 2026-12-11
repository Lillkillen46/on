// ================= Snabbsök: appar och filer =================
// Bygger en lista (bara namn och sökvägar, i minnet) över appar i Start-menyn och filer i Skrivbord, Dokument, Hämtade filer och Bilder.
// Listan byggs om var 15:e minut i bakgrunden. Inget lämnar datorn.
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');

function create({ app, log }) {
  let apps = [], files = [], building = false, builtAt = 0;
  const SKIP = /^(node_modules|\.git|\.cache|\$recycle\.bin|appdata|cache|temp|tmp|__pycache__|\.vs|\.idea|bin|obj)$/i;

  async function walk(dir, depth, out, max, filter) {
    if (out.length >= max || depth < 0) return;
    let ents; try { ents = await fs.promises.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (out.length >= max) return;
      if (e.name.startsWith('.') && e.name !== '.') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (SKIP.test(e.name)) continue; if (filter.dirs) out.push({ name: e.name, path: p, dir: true }); await walk(p, depth - 1, out, max, filter); }
      else if (!filter.ext || filter.ext.test(e.name)) out.push({ name: e.name, path: p });
    }
  }
  async function build() {
    if (building) return; building = true;
    try {
      const a = [], pd = process.env.ProgramData || 'C:\\ProgramData';
      for (const d of [path.join(pd, 'Microsoft', 'Windows', 'Start Menu', 'Programs'), path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs'), app.getPath('desktop')])
        await walk(d, 4, a, 3000, { ext: /\.(lnk|url|appref-ms)$/i });
      const seen = new Set();
      apps = a.map(x => ({ name: x.name.replace(/\.(lnk|url|appref-ms)$/i, ''), path: x.path })).filter(x => !/uninstall|avinstallera|readme|help|hjälp|website|webbplats/i.test(x.name) && !seen.has(x.name.toLowerCase()) && seen.add(x.name.toLowerCase()));
      const f = [];
      for (const k of ['desktop', 'documents', 'downloads', 'pictures', 'music', 'videos']) { try { await walk(app.getPath(k), 5, f, 40000, { dirs: true }); } catch {} }
      files = f; builtAt = Date.now();
      log('sök', `${apps.length} appar, ${files.length} filer`);
    } catch (e) { log('sök', 'fel: ' + e.message); }
    building = false;
  }
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function score(name, q, words) {
    const n = norm(name);
    if (n === q) return 100; if (n.startsWith(q)) return 80;
    if (words.every(w => n.includes(w))) { const i = n.indexOf(words[0]); return 60 - Math.min(20, i) - Math.min(15, n.length / 10); }
    const ini = n.split(/[\s._-]+/).map(x => x[0] || '').join(''); if (ini.startsWith(q)) return 45; // t.ex. "vsc" -> Visual Studio Code
    return 0;
  }
  function query(q) {
    if (!builtAt && !building) build();
    q = norm(String(q || '').trim()); if (!q) return [];
    const words = q.split(/\s+/), out = [];
    for (const a of apps) { const s = score(a.name, q, words); if (s) out.push({ kind: 'app', title: a.name, sub: 'App', path: a.path, s: s + 15 }); }
    for (const f of files) { const s = score(f.name, q, words); if (s) out.push({ kind: f.dir ? 'dir' : 'file', title: f.name, sub: path.dirname(f.path).replace(os.homedir(), '~'), path: f.path, s }); if (out.length > 4000) break; }
    return out.sort((a, b) => b.s - a.s).slice(0, 30);
  }
  // öppna bara sådant som finns i listan (inte godtyckliga sökvägar)
  function allowed(p) { return apps.some(a => a.path === p) || files.some(f => f.path === p); }
  setInterval(build, 15 * 60000);
  return { build, query, allowed, state: () => ({ apps: apps.length, files: files.length, builtAt }) };
}
module.exports = { create };
