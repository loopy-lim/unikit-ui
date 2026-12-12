#!/usr/bin/env bash
set -euo pipefail

serial=${1:?usage: bash trigger-ime-android.sh emulator-PORT evidence-directory}
out=${2:?evidence directory required}
[[ $serial =~ ^emulator-[0-9]+$ ]] || { echo 'Use a dedicated Android emulator.' >&2; exit 2; }
app=com.anonymous.unikitexpo
adb=(adb -s "$serial")
mkdir -p "$out"

declare -A key=([slash]=76 [hieut]=35 [a]=39 [space]=62 [backspace]=67 [back]=4 [n]=42 [language]=204)

parser='import json, sys, xml.etree.ElementTree as ET
screen = {"field": None, "input": None, "buttons": [], "labels": {}, "centers": {}}
for node in ET.fromstring(sys.stdin.read()).iter("node"):
    text = node.get("text") or ""
    x1, y1, x2, y2 = (int(n) for n in node.get("bounds")[1:-1].replace("][", ",").split(","))
    center = (x1 + x2) // 2, (y1 + y2) // 2
    if node.get("resource-id", "").rsplit("/", 1)[-1] == "message":
        screen["input"] = text
        screen["field"] = center
    elif node.get("class", "").endswith("Button"):
        text = node.get("content-desc") or ""
        screen["buttons"].append(text)
        screen["centers"][text] = center
    for label in ("메시지", "선택", "조합"):
        if text.startswith(label + ":"):
            screen["labels"][label] = text.split(":", 1)[1].strip()
print(json.dumps(screen, ensure_ascii=False))'

matcher='import json, sys
def missing(actual, expected, path=""):
    if isinstance(expected, dict):
        return [line for key, value in expected.items() for line in missing(actual.get(key), value, path + key + " ")]
    return [] if actual == expected else ["%s: expected %s, got %s" % (path.strip(), json.dumps(expected, ensure_ascii=False), json.dumps(actual, ensure_ascii=False))]
actual, expected = (json.loads(arg) for arg in sys.argv[1:3])
wrong = missing(actual, expected)
print(json.dumps(actual, ensure_ascii=False))
sys.exit("\n".join(wrong) if wrong else 0)'

read_screen() {
  "${adb[@]}" shell uiautomator dump /sdcard/unikit-trigger-ime.xml > /dev/null
  "${adb[@]}" shell cat /sdcard/unikit-trigger-ime.xml | python3 -c "$parser"
}

screen_value() {
  read_screen | python3 -c 'import json, sys
value = json.load(sys.stdin)[sys.argv[1]]
print(*value) if isinstance(value, list) else print(value)' "$1"
}

name=
step=0
begin() {
  name=$1
  step=0
}
check() {
  local actual
  actual=$(read_screen)
  printf '%s\n' "$actual" > "$out/$name-$step.json"
  "${adb[@]}" exec-out screencap -p > "$out/$name-$step.png"
  python3 -c "$matcher" "$actual" "$1" || { echo "FAIL $name step $step" >&2; exit 1; }
  echo "PASS $name step $step"
  step=$((step + 1))
}

type_key() {
  "${adb[@]}" shell input keyevent "$1"
  sleep "${KEY_DELAY:-1.5}"
}

tap_field() {
  "${adb[@]}" shell input tap "$(screen_value field)"
  sleep "${SETTLE:-6}"
}

delete_to() {
  for _ in 1 2 3; do
    if [[ $(screen_value input) == "$1" ]]; then return; fi
    type_key "${key[backspace]}"
  done
}

subtype() {
  "${adb[@]}" shell settings get secure selected_input_method_subtype | tr -d '\r'
}

select_subtype() {
  local wanted=$1 current
  for _ in 1 2 3; do
    current=$(subtype)
    if [[ $current == "$wanted" ]]; then return; fi
    type_key "${key[language]}"
  done
  return 1
}

open_screen() {
  "${adb[@]}" shell am force-stop "$app"
  "${adb[@]}" shell am start -a android.intent.action.VIEW -d "unikitexpo:///uisdk-cov-trigger" "$app" > /dev/null
  for _ in $(seq 1 60); do
    if [[ $(read_screen 2> /dev/null || true) == *'"field": ['* ]]; then
      tap_field
      return
    fi
    sleep 1
  done
  echo 'Trigger Menu input did not appear.' >&2
  return 1
}

open_korean_screen() {
  open_screen
  select_subtype "$korean" || { echo 'Add the Korean (두벌식) keyboard to Gboard before running.' >&2; exit 2; }
}

compose_ha() {
  type_key "${key[slash]}"
  check "$1"
  type_key "${key[hieut]}"
  check '{"input": "/ㅎ", "buttons": [], "labels": {"조합": "진행"}}'
  type_key "${key[a]}"
  check '{"input": "/하", "buttons": [], "labels": {"조합": "진행"}}'
}

listed='{"input": "/", "buttons": ["HEADING", "NOTE", "하나"], "labels": {"조합": "없음"}}'
initial=$(subtype)
korean=$("${adb[@]}" shell dumpsys input_method | tr -d '\r' | grep 'mSubtypeLocale=ko_KR' | sed -n '1s/.*mSubtypeHashCode=\(-\?[0-9]*\).*/\1/p')

[[ -n $korean ]] || { echo 'Korean Gboard subtype not found.' >&2; exit 2; }
restore_keyboard() {
  if [[ $(subtype) != "$initial" ]]; then
    select_subtype "$initial" || echo "Restore the keyboard language: its subtype is $(subtype), not $initial." >&2
  fi
}
trap restore_keyboard EXIT

begin commit
open_korean_screen
check '{"input": "", "buttons": [], "labels": {"조합": "없음"}}'
compose_ha "$listed"
type_key "${key[space]}"
check '{"input": "/하 ", "buttons": [], "labels": {"조합": "없음"}}'
delete_to "/하"
check '{"input": "/하", "buttons": ["하나"], "labels": {"조합": "없음"}}'
center=$(read_screen | python3 -c 'import json, sys; print(*json.load(sys.stdin)["centers"]["하나"])')
"${adb[@]}" shell input tap "$center"
sleep 2
check '{"input": "/하나 ", "buttons": [], "labels": {"메시지": "/하나", "선택": "하나", "조합": "없음"}}'

begin cancel
open_korean_screen
check '{"input": "", "buttons": [], "labels": {"조합": "없음"}}'
compose_ha "$listed"
delete_to "/"
check '{"input": "/", "buttons": [], "labels": {"조합": "없음"}}'
type_key "${key[language]}"
type_key "${key[n]}"
check '{"input": "/n", "buttons": ["NOTE"], "labels": {"조합": "없음"}}'

begin hide
open_korean_screen
check '{"input": "", "buttons": [], "labels": {"조합": "없음"}}'
compose_ha "$listed"
type_key "${key[back]}"
check '{"input": "/하", "buttons": ["하나"], "labels": {"조합": "없음"}}'

tap_field
