#!/usr/bin/env bash
# Captures the app's screens in a simulator. Usage: capture.sh <App.app> <device name> <output folder>
set -euo pipefail
app=$1 device=$2 out=$3
bundle=me.zameel7.still
mkdir -p "$out"

# simctl now and then fails with "Invalid argument" on a busy machine and works a moment later.
retry() {
  local try
  for try in 1 2 3 4; do
    if "$@"; then return 0; fi
    echo "Failed ($try): $*" >&2
    sleep 5
  done
  return 1
}

udid=$(xcrun simctl list devices available -j | DEVICE="$device" node -e '
  const { devices } = JSON.parse(require("fs").readFileSync(0));
  const found = Object.entries(devices).flatMap(([os, list]) => os.includes("iOS") ? list : [])
    .filter((d) => d.name === process.env.DEVICE);
  if (!found.length) { console.error("No simulator named " + process.env.DEVICE); process.exit(1); }
  console.log(found.at(-1).udid);')
xcrun simctl bootstatus "$udid" -b
retry xcrun simctl install "$udid" "$app"

# The app shows how much of the day is left, so run it in a time zone where it is early evening now.
offset=$(( 17 - 10#$(date -u +%H) ))
if [ "$offset" -gt 12 ]; then offset=$((offset - 24)); fi
if [ "$offset" -lt -12 ]; then offset=$((offset + 24)); fi
# Etc/GMT names have the sign the other way round.
if [ "$offset" -ge 0 ]; then zone="Etc/GMT-$offset"; else zone="Etc/GMT+$((-offset))"; fi
export SIMCTL_CHILD_TZ=$zone

shoot() { # name, seconds to wait, saved app state
  xcrun simctl terminate "$udid" $bundle 2>/dev/null || true
  local store
  store="$(retry xcrun simctl get_app_container "$udid" $bundle data)/Library/Application Support/$bundle/RCTAsyncLocalStorage_V1"
  mkdir -p "$store"
  STATE=$3 node -e 'console.log(JSON.stringify({ "@still/state-v1": process.env.STATE }))' > "$store/manifest.json"
  retry xcrun simctl status_bar "$udid" override --time "$(TZ=$zone date +%H:%M)" --batteryState discharging --batteryLevel 100 \
    --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 --operatorName ''
  retry xcrun simctl launch "$udid" $bundle
  sleep "$2"
  retry xcrun simctl io "$udid" screenshot --type=png "$out/$1.png"
}

base='"birthYear":1998,"phoneYear":2011,"socialYear":2013,"dailyEstimateMinutes":150'
done='"onboardingDone":true'
shoot warm-up 15 "{$base,$done,\"theme\":\"dark\",\"tab\":\"Today\"}"
rm "$out/warm-up.png"
for theme in dark light; do
  shoot "today-$theme" 10 "{$base,$done,\"theme\":\"$theme\",\"tab\":\"Today\"}"
  shoot "insights-$theme" 8 "{$base,$done,\"theme\":\"$theme\",\"tab\":\"Insights\"}"
  shoot "lifetime-$theme" 8 "{$base,$done,\"theme\":\"$theme\",\"tab\":\"Lifetime\"}"
done
for step in 0 1 2 3 4 5; do
  shoot "onboarding-$step" 14 "{$base,\"onboardingDone\":false,\"onboardingStep\":$step,\"theme\":\"dark\"}"
done
xcrun simctl shutdown "$udid" || true
