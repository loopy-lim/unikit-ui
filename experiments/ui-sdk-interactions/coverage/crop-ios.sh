#!/usr/bin/env bash
set -euo pipefail

serial=${1:?usage: bash crop-ios.sh SIMULATOR_UDID unikitexpo.app fixture.png evidence-directory}
app_path=${2:?simulator app required}
fixture=${3:?PNG fixture required}
out=${4:?evidence directory required}
app=com.anonymous.unikitexpo
flows=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$out"
work=$(mktemp -d "${TMPDIR:-/tmp}/unikit-crop.XXXXXX")
trap 'rm -rf "$work"' EXIT

ditto "$app_path" "$work/unikitexpo.app"
plist="$work/unikitexpo.app/Info.plist"
for key in UIFileSharingEnabled LSSupportsOpeningDocumentsInPlace; do
  /usr/libexec/PlistBuddy -c "Set :$key true" "$plist" 2>/dev/null ||
    /usr/libexec/PlistBuddy -c "Add :$key bool true" "$plist"
done
xcrun simctl install "$serial" "$work/unikitexpo.app"
data=$(xcrun simctl get_app_container "$serial" "$app" data)
mkdir -p "$data/Documents"
for entry in "$data/Documents"/*; do
  if [[ -e $entry && ${entry##*/} != unikit-crop.png ]]; then
    echo 'Use a dedicated simulator without other files in the app Documents folder.' >&2
    exit 2
  fi
done
cp "$fixture" "$data/Documents/unikit-crop.png"
rm -f "$data/Library/Caches/unikit-51-crop.png"
maestro --no-ansi --device "$serial" test --format junit --output "$out/junit.xml" --test-output-dir "$out/maestro" "$flows/crop-ios.yaml"
cp "$data/Library/Caches/unikit-51-crop.png" "$out/export.png"
xcrun swift "$flows/assert-crop.swift" "$fixture" "$out/export.png" 80 30
for origin in '79 30' '80 29'; do
  read -r x y <<< "$origin"
  if xcrun swift "$flows/assert-crop.swift" "$fixture" "$out/export.png" "$x" "$y"; then
    echo "The pixel comparison did not detect an incorrect crop origin: $origin" >&2
    exit 1
  else
    [[ $? == 1 ]]
  fi
done
