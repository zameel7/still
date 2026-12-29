#!/usr/bin/env bash
# Renders the App Store screenshots (no alpha) from template.html and raw/ into previews/.
# raw/iphone and raw/ipad come from the ios-screenshots workflow, raw/widget-*.png from widgets.swift.
set -euo pipefail
cd "$(dirname "$0")"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
render() { # device width height slide
  local dest="previews/$1/$4.png" tmp; tmp=$(mktemp -d)
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --user-data-dir="$tmp" \
    --allow-file-access-from-files --virtual-time-budget=4000 --window-size="$2,$3" --screenshot="$tmp/s.png" \
    "file://$PWD/template.html?device=$1&slide=$4" >/dev/null 2>&1
  ffmpeg -v error -y -i "$tmp/s.png" -pix_fmt rgb24 "$dest"
  rm -rf "$tmp"
  echo "✓ $dest"
}
mkdir -p previews/iphone previews/ipad
for slide in 01-today 02-choose-apps 03-widgets 04-weekly-insights 05-lifetime 06-private; do
  render iphone 1206 2622 "$slide" &
  render ipad 2064 2752 "$slide" &
  wait
done
