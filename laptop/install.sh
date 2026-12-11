#!/usr/bin/env bash
# Claude Island på laptopen: installerar ci-laptop, kopplar ihop med ön och startar den i bakgrunden.
#   curl -fsSL https://raw.githubusercontent.com/Lillkillen46/on/main/laptop/install.sh | bash -s -- CI1.xxxx
# Allt hamnar i din hemmapp (~/.local/bin, ~/.config/systemd/user, ~/.local/share). Inget körs som root
# förutom pacman om något paket saknas (du får frågan av sudo).
set -euo pipefail
CODE="${1:-}"
RAW="https://raw.githubusercontent.com/Lillkillen46/on/main/laptop"
BIN="$HOME/.local/bin/ci-laptop"
say() { printf '\033[1;35m▸\033[0m %s\n' "$*"; }

need=()
command -v python3 >/dev/null || need+=(python)
python3 -c 'import cryptography' 2>/dev/null || need+=(python-cryptography)
command -v notify-send >/dev/null || need+=(libnotify)
if [ -n "${WAYLAND_DISPLAY:-}" ]; then command -v wl-copy >/dev/null || need+=(wl-clipboard); else command -v xclip >/dev/null || need+=(xclip); fi
if [ ${#need[@]} -gt 0 ]; then
  if command -v pacman >/dev/null; then say "Installerar: ${need[*]}"; sudo pacman -S --needed --noconfirm "${need[@]}"
  else echo "Installera de här paketen först: ${need[*]}"; exit 1; fi
fi

say "Hämtar ci-laptop"
mkdir -p "$HOME/.local/bin"
curl -fsSL "$RAW/ci-laptop.py" -o "$BIN"
chmod 755 "$BIN"

say "Lägger till \"Skicka till datorn\" i filhanterarens högerklicksmeny"
# KDE (Dolphin)
SM="$HOME/.local/share/kio/servicemenus"; mkdir -p "$SM"
cat > "$SM/ci-laptop-send.desktop" <<EOF
[Desktop Entry]
Type=Service
MimeType=application/octet-stream;all/allfiles;
X-KDE-ServiceTypes=KonqPopupMenu/Plugin
Actions=sendToPc

[Desktop Action sendToPc]
Name=Skicka till datorn
Icon=document-send
Exec=$BIN send --gui %F
EOF
chmod 755 "$SM/ci-laptop-send.desktop"
# GNOME (Filer/Nautilus)
NS="$HOME/.local/share/nautilus/scripts"; mkdir -p "$NS"
printf '#!/bin/sh\nIFS="\n"; exec %s send --gui $NAUTILUS_SCRIPT_SELECTED_FILE_PATHS\n' "$BIN" > "$NS/Skicka till datorn"
chmod 755 "$NS/Skicka till datorn"
# en app i menyn för att skicka urklippet (går att ge ett kortkommando i systeminställningarna)
APPS="$HOME/.local/share/applications"; mkdir -p "$APPS"
cat > "$APPS/ci-laptop-clip.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Skicka urklipp till datorn
Comment=Claude Island: skickar det du har kopierat till Windows-datorn
Icon=edit-paste
Exec=$BIN clip --gui
Terminal=false
Categories=Utility;
EOF

say "Startar i bakgrunden när du loggar in"
UD="$HOME/.config/systemd/user"; mkdir -p "$UD"
cat > "$UD/ci-laptop.service" <<EOF
[Unit]
Description=Claude Island på laptopen
After=graphical-session.target network-online.target
PartOf=graphical-session.target

[Service]
ExecStart=$BIN run
Restart=always
RestartSec=10

[Install]
WantedBy=graphical-session.target
EOF
systemctl --user daemon-reload

if [ -n "$CODE" ]; then
  say "Kopplar ihop med ön"
  "$BIN" pair "$CODE"
fi
if "$BIN" status | grep -q '^Kopplad'; then
  systemctl --user enable --now ci-laptop.service >/dev/null 2>&1 || true
  systemctl --user restart ci-laptop.service
  say "Klart! Högerklicka på en fil → Skicka till datorn, eller kör: ci-laptop text \"hej\""
else
  say "Installerat. Koppla med: ci-laptop pair <kod från ön>  och kör sedan: systemctl --user enable --now ci-laptop"
fi
case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *) echo "Obs: lägg till ~/.local/bin i PATH för att kunna skriva ci-laptop direkt.";; esac
