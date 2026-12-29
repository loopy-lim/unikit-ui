#!/bin/bash
set -euo pipefail

volume="$GITHUB_WORKSPACE/.ios-compile-cache"
image="$RUNNER_TEMP/ios-compile-cache.sparseimage"
cas="$volume/cas"

has_space() {
  df -Pk "$RUNNER_TEMP" | awk -v budget="$1" 'NR == 2 && $4 * 1024 >= 50000000000 + budget { enough=1 } END { exit !enough }'
}

mounted() {
  local device parent
  [[ -f "$image" && ! -L "$image" && -d "$volume" && ! -L "$volume" ]] &&
    device=$(stat -f %d "$volume") && parent=$(stat -f %d "$GITHUB_WORKSPACE") &&
    [[ -n "$device" && -n "$parent" && "$device" != "$parent" ]]
}

case "$1" in
  prepare)
    if ! has_space 8000000000; then
      echo 'Skipping compiler cache: insufficient free space for 8 GB plus 50 GB reserve'
      exit 0
    fi
    if ! hdiutil info | awk '/\/ios-compile-cache[.]sparseimage/ { busy=1 } END { exit (busy != 0) }'; then
      echo '::warning::Cannot confirm previous cache volume is detached; skipping cache'
      exit 0
    fi
    [[ ! -e "$image" && ! -L "$image" ]] || exit 1
    mkdir "$volume"
    echo 'prepared=true' >> "$GITHUB_OUTPUT"
    # Leave room under 8 GB for the simultaneous actions/cache tarball in RUNNER_TEMP.
    hdiutil create -quiet -size 3700m -type SPARSE -fs APFS -volname UniKitCompile "$image"
    hdiutil attach -quiet -nobrowse -noautoopen -mountpoint "$volume" "$image"
    mounted || exit 1
    toolchain=$(xcodebuild -version | awk '/Build version/ { print $3 }')
    [[ $toolchain =~ ^[a-zA-Z0-9]+$ ]] || exit 1
    echo "toolchain=$toolchain" >> "$GITHUB_OUTPUT"
    ;;
  build)
    shift
    if [[ ${CACHE_READY:-} != true ]] || ! mounted ||
       [[ -L "$cas" || ( -e "$cas" && ${CACHE_HIT:-} != true ) ]]; then
      exec xcodebuild "$@"
    fi
    marker=$(mktemp "$RUNNER_TEMP/ios-cache-error.XXXXXX") || exec xcodebuild "$@"
    xcodebuild "$@" COMPILATION_CACHE_ENABLE_CACHING=YES \
      COMPILATION_CACHE_CAS_PATH="$cas" COMPILATION_CACHE_LIMIT_SIZE=3000000000 \
      COMPILATION_CACHE_ENABLE_DIAGNOSTIC_REMARKS=YES \
      CLANG_ENABLE_PREFIX_MAPPING=YES CLANG_ENABLE_PROJECT_PREFIX_MAPPING=YES 2>&1 |
      awk -v marker="$marker" '{
        print
        if (!seen && tolower($0) ~ /error:.*(compilation cache|[[:space:]]cas[ :]|[.]ios-compile-cache\/)/) {
          print 1 > marker
          seen=1
        }
      }' || {
        status=${PIPESTATUS[0]}
        if [[ $status == 0 || ! -s "$marker" ]]; then
          exit "$status"
        fi
        echo '::warning::Compiler cache unavailable; building without it'
        exec xcodebuild "$@" COMPILATION_CACHE_ENABLE_CACHING=NO
      }
    if [[ ${CACHE_HIT:-} != true && -d "$cas" && ! -L "$cas" ]] && has_space 4000000000 &&
       find "$cas" -exec stat -f '%HT %z' {} + |
         awk '/^Regular File / { bytes+=$NF; count++ } !/^(Directory|Regular File) / { bad=1 }
              END { exit (bad || !count || bytes + NR * 2048 > 3700000000) }'; then
      echo 'save=true' >> "$GITHUB_OUTPUT"
    fi
    ;;
  cleanup)
    if mounted && ! hdiutil detach -quiet "$volume"; then
      sleep 2
      hdiutil detach -quiet "$volume" || {
        echo '::warning::Cache volume is still busy; retrying cleanup after simulator tests'
        exit 1
      }
    fi
    if [[ -f "$image" && ! -L "$image" ]] &&
       hdiutil info | awk -v file="$image" 'index($0, file) { busy=1 } END { exit (busy != 0) }'; then
      rm -f "$image"
    fi
    ;;
  *) exit 2 ;;
esac
