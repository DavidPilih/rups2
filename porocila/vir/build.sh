#!/usr/bin/env bash
# Natisne poročila in spremembe.pdf iz HTML virov v tej mapi (Microsoft Edge ali Chrome, headless).
# Zagon iz korena repozitorija:  bash porocila/vir/build.sh
set -euo pipefail

VIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$VIR/../.." && pwd)"
BROWSER="${BROWSER:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT

to_url() { echo "file:///$(cygpath -m "$1" 2>/dev/null || echo "$1")"; }

print_pdf() {
  local src="$1" out="$2"
  "$BROWSER" --headless=new --disable-gpu --no-pdf-header-footer \
    --user-data-dir="$PROFILE" --print-to-pdf="$out" "$(to_url "$src")" >/dev/null 2>&1
  echo "$out"
}

for f in "$VIR"/Koncno_tehnicno_porocilo_*.html "$VIR"/Skupno_tehnicno_porocilo.html; do
  print_pdf "$f" "$ROOT/porocila/$(basename "${f%.html}").pdf"
done
print_pdf "$VIR/spremembe.html" "$ROOT/spremembe.pdf"
