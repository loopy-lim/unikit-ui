#!/bin/bash
set -euo pipefail
script="$(cd "$(dirname "$0")" && pwd)/ios-compile-cache.sh"
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
export GITHUB_WORKSPACE="$root/work space" RUNNER_TEMP="$root/temp" GITHUB_OUTPUT="$root/output"
mkdir -p "$GITHUB_WORKSPACE" "$RUNNER_TEMP" "$root/bin"
export PATH="$root/bin:$PATH"
cd "$root"
cat > bin/mock <<'SH'
#!/bin/bash
set -eu
case "${0##*/}" in
  df) printf 'filesystem blocks used available\nfs 100000000 0 %s\n' "${FREE_KB:-90000000}" ;;
  hdiutil)
    case "$1" in
      create) [[ "$*" == *'-size 3700m -type SPARSE -fs APFS'* ]]; touch "${!#}" ;;
      info) if [[ -e mounted ]]; then echo "image-path : $RUNNER_TEMP/ios-compile-cache.sparseimage"; fi ;;
      attach) touch mounted; if [[ ${CANCEL:-} == yes ]]; then kill -TERM "$PPID"; fi ;;
      detach) [[ ${!#} == "$GITHUB_WORKSPACE/.ios-compile-cache" && ${BUSY:-} != yes ]]; rm mounted ;;
    esac ;;
  stat)
    if [[ $2 == %d ]]; then
      if [[ -e mounted && $3 == "$GITHUB_WORKSPACE/.ios-compile-cache" ]]; then echo 23; else echo 1; fi
    else
      echo "${ENTRY:-Regular File 100}"
    fi ;;
  xcodebuild)
    if [[ $1 == -version ]]; then echo 'Build version 17E202'; exit; fi
    echo "$*" >> calls
    if [[ "$*" == *COMPILATION_CACHE_ENABLE_CACHING=YES* ]]; then
      [[ "$*" == *"COMPILATION_CACHE_CAS_PATH=$GITHUB_WORKSPACE/.ios-compile-cache/cas"* ]]
      mkdir -p "$GITHUB_WORKSPACE/.ios-compile-cache/cas"
      if [[ -n ${ERROR:-} ]]; then echo "error: $ERROR"; exit 65; fi
    fi ;;
esac
SH
chmod +x bin/mock
for tool in df stat hdiutil xcodebuild; do ln -s mock "bin/$tool"; done
FREE_KB=55000000 bash "$script" prepare
[[ ! -e mounted && ! -e output ]]
touch mounted
bash "$script" prepare
[[ ! -e output ]]
rm mounted
CANCEL=yes bash "$script" prepare && exit 1 || [[ $? -eq 143 ]]
grep -qx 'prepared=true' output
bash "$script" cleanup
[[ ! -e mounted ]]
rmdir "$GITHUB_WORKSPACE/.ios-compile-cache"
bash "$script" prepare
grep -qx 'toolchain=17E202' output
export CACHE_READY=true
build() {
  : > calls
  : > output
  bash "$script" build -scheme 'App Name' build
}
build
grep -qx 'save=true' output
build
grep -qx -- '-scheme App Name build' calls
export CACHE_HIT=true
build
grep -q 'COMPILATION_CACHE_ENABLE_CACHING=YES' calls
[[ ! -s output ]]
for error in 'CAS database unavailable' 'failed to load CAS: invalid database'; do
  ERROR="$error" build
  [[ $(wc -l < calls) -eq 2 ]]
  grep -q 'COMPILATION_CACHE_ENABLE_CACHING=NO' calls
done
for error in 'invalid Swift source' 'no space left on device'; do
  ERROR="$error" build && exit 1 || [[ $? == 65 ]]
  [[ $(wc -l < calls) -eq 1 ]]
done
unset CACHE_HIT
for entry in 'Regular File 3700000001' 'Symbolic Link 8' 'Directory 64'; do
  rmdir "$GITHUB_WORKSPACE/.ios-compile-cache/cas"
  ENTRY="$entry" build
  [[ ! -s output ]]
done
rmdir "$GITHUB_WORKSPACE/.ios-compile-cache/cas"
FREE_KB=52000000 build
[[ ! -s output ]]
BUSY=yes bash "$script" cleanup && exit 1 || [[ -e mounted && -e "$RUNNER_TEMP/ios-compile-cache.sparseimage" ]]
bash "$script" cleanup
[[ ! -e mounted && ! -e "$RUNNER_TEMP/ios-compile-cache.sparseimage" ]]
build
grep -qx -- '-scheme App Name build' calls
