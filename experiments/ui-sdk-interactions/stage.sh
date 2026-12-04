#!/usr/bin/env bash
set -euo pipefail

suite=$(cd -- "$(dirname -- "$0")" && pwd)
root=$(cd -- "${2:?checkout path required}" && pwd)
app="$root/apps/expo"
support="$app/.sdk-interaction-support"
route="$app/app/sdk-interaction-workbench.tsx"
home="$app/app/index.tsx"

case "${1:-}" in
  install)
    test -f "$app/package.json"
    test ! -e "$support"
    test ! -e "$route"
    mkdir "$support"
    cp "$home" "$support/index-original.tsx"
    cp "$suite"/{case-types,list-cases,native-cases,runner}.ts "$suite/workbench.tsx" "$support/"
    printf '%s\n' 'export { default } from "../.sdk-interaction-support/workbench";' > "$route"
    cp "$suite/hub.tsx" "$home"
    ;;
  remove)
    test -f "$support/index-original.tsx"
    cmp -s "$home" "$suite/hub.tsx"
    cmp -s "$route" <(printf '%s\n' 'export { default } from "../.sdk-interaction-support/workbench";')
    cp "$support/index-original.tsx" "$home"
    rm "$route"
    rm "$support"/{case-types,list-cases,native-cases,runner}.ts "$support"/{workbench,index-original}.tsx
    rmdir "$support"
    ;;
  *) printf 'usage: bash %s install|remove checkout\n' "$0" >&2; exit 2 ;;
esac
