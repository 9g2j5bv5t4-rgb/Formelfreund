#!/bin/zsh
# Startet das Cockpit automatisch bei der Anmeldung am Mac (im Hintergrund, ohne Browser).
# So ist es jederzeit auch vom iPad aus erreichbar.
#   ./scripts/autostart.sh on    einschalten
#   ./scripts/autostart.sh off   ausschalten
set -e
LABEL="local.pruefungs-cockpit"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
DIR="$(cd "$(dirname "$0")/.." && pwd)"
UV="$(command -v uv || echo "$HOME/.local/bin/uv")"
LOGDIR="$HOME/Library/Logs/PruefungsCockpit"

case "$1" in
  on)
    mkdir -p "$HOME/Library/LaunchAgents" "$LOGDIR"
    cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array>
    <string>$UV</string><string>run</string><string>--directory</string><string>$DIR</string>
    <string>cockpit</string><string>serve</string><string>--no-browser</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$LOGDIR/out.log</string>
  <key>StandardErrorPath</key><string>$LOGDIR/err.log</string>
</dict></plist>
PL
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    launchctl bootstrap "gui/$(id -u)" "$PLIST"
    echo "Autostart an. Cockpit: http://localhost:8765/"
    ;;
  off)
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    rm -f "$PLIST"
    echo "Autostart aus."
    ;;
  *) echo "Benutzung: $0 on|off"; exit 2 ;;
esac
