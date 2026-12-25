#!/usr/bin/env bash
set -euo pipefail

serial=${1:?usage: bash android.sh emulator-PORT evidence-directory}
out=${2:?evidence directory required}
[[ $serial =~ ^emulator-[0-9]+$ ]] || { echo 'Use a dedicated Android emulator.' >&2; exit 2; }
mkdir -p "$out"
flows=$(cd "$(dirname "$0")" && pwd)
list=()
for f in "$flows"/*.yaml; do [[ $f == *-ios.yaml ]] || list+=("$f"); done
adb=(adb -s "$serial")
printf 'unikit native picker 51\n' > "$out/unikit-51.txt"
magick -size 160x120 xc:black -colorspace sRGB -channel R -fx 'i/255' -channel G -fx 'j/255' +channel -depth 8 "$out/unikit-51.png"
for ext in txt png; do
  name=unikit-51.$ext
  "${adb[@]}" push "$out/$name" "/sdcard/Download/$name"
  "${adb[@]}" shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d "file:///sdcard/Download/$name"
done
"${adb[@]}" shell run-as com.anonymous.unikitexpo rm -f cache/unikit-51-crop.png
maestro --device "$serial" test --format junit --output "$out/junit.xml" "${list[@]}"
"${adb[@]}" exec-out run-as com.anonymous.unikitexpo cat cache/unikit-51-crop.png > "$out/export.png"
magick "$out/unikit-51.png" -crop 80x60+80+30 +repage "$out/expected.png"
[[ $(magick identify -format '%wx%h' "$out/export.png") == 80x60 ]]
magick compare -metric AE "$out/expected.png" "$out/export.png" null:
for offset in +79+30 +80+29; do
  magick "$out/unikit-51.png" -crop "80x60$offset" +repage "$out/wrong$offset.png"
  if magick compare -metric AE "$out/wrong$offset.png" "$out/export.png" null:; then
    echo "The pixel comparison did not detect an incorrect crop origin: $offset" >&2
    exit 1
  else
    [[ $? == 1 ]]
  fi
done
