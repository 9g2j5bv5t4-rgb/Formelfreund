#!/bin/zsh
# Doppelklick startet das Prüfungs-Cockpit und öffnet den Browser.
cd "$(dirname "$0")"
if ! command -v uv >/dev/null 2>&1; then
  export PATH="$HOME/.local/bin:$PATH"
fi
if ! command -v uv >/dev/null 2>&1; then
  echo "uv ist nicht installiert. Einmalig im Terminal ausführen:"
  echo "  curl -LsSf https://astral.sh/uv/install.sh | sh"
  read -k1 "?Taste drücken zum Schließen …"
  exit 1
fi
exec uv run cockpit serve
