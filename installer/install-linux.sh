#!/usr/bin/env bash
# Equiflux installer for the Fluxer desktop app on Linux. GPL-3.0-or-later
#
#   curl -fsSL https://github.com/Potatoes9411/Equiflux/releases/latest/download/install-linux.sh | bash
#   bash install-linux.sh [--uninstall] [--repair] [/path/to/fluxer/resources]
#
# Equiflux lives in ~/.local/share/equiflux, so its own updates never need root. Fluxer gets a small stub:
# its archive is moved to resources/_app.asar and a folder named app.asar holds the stub (the same layout
# Equicord uses for Discord). Fluxer's files are moved, never edited. Works with the .deb/.rpm/AUR packages
# and the tarball. The AppImage and Flatpak are read-only images, so they can't be modded.
set -euo pipefail

REPO="Potatoes9411/Equiflux"
HOME_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/equiflux"
FILES=(Equiflux.js index.cjs preload.cjs install-linux.sh theme-eclipse-nebula.jpg theme-stars-1.png theme-stars-2.png theme-stars-3.png)
ACTION=install
CUSTOM=""
for arg in "$@"; do
    case "$arg" in
        --uninstall) ACTION=uninstall ;;
        --repair) ACTION=repair ;;
        -h|--help) sed -n 2,11p "$0"; exit 0 ;;
        *) CUSTOM="$arg" ;;
    esac
done

if [ -t 1 ]; then B=$'\e[1m'; P=$'\e[35m'; G=$'\e[32m'; R=$'\e[31m'; D=$'\e[2m'; N=$'\e[0m'; else B= P= G= R= D= N=; fi
say() { [ "$ACTION" = repair ] || printf '%s\n' "$*"; }
step() { say "${P}::${N} $*"; }
die() { printf '%s\n' "${R}Error:${N} $*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] && [ -z "${SUDO_USER:-}" ] && die "Run this as your normal user, not root. It asks for sudo itself when Fluxer is installed system-wide."
command -v python3 >/dev/null || die "python3 is needed (it reads Fluxer's app info). Install it with your package manager."

find_resources() {
    if [ -n "$CUSTOM" ]; then echo "$CUSTOM"; return; fi
    local c bin
    bin="$(command -v fluxer 2>/dev/null || true)"
    if [ -n "$bin" ]; then
        bin="$(readlink -f "$bin")"
        # A wrapper script may point at the real install; look for paths in it
        if [ -f "$bin" ] && head -c 2 "$bin" | grep -q '#!'; then
            for c in $(grep -oE '/[^" ]*(fluxer|Fluxer)[^" ]*' "$bin" || true); do
                [ -f "$(dirname "$c")/resources/app.asar" ] || [ -d "$(dirname "$c")/resources/app.asar" ] && { echo "$(dirname "$c")/resources"; return; }
                [ -e "$c/app.asar" ] && { echo "$c"; return; }
            done
        fi
        [ -e "$(dirname "$bin")/resources/app.asar" ] && { echo "$(dirname "$bin")/resources"; return; }
    fi
    for c in /opt/Fluxer/resources /opt/fluxer/resources /usr/lib/fluxer/resources /usr/lib64/fluxer/resources \
             /usr/share/fluxer/resources "$HOME/.local/share/fluxer/resources" "$HOME/.local/share/Fluxer/resources" \
             "$HOME/Applications/Fluxer/resources" "$HOME/fluxer/resources"; do
        [ -e "$c/app.asar" ] && { echo "$c"; return; }
    done
}

RES="$(find_resources || true)"
if [ -z "$RES" ]; then
    if command -v flatpak >/dev/null && flatpak info app.fluxer.Fluxer >/dev/null 2>&1; then
        die "You have the Flatpak version of Fluxer, which is read-only and can't be modded. Install Fluxer's .deb, .rpm or tarball instead."
    fi
    die "Couldn't find Fluxer. Install the .deb, .rpm, AUR package or tarball (not the AppImage or Flatpak), or pass its resources folder: bash install-linux.sh /path/to/resources"
fi
APP_ASAR="$RES/app.asar"; REAL_ASAR="$RES/_app.asar"
UNPACKED="$RES/app.asar.unpacked"; REAL_UNPACKED="$RES/_app.asar.unpacked"
MARKER="$APP_ASAR/.equiflux"

SUDO=""
if [ ! -w "$RES" ]; then
    command -v sudo >/dev/null || die "$RES isn't writable and sudo isn't installed."
    SUDO="sudo"
fi
[ "$ACTION" = repair ] && [ -n "$SUDO" ] && ! sudo -n true 2>/dev/null && exit 0 # can't ask for a password at login

fluxer_running() { pgrep -x fluxer >/dev/null 2>&1 || pgrep -x Fluxer >/dev/null 2>&1; }
stop_fluxer() {
    fluxer_running || return 1
    step "Closing Fluxer..."
    pkill -x fluxer 2>/dev/null || true; pkill -x Fluxer 2>/dev/null || true
    for _ in 1 2 3 4 5 6 7 8 9 10; do fluxer_running || return 0; sleep 0.3; done
    pkill -9 -x fluxer 2>/dev/null || true; pkill -9 -x Fluxer 2>/dev/null || true
    return 0
}
start_fluxer() { (command -v fluxer >/dev/null && nohup fluxer >/dev/null 2>&1 &) || true; }

install_stub() {
    if [ ! -e "$MARKER" ]; then
        [ -f "$APP_ASAR" ] || die "Fluxer's app.asar is missing or was changed by something else. Reinstall Fluxer and try again."
        $SUDO rm -rf "$REAL_ASAR" "$REAL_UNPACKED"
        $SUDO mv "$APP_ASAR" "$REAL_ASAR"
        [ -e "$UNPACKED" ] && $SUDO mv "$UNPACKED" "$REAL_UNPACKED"
        $SUDO mkdir -p "$APP_ASAR"
    fi
    $SUDO find "$APP_ASAR" -mindepth 1 -delete

    local tmp; tmp="$(mktemp -d)"
    # package.json from Fluxer's archive, with main pointed at the stub (same name, so you stay signed in)
    python3 - "$REAL_ASAR" > "$tmp/package.json" <<'PY'
import json, struct, sys
with open(sys.argv[1], "rb") as f:
    _, header_size, _, json_size = struct.unpack("<4I", f.read(16))
    index = json.loads(f.read(json_size))
    entry = index["files"]["package.json"]
    f.seek(8 + header_size + int(entry["offset"]))
    pkg = json.loads(f.read(int(entry["size"])))
pkg["main"] = "index.cjs"
print(json.dumps(pkg, indent=2))
PY
    python3 - "$HOME_DIR/index.cjs" > "$tmp/index.cjs" <<'PY'
import json, sys
print("// Equiflux stub, made by the installer")
print('globalThis.__EQUIFLUX_RESOURCES = require("node:path").join(__dirname, "..");')
print("require(%s);" % json.dumps(sys.argv[1]))
PY
    echo "Installed by Equiflux. Run install-linux.sh --uninstall to restore Fluxer." > "$tmp/.equiflux"
    $SUDO cp "$tmp/package.json" "$tmp/index.cjs" "$tmp/.equiflux" "$APP_ASAR/"
    $SUDO chmod -R a+rX "$APP_ASAR"
    rm -rf "$tmp"
}

remove_stub() {
    [ -e "$MARKER" ] || return 0
    $SUDO rm -rf "$APP_ASAR"
    $SUDO mv "$REAL_ASAR" "$APP_ASAR"
    [ -e "$REAL_UNPACKED" ] && $SUDO mv "$REAL_UNPACKED" "$UNPACKED"
    return 0
}

AUTOSTART="${XDG_CONFIG_HOME:-$HOME/.config}/autostart/equiflux-repair.desktop"

case "$ACTION" in
repair)
    { [ -f "$APP_ASAR" ] && [ -f "$HOME_DIR/index.cjs" ]; } || exit 0
    was=0; stop_fluxer && was=1
    install_stub
    [ "$was" = 1 ] && start_fluxer
    exit 0
    ;;
uninstall)
    say "${B}${P}Equiflux${N} ${D}uninstaller${N}"
    was=0; stop_fluxer && was=1
    step "Restoring Fluxer's files in $RES"
    remove_stub
    rm -f "$AUTOSTART"
    rm -rf "$HOME_DIR"
    say "${G}Done.${N} Equiflux is removed and Fluxer is back to normal."
    [ "$was" = 1 ] && start_fluxer
    exit 0
    ;;
esac

say ""
say "  ${B}${P}Equiflux${N}  ${D}plugins and themes for Fluxer, ported from Equicord${N}"
say ""
step "Found Fluxer in $RES${SUDO:+ (system-wide, will ask for sudo)}"

# Files: next to this script (from a downloaded release), otherwise from the latest GitHub release
mkdir -p "$HOME_DIR"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd || true)"
if [ -n "$SRC" ] && [ -f "$SRC/Equiflux.js" ] && [ -f "$SRC/index.cjs" ] && [ "$SRC" != "$HOME_DIR" ]; then
    step "Copying Equiflux"
    for f in "${FILES[@]}"; do [ -f "$SRC/$f" ] && cp "$SRC/$f" "$HOME_DIR/$f"; done
elif [ "$SRC" != "$HOME_DIR" ]; then
    command -v curl >/dev/null || die "curl is needed to download Equiflux."
    step "Downloading the latest Equiflux"
    tmp="$(mktemp -d)"
    base="https://github.com/$REPO/releases/latest/download"
    curl -fsSL "$base/update.json" -o "$tmp/update.json" || die "Couldn't reach GitHub."
    for f in "${FILES[@]}"; do curl -fsSL "$base/$f" -o "$tmp/$f" || die "Couldn't download $f."; done
    # Check every file against the hashes in the release's update.json
    python3 - "$tmp" <<'PY' || die "A downloaded file failed its checksum. Try again later."
import hashlib, json, os, sys
d = sys.argv[1]
files = json.load(open(os.path.join(d, "update.json")))["files"]
for name, want in files.items():
    p = os.path.join(d, name)
    if os.path.exists(p) and hashlib.sha256(open(p, "rb").read()).hexdigest() != want:
        sys.exit(1)
PY
    for f in "${FILES[@]}"; do mv "$tmp/$f" "$HOME_DIR/$f"; done
    rm -rf "$tmp"
fi
chmod +x "$HOME_DIR/install-linux.sh" 2>/dev/null || true

was=0; stop_fluxer && was=1 || true
step "Connecting Equiflux to Fluxer"
install_stub

# At login, put Equiflux back if a Fluxer update replaced its files (only works without a sudo password prompt)
mkdir -p "$(dirname "$AUTOSTART")"
cat > "$AUTOSTART" <<EOF
[Desktop Entry]
Type=Application
Name=Equiflux repair
Comment=Puts Equiflux back into Fluxer after a Fluxer update
Exec=bash "$HOME_DIR/install-linux.sh" --repair
NoDisplay=true
X-GNOME-Autostart-enabled=true
EOF

say ""
say "${G}${B}Equiflux is installed!${N} In Fluxer, open ${B}Settings > Equiflux > Plugins${N} to pick your plugins."
[ -n "$SUDO" ] && say "${D}Fluxer is installed system-wide, so after a Fluxer update run this again (it can't fix itself without sudo).${N}"
start_fluxer
