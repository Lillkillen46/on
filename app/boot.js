// Start: laddar main.js. Har en uppdatering just installerats och den nya versionen inte kommer igång,
// läggs den förra versionen (resources\app.bak) tillbaka automatiskt och ön startar om.
const fs = require('node:fs'), path = require('node:path'), { app } = require('electron');
const ud = app.getPath('userData'), pend = path.join(ud, 'update-pending.json');
const log = m => { try { fs.mkdirSync(ud, { recursive: true }); fs.appendFileSync(path.join(ud, 'logg.txt'), `${new Date().toISOString()} [boot] ${m}\n`); } catch {} };
function rollback(reason) {
  const dir = __dirname, bak = dir + '.bak';
  if (!fs.existsSync(path.join(bak, 'main.js'))) { log('kan inte gå tillbaka, ingen app.bak: ' + reason); return false; }
  try {
    let p = {}; try { p = JSON.parse(fs.readFileSync(pend, 'utf8')); } catch {}
    for (const f of fs.readdirSync(dir)) fs.rmSync(path.join(dir, f), { recursive: true, force: true });
    fs.cpSync(bak, dir, { recursive: true });
    fs.writeFileSync(path.join(ud, 'update-failed.json'), JSON.stringify({ v: p.to || 0, from: p.from || 0, reason: String(reason).slice(0, 300), t: Date.now() }));
    fs.rmSync(pend, { force: true }); log(`gick tillbaka från v${p.to} till v${p.from}: ${reason}`);
    (process.env.APPIMAGE ? app.relaunch({ execPath: process.env.APPIMAGE, args: [] }) : app.relaunch()); app.exit(0); return true;
  } catch (e) { log('återställningen misslyckades: ' + e.message); return false; }
}
let p = null; try { p = JSON.parse(fs.readFileSync(pend, 'utf8')); } catch {}
if (p) { p.tries = (p.tries || 0) + 1; try { fs.writeFileSync(pend, JSON.stringify(p)); } catch {} if (p.tries > 3 && rollback('startade inte tre gånger i rad')) return; }
try { require('./main.js'); }
catch (e) { log('main.js kraschade: ' + (e.stack || e.message)); if (!(p && rollback(e.message))) throw e; }
