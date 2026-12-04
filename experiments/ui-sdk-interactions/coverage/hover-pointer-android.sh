#!/usr/bin/env bash
set -euo pipefail

serial=${1:?usage: bash hover-pointer-android.sh emulator-PORT evidence-directory}
out=${2:?evidence directory required}
[[ $serial =~ ^emulator-[0-9]+$ ]] || { echo 'Use a dedicated Android emulator.' >&2; exit 2; }
sdk=${ANDROID_HOME:-$HOME/Android/Sdk}
maestro=${MAESTRO:-maestro}
for tool in javac "$maestro"; do
  command -v "$tool" >/dev/null || { echo "Missing tool: $tool" >&2; exit 2; }
done
build_tools=$(ls -d "$sdk"/build-tools/* | sort -V | tail -1)
platform=$(ls -d "$sdk"/platforms/android-* | sort -V | tail -1)
[[ -x $build_tools/d8 && -f $platform/android.jar ]] || { echo 'Android build-tools and a platform are required.' >&2; exit 2; }
mkdir -p "$out/injector/classes" "$out/injector/dex"
flows=$(cd "$(dirname "$0")" && pwd)/hover-pointer
adb=(adb -s "$serial")
run_maestro=("$maestro" --device "$serial")

javac -source 11 -target 11 -cp "$platform/android.jar" -d "$out/injector/classes" "$flows/Hover.java" 2> "$out/injector/javac.log" || {
  cat "$out/injector/javac.log" >&2
  exit 1
}
"$build_tools/d8" --lib "$platform/android.jar" --min-api 30 --output "$out/injector/dex" "$out/injector/classes/Hover.class" >/dev/null
"${adb[@]}" push "$out/injector/dex/classes.dex" /data/local/tmp/unikit-hover.dex >/dev/null

hover() {
  "${adb[@]}" shell "CLASSPATH=/data/local/tmp/unikit-hover.dex app_process /system/bin Hover $*" | tee -a "$out/hover-events.log"
}

trigger_center() {
  "${adb[@]}" shell uiautomator dump /sdcard/unikit-window.xml >/dev/null
  "${adb[@]}" exec-out cat /sdcard/unikit-window.xml | tr '>' '\n' | grep 'content-desc="프로필"' |
    sed -E 's/.*bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]".*/\1 \2 \3 \4/' |
    awk '{ print int(($1 + $3) / 2), int(($2 + $4) / 2) }'
}

park_point() {
  local size
  size=$("${adb[@]}" shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1)
  awk -v size="$size" 'BEGIN { split(size, d, "x"); print int(d[1] / 2), int(d[2] * 2 / 3) }'
}

capture() {
  local phase=$1
  "${adb[@]}" exec-out screencap -p > "$out/$phase.png"
  "${adb[@]}" shell uiautomator dump /sdcard/unikit-window.xml >/dev/null
  "${adb[@]}" exec-out cat /sdcard/unikit-window.xml > "$out/$phase.xml"
  grep -oE 'text="(입력|누름): [^"]*"|text="프로필 카드 열림"' "$out/$phase.xml" > "$out/$phase.txt" || true
  "${adb[@]}" shell dumpsys input | grep -E "MainActivity.*hoveringPointers" | sed -E 's/^.*(mDeviceStates=.*)$/\1/' > "$out/$phase-pointer.txt" || true
}

flow() {
  local name=$1
  "${run_maestro[@]}" test --format junit --output "$out/$name.junit.xml" "$flows/$name.yaml" 2>&1 | tee "$out/$name.log"
}

read -r x_out y_out < <(park_point)
hover mouse move,"$x_out","$y_out"
flow open
read -r x_in y_in < <(trigger_center) || true
[[ -n $x_in && -n $y_in ]] || { echo 'The hover coverage screen is not showing the profile trigger.' >&2; exit 1; }
capture 1-open
hover mouse move,"$x_in","$y_in"
sleep 0.5
if ! flow mouse-open; then
  capture 2-mouse-open
  echo 'The mouse hover never reached React Native. The Android build must enable React Native pointer events (README.md, hover-pointer row).' >&2
  exit 1
fi
capture 2-mouse-open
hover mouse move,"$x_out","$y_out"
sleep 0.5
flow mouse-closed
capture 3-mouse-closed
hover stylus move,"$x_in","$y_in"
sleep 0.5
flow stylus-open
capture 4-stylus-open
hover stylus move,"$x_out","$y_out"
sleep 0.5
flow stylus-closed
capture 5-stylus-closed
