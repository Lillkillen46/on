// ================= Diskstädning =================
// Mäter hur mycket plats vanliga skräpmappar tar (temp, cache, gamla nedladdningar …) och tömmer dem när du säger ja.
// Bara mapparna i listan nedan kan tömmas; inga andra sökvägar tas emot utifrån.
// Cache och temp raderas (de byggs upp igen av sig själva). Gamla nedladdningar flyttas till papperskorgen, så de går att ångra.
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');

function create({ app, shell, log }) {
  const L = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const R = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const chromium = (base) => { // alla profiler i en Chromium-webbläsare
    const out = []; let ents = []; try { ents = fs.readdirSync(base, { withFileTypes: true }); } catch { return out; }
    for (const e of ents) if (e.isDirectory() && (e.name === 'Default' || /^Profile \d+$/.test(e.name))) for (const c of ['Cache', 'Code Cache', 'GPUCache', path.join('Service Worker', 'CacheStorage')]) out.push(path.join(base, e.name, c));
    return out;
  };
  const CATS = () => [
    { id: 'temp', name: 'Tillfälliga filer (Temp)', desc: 'Filer som program lämnat kvar. Säkert att tömma.', dirs: [os.tmpdir()], mode: 'contents' },
    { id: 'browsers', name: 'Webbläsarnas cache', desc: 'Chrome, Edge och Brave. Sidor laddas lite långsammare första gången efteråt. Stäng webbläsarna först.', dirs: [...chromium(path.join(L, 'Google', 'Chrome', 'User Data')), ...chromium(path.join(L, 'Microsoft', 'Edge', 'User Data')), ...chromium(path.join(L, 'BraveSoftware', 'Brave-Browser', 'User Data')), ...chromium(path.join(L, 'BraveSoftware', 'Brave-Browser-Beta', 'User Data'))], mode: 'contents' },
    { id: 'discord', name: 'Discord-cache', desc: 'Bilder och filer Discord sparat. Stäng Discord först.', dirs: ['discord', 'discordptb', 'discordcanary'].flatMap(d => ['Cache', 'Code Cache', 'GPUCache'].map(c => path.join(R, d, c))), mode: 'contents' },
    { id: 'fivem', name: 'FiveM-cache', desc: 'Nedladdade serverfiler. FiveM laddar ner det som behövs igen nästa gång. Stäng FiveM först.', dirs: ['cache', 'server-cache', 'server-cache-priv', 'nui-storage'].map(c => path.join(L, 'FiveM', 'FiveM.app', 'data', c)), mode: 'contents' },
    { id: 'shaders', name: 'Grafikkortets shader-cache', desc: 'NVIDIA, AMD och DirectX. Spel bygger om den första gången de startar.', dirs: [path.join(L, 'NVIDIA', 'DXCache'), path.join(L, 'NVIDIA', 'GLCache'), path.join(L, 'AMD', 'DxCache'), path.join(L, 'AMD', 'DxcCache'), path.join(L, 'D3DSCache')], mode: 'contents' },
    { id: 'dev', name: 'Utvecklarcache (npm, pip, yarn)', desc: 'Nedladdade paket. Hämtas igen när de behövs.', dirs: [path.join(L, 'npm-cache'), path.join(R, 'npm-cache'), path.join(L, 'pip', 'Cache'), path.join(L, 'Yarn', 'Cache')], mode: 'contents' },
    { id: 'crash', name: 'Kraschrapporter', desc: 'Minnesdumpar från program som kraschat.', dirs: [path.join(L, 'CrashDumps'), path.join(L, 'Microsoft', 'Windows', 'WER', 'ReportArchive'), path.join(L, 'Microsoft', 'Windows', 'WER', 'ReportQueue')], mode: 'contents' },
    { id: 'spotify', name: 'Spotify-cache', desc: 'Låtar Spotify sparat för att spela snabbare. Stäng Spotify först.', dirs: [path.join(L, 'Spotify', 'Storage'), path.join(L, 'Spotify', 'Data')], mode: 'contents' },
    { id: 'downloads', name: 'Gamla nedladdningar (äldre än 60 dagar)', desc: 'Flyttas till papperskorgen, så du kan ångra.', dirs: [app.getPath('downloads')], mode: 'old', days: 60 },
  ];

  async function size(p, lim, depth = 0) {
    let total = 0, n = 0, ents;
    try { ents = await fs.promises.readdir(p, { withFileTypes: true }); } catch { return [0, 0]; }
    for (const e of ents) {
      if (lim.n > 400000) break;
      const f = path.join(p, e.name);
      try {
        if (e.isSymbolicLink()) continue;
        if (e.isDirectory()) { if (depth < 40) { const [s, c] = await size(f, lim, depth + 1); total += s; n += c; } }
        else { const st = await fs.promises.stat(f); total += st.size; n++; lim.n++; }
      } catch {}
    }
    return [total, n];
  }
  async function oldFiles(dir, days) {
    const cut = Date.now() - days * 86400e3, out = []; let ents = [];
    try { ents = await fs.promises.readdir(dir, { withFileTypes: true }); } catch { return out; }
    for (const e of ents) {
      const f = path.join(dir, e.name);
      try { const st = await fs.promises.stat(f); if (Math.max(st.mtimeMs, st.birthtimeMs || 0) < cut) out.push({ f, size: e.isDirectory() ? (await size(f, { n: 0 }))[0] : st.size }); } catch {}
    }
    return out;
  }
  let last = null;
  async function measure() {
    const cats = [];
    for (const c of CATS()) {
      let s = 0, n = 0;
      if (c.mode === 'old') { const o = await oldFiles(c.dirs[0], c.days); s = o.reduce((a, x) => a + x.size, 0); n = o.length; }
      else for (const d of c.dirs) { const [x, y] = await size(d, { n: 0 }); s += x; n += y; }
      cats.push({ id: c.id, name: c.name, desc: c.desc, size: s, count: n });
    }
    // största mapparna i användarmappen (för att se var platsen tar vägen)
    const big = [];
    let ents = []; try { ents = await fs.promises.readdir(os.homedir(), { withFileTypes: true }); } catch {}
    for (const e of ents) if (e.isDirectory() && !/^(AppData|Application Data|Local Settings|NTUSER.*)$/i.test(e.name)) { const [s] = await size(path.join(os.homedir(), e.name), { n: 0 }); if (s > 50e6) big.push({ name: e.name, size: s }); }
    for (const sub of ['Local', 'Roaming']) { let ee = []; try { ee = await fs.promises.readdir(path.join(os.homedir(), 'AppData', sub), { withFileTypes: true }); } catch {} for (const e of ee) if (e.isDirectory()) { const [s] = await size(path.join(os.homedir(), 'AppData', sub, e.name), { n: 0 }); if (s > 300e6) big.push({ name: `AppData\\${sub}\\${e.name}`, size: s }); } }
    big.sort((a, b) => b.size - a.size);
    let drive = null;
    try { const st = await fs.promises.statfs(path.parse(os.homedir()).root); drive = { root: path.parse(os.homedir()).root, free: st.bavail * st.bsize, total: st.blocks * st.bsize }; } catch {}
    last = { at: Date.now(), cats, big: big.slice(0, 12), drive };
    return last;
  }
  async function rmContents(dir) {
    let freed = 0, skipped = 0, ents = [];
    try { ents = await fs.promises.readdir(dir, { withFileTypes: true }); } catch { return [0, 0]; }
    for (const e of ents) {
      const f = path.join(dir, e.name);
      try { const [s] = e.isDirectory() ? await size(f, { n: 0 }) : [(await fs.promises.stat(f)).size]; await fs.promises.rm(f, { recursive: true, force: true, maxRetries: 1 }); freed += s; }
      catch { skipped++; } // används av ett program just nu: hoppa över
    }
    return [freed, skipped];
  }
  async function clean(id) {
    const c = CATS().find(x => x.id === id); if (!c) throw new Error('okänd kategori');
    let freed = 0, skipped = 0;
    if (c.mode === 'old') { for (const o of await oldFiles(c.dirs[0], c.days)) { try { await shell.trashItem(o.f); freed += o.size; } catch { skipped++; } } }
    else for (const d of c.dirs) { const [f, s] = await rmContents(d); freed += f; skipped += s; }
    log('disk', `${id}: ${Math.round(freed / 1e6)} MB, ${skipped} hoppades över`);
    return { freed, skipped };
  }
  return { measure, clean, last: () => last };
}
module.exports = { create };
