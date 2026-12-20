#!/bin/bash
# Bygger ClaudeIsland-x86_64.AppImage: officiell Electron (kontrolleras mot Electrons SHA-256-lista) + startaren + appen.
# Användning: linux/build-appimage.sh <app-mapp> <utfil>
set -euo pipefail
APP="$(readlink -f "$1")"; OUT="$(readlink -f "$2")"; HERE="$(dirname "$(readlink -f "$0")")"
VER=$(grep -oP "\\\$ver\s*=\s*'\K[0-9.]+" "$HERE/../Installera-ClaudeIsland.ps1")
W="$(mktemp -d)"; cd "$W"
Z="electron-v$VER-linux-x64.zip"
curl -fsSL -o "$Z" "https://github.com/electron/electron/releases/download/v$VER/$Z"
curl -fsSL -o SHASUMS256.txt "https://github.com/electron/electron/releases/download/v$VER/SHASUMS256.txt"
grep " \*\?$Z\$" SHASUMS256.txt | sed 's/ \*/  /' | sha256sum -c -
D=AppDir/usr/lib/claude-island; mkdir -p "$D"; (cd "$D" && unzip -q "$W/$Z")
mv "$D/electron" "$D/claude-island"; rm -f "$D/resources/default_app.asar"
mkdir -p "$D/resources/app"; cp "$HERE/launcher/"* "$D/resources/app/"
cp -r "$APP" "$D/resources/app/bundled"; rm -f "$D/resources/app/bundled/"test*.cjs
cp "$HERE/AppRun" AppDir/AppRun; chmod +x AppDir/AppRun
cp "$HERE/claude-island.desktop" AppDir/; cp "$APP/icon.png" AppDir/claude-island.png; cp "$APP/icon.png" AppDir/.DirIcon
[ -x ./appimagetool ] || { curl -fsSL -o appimagetool https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage; chmod +x appimagetool; }
ARCH=x86_64 ./appimagetool --appimage-extract-and-run --no-appstream AppDir "$OUT"
ls -la "$OUT"; rm -rf "$W"
