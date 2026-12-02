#!/usr/bin/env bash
# Renders Play Store preview images (1080×1920, no alpha) from template.html + raw/*.png (pristine captures)
# Usage: ./render.sh        → writes ../previews/01-*.png … 08-*.png
set -euo pipefail
cd "$(dirname "$0")"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT="../previews"
mkdir -p "$OUT"
NAMES=(01-today-dark 02-today-light 03-reels-camera-pill 04-connected-apps 05-home-widgets 06-weekly-insights 07-lifetime-impact 08-onboarding-story)

for i in "${!NAMES[@]}"; do
  n=$((i + 1))
  dest="$OUT/${NAMES[$i]}.png"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --allow-file-access-from-files --virtual-time-budget=4000 \
    --window-size=1080,1920 --screenshot="$PWD/$dest" \
    "file://$PWD/template.html?n=$n" >/dev/null 2>&1
  echo "✓ $dest"
done
