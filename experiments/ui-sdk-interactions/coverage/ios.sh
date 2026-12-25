#!/usr/bin/env bash
set -euo pipefail

serial=${1:?usage: bash ios.sh SIMULATOR_UDID evidence-directory}
out=${2:?evidence directory required}
app=com.anonymous.unikitexpo
flows=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$out"

neutral=()
for f in "$flows"/*.yaml; do
  case $f in *-android.yaml|*-ios.yaml) ;; *) neutral+=("$f") ;; esac
done
neutral_exit=0
maestro --device "$serial" test --format junit --output "$out/neutral.junit.xml" "${neutral[@]}" > "$out/neutral.log" 2>&1 || neutral_exit=$?

maestro --device "$serial" test --format junit --output "$out/cancel-open.junit.xml" "$flows/slider-cancel-open-ios.yaml" > "$out/cancel-open.log" 2>&1
maestro --device "$serial" test "$flows/slider-cancel-swipe-ios.yaml" > "$out/cancel-swipe.log" 2>&1 &
swipe=$!
sleep "${CANCEL_DELAY:-15}"
xcrun simctl launch "$serial" com.apple.Preferences > "$out/cancel-settings.log" 2>&1
wait "$swipe" || true
xcrun simctl launch "$serial" "$app" > "$out/cancel-relaunch.log" 2>&1
maestro --device "$serial" test --format junit --output "$out/cancel-done.junit.xml" "$flows/slider-cancel-done-ios.yaml" > "$out/cancel-done.log" 2>&1
exit "$neutral_exit"
