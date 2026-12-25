#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
nsh=${NSH_BIN:-nsh}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
(cd "$root/packages/unikit" && bun pm pack --destination "$work" >/dev/null)
"$nsh" init "$work/app" --template ts
cd "$work/app"
mkdir -p node_modules/@unikit-bridge/ui
tar -xzf "$work"/*.tgz -C node_modules/@unikit-bridge/ui --strip-components=1
cp "$root"/fixtures/nsh-consumer/*.tsx .
"$nsh" check
"$nsh" build
"$nsh" test App.test.tsx
catalog="$root/experiments/nsh-settings/catalog"
rm App.test.tsx
cp "$catalog"/*.tsx .
bun "$catalog/verify-inventory.mjs" --consumer > Inventory.tsx
"$nsh" check
"$nsh" build --release
"$nsh" test
