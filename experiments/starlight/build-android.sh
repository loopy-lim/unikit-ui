#!/usr/bin/env bash
set -euo pipefail
lab=$(cd -- "$(dirname -- "$0")" && pwd)
root=$(git -C "$lab" rev-parse --show-toplevel)
: "${ANDROID_HOME:?Set ANDROID_HOME}"
ndk=${ANDROID_NDK_HOME:-"$ANDROID_HOME/ndk/27.1.12297006"}
abi=${ANDROID_ABI:-x86_64}
case "$abi" in arm64-v8a|x86_64) ;; *) echo 'Use arm64-v8a or x86_64' >&2; exit 2;; esac
jobs=${BUILD_JOBS:-6}
cache=${XDG_CACHE_HOME:-"$HOME/.cache"}/unikit-starlight
mkdir -p "$cache"
run=$(mktemp -d "$cache/run-XXXXXXXX")
printf 'Isolated build: %s\n' "$run"
rev=a8e333c457e288831bcd59bc250f4027c8c98df9
lynx=$run/lynx
git init -q "$lynx"
git -C "$lynx" remote add origin https://github.com/lynx-family/lynx.git
git -C "$lynx" sparse-checkout set base/include base/src core/base core/style core/include/starlight_standalone core/renderer/starlight core/services/starlight_standalone third_party/rapidjson tools/css_generator
git -C "$lynx" fetch -q --depth=1 --filter=blob:none origin "$rev"
git -C "$lynx" checkout -q --detach FETCH_HEAD
test "$(git -C "$lynx" rev-parse HEAD)" = "$rev"
cmake -S "$lab/cpp" -B "$run/host" -G Ninja -DCMAKE_CXX_COMPILER=clang++ -DCMAKE_BUILD_TYPE=Release -DLYNX_SOURCE_DIR="$lynx"
cmake --build "$run/host" --parallel "$jobs"
ctest --test-dir "$run/host" --output-on-failure
cmake -S "$lab/cpp" -B "$run/ndk" -G Ninja -DCMAKE_BUILD_TYPE=Release -DLYNX_SOURCE_DIR="$lynx" \
  -DCMAKE_TOOLCHAIN_FILE="$ndk/build/cmake/android.toolchain.cmake" -DANDROID_PLATFORM=android-24 -DANDROID_ABI="$abi" -DANDROID_STL=c++_static
cmake --build "$run/ndk" --parallel "$jobs"
mkdir "$run/ui"
(cd "$root" && git ls-files --cached --others --exclude-standard --deduplicate -z | tar --null -T - -cf -) | tar -C "$run/ui" -xf -
app=$run/ui/apps/expo
module=$app/modules/unikit-starlight
mkdir -p "$app/modules"
test ! -e "$module" && test ! -e "$app/app/starlight-lab.tsx" && test ! -e "$app/app/starlight-load.tsx" || { echo 'Lab path already in use' >&2; exit 1; }
cp -R "$lab/module" "$module"
cp "$lab/starlight-lab.tsx" "$lab/starlight-load.tsx" "$app/app/"
main=$module/android/src/main
mkdir -p "$main/jniLibs/$abi" "$main/assets/starlight-licenses"
cp "$run/ndk/libunikit_starlight.so" "$main/jniLibs/$abi/"
cp "$lynx/LICENSE" "$lynx/NOTICE" "$main/assets/starlight-licenses/"
cp "$lynx/base/include/fml/LICENSE" "$main/assets/starlight-licenses/FML-LICENSE"
cp "$lynx/third_party/rapidjson/license.txt" "$main/assets/starlight-licenses/RapidJSON-LICENSE"
(cd "$run/ui" && bun install --frozen-lockfile)
cd "$app"
bun -e 'const file="app.json", {expo}=await Bun.file(file).json(); expo.android.package="kr.ll3.unikitstarlightlab"; expo.scheme="unikitstarlight"; await Bun.write(file, JSON.stringify({expo}, null, 2));'
export NODE_ENV=production CI=1
../../node_modules/.bin/expo prebuild --platform android --no-install
cd android
./gradlew :app:assembleRelease "-PreactNativeArchitectures=$abi" --max-workers="$jobs" --console=plain
printf 'APK (%s): %s\n' "$abi" "$PWD/app/build/outputs/apk/release/app-release.apk"
