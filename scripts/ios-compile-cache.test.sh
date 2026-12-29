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
  df)
    if [[ $2 == "$GITHUB_WORKSPACE/.ios-compile-cache" ]]; then
      size=3600000
      if [[ -e grown ]]; then size=7000000; fi
      echo 'filesystem blocks used available'
      echo "fs $size 0 ${CAS_FREE_KB:-1200000}"
    else
      printf 'filesystem blocks used available\nfs 100000000 0 %s\n' "${FREE_KB:-90000000}"
    fi ;;
  hdiutil)
    case "$1" in
      create) [[ "$*" == *'-size 3700m -type SPARSE -fs APFS'* ]]; touch "${!#}" ;;
      info) if [[ -e mounted ]]; then echo "image-path : $RUNNER_TEMP/ios-compile-cache.sparseimage"; fi ;;
      resize)
        [[ ! -e mounted && $2 == -size && $3 == 7000m && $4 == "$RUNNER_TEMP/ios-compile-cache.sparseimage" ]]
        [[ ${RESIZE:-} != fail ]] || exit 1
        if [[ ${RESIZE:-} != unchanged ]]; then touch grown; fi ;;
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
      if [[ ${CRASH:-} == yes ]]; then
        printf '%s\n' 'Failed frontend command:' "/bin/clang -cc1 -fcas-path $GITHUB_WORKSPACE/.ios-compile-cache/cas/builtin -fcache-compile-job" 'Created a reproducer. Sources and associated run script(s) are located at:' 'Command CompileC failed with a nonzero exit code'
        exit 65
      fi
    elif [[ ${RETRY_FAIL:-} == yes ]]; then exit 66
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
mkdir "$RUNNER_TEMP/transfer"
for file in cache.tzst cache.tgz; do
  touch "$RUNNER_TEMP/transfer/$file"
  build
  grep -qx -- '-scheme App Name build' calls
  [[ ! -e grown ]]
  rm "$RUNNER_TEMP/transfer/$file"
done
FREE_KB=53000000 build
grep -qx -- '-scheme App Name build' calls
[[ ! -e grown ]]
for mode in fail unchanged; do
  RESIZE=$mode build
  grep -qx -- '-scheme App Name build' calls
  [[ ! -e grown ]]
  touch mounted
done
build
[[ -e mounted && -e grown ]]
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
CRASH=yes build && exit 1 || [[ $? == 65 ]]
[[ $(wc -l < calls) -eq 1 ]]
CAS_FREE_KB=0 ERROR='invalid Swift source' build && exit 1 || [[ $? == 65 ]]
[[ $(wc -l < calls) -eq 1 ]]
CAS_FREE_KB=0 CRASH=yes build
[[ $(wc -l < calls) -eq 2 ]]
grep -q 'COMPILATION_CACHE_ENABLE_CACHING=NO' calls
CAS_FREE_KB=0 CRASH=yes RETRY_FAIL=yes build && exit 1 || [[ $? == 66 ]]
[[ $(wc -l < calls) -eq 2 ]]
unset CACHE_HIT
rm grown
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
