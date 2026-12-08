#!/usr/bin/env bash
set -euo pipefail
fixture="$(cd "$(dirname "$0")" && pwd)"
checkout="$(realpath "$1")"
if [[ "$checkout" == "$(cd "$fixture/../.." && pwd)" ]]; then
  printf '%s\n' 'Use an isolated copy of the repository.' >&2
  exit 1
fi
app="$checkout/apps/expo"
if [[ ! -f "$app/package.json" || -e "$app/app/long-list.tsx" || -e "$app/assets/long-list" ]]; then
  printf '%s\n' 'Expected an Expo workspace without an existing long-list fixture.' >&2
  exit 1
fi
cp "$fixture/long-list.tsx" "$app/app/long-list.tsx"
python3 "$fixture/create-thumbnails.py" "$app/assets/long-list"
cd "$app"
bun add --exact @legendapp/list@3.9.2
