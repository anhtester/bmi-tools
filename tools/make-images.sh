#!/usr/bin/env bash
# Regenerates the PNG images from their HTML sources with a headless Edge/Chrome.
# Usage: bash tools/make-images.sh   (run from the repo root)
set -euo pipefail
cd "$(dirname "$0")/.."

BROWSER="${BROWSER:-}"
for b in "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
         "/c/Program Files/Microsoft/Edge/Application/msedge.exe" \
         "/c/Program Files/Google/Chrome/Application/chrome.exe" \
         "$(command -v google-chrome || true)" "$(command -v chromium || true)"; do
  if [ -z "$BROWSER" ] && [ -n "$b" ] && [ -x "$b" ]; then BROWSER="$b"; fi
done
[ -n "$BROWSER" ] || { echo "No Edge/Chrome found; set BROWSER=/path/to/browser"; exit 1; }

PROFILE="$(mktemp -d)"
PROFILE_ARG="$PROFILE"
command -v cygpath >/dev/null && PROFILE_ARG="$(cygpath -m "$PROFILE")"  # Windows path for Edge
trap 'rm -rf "$PROFILE" 2>/dev/null || true' EXIT

shot() { # shot <source.html> <out.png> <width> <height>
  local src out
  rm -f "$2"
  src="file:///$(cd "$(dirname "$1")" && pwd -W 2>/dev/null || pwd)/$(basename "$1")"
  out="$(cd "$(dirname "$2")" && pwd -W 2>/dev/null || pwd)/$(basename "$2")"
  # A separate profile: otherwise a running Edge/Chrome swallows the call and nothing is written
  "$BROWSER" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --user-data-dir="$PROFILE_ARG" --virtual-time-budget=5000 --window-size="$3,$4" --screenshot="$out" "$src" 2>&1 | cat >/dev/null
  # (piping waits for Edge's child process; msedge.exe itself returns immediately)
  # Edge may write the file a little after it returns: wait up to 20 s
  for _ in $(seq 1 40); do [ -s "$2" ] && break; sleep 0.5; done
  [ -s "$2" ] || { echo "failed to write $2"; exit 1; }
  echo "wrote $2"
}

shot tools/og-image.html assets/og-image.png 1200 630
shot tools/apple-touch-icon.html assets/apple-touch-icon.png 180 180
