// Startare i AppImagen: själva ön körs från ~/.local/share/claude-island/resources/app, så att den kan uppdatera sig själv
// med samma signerade uppdateringar som på Windows (AppImagen går inte att skriva i). Första gången, och om AppImagen
// har med en nyare version än den som ligger där, kopieras den medföljande versionen dit.
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const base = path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), 'claude-island');
const dir = path.join(base, 'resources', 'app'), bundled = path.join(__dirname, 'bundled');
const ver = d => { try { return +String(JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8')).version).split('.')[1] || 0; } catch { return -1; } };
try {
  if (!fs.existsSync(path.join(dir, 'main.js')) || ver(bundled) > ver(dir)) {
    fs.mkdirSync(path.dirname(dir), { recursive: true });
    const tmp = dir + '.new'; fs.rmSync(tmp, { recursive: true, force: true }); fs.cpSync(bundled, tmp, { recursive: true });
    fs.rmSync(dir, { recursive: true, force: true }); fs.renameSync(tmp, dir);
  }
} catch (e) { console.error('Claude Island: kunde inte installera appen i', dir, e); }
// lägg in ön i programmenyn (och uppdatera sökvägen om AppImagen flyttats)
if (process.env.APPIMAGE) try {
  const share = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), icon = path.join(share, 'icons', 'hicolor', '256x256', 'apps', 'claude-island.png');
  fs.mkdirSync(path.dirname(icon), { recursive: true }); fs.copyFileSync(path.join(bundled, 'icon.png'), icon);
  const desk = path.join(share, 'applications', 'claude-island.desktop'); fs.mkdirSync(path.dirname(desk), { recursive: true });
  const txt = `[Desktop Entry]\nType=Application\nName=Claude Island\nComment=Flytande ö som visar vad Claude Code gör, musik, ljudmixer med mera\nExec="${process.env.APPIMAGE}"\nIcon=claude-island\nCategories=Utility;\nStartupWMClass=claude-island\n`;
  if (!fs.existsSync(desk) || fs.readFileSync(desk, 'utf8') !== txt) fs.writeFileSync(desk, txt);
} catch {}
global.CI_APPDIR = dir;
require(path.join(dir, 'boot.js'));
