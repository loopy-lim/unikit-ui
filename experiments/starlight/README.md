# Android C++ / Starlight 실험

UniKit Expo 쇼케이스에 **기간 선택 버튼 행 하나**를 추가해요. RN/Fabric의 Yoga가 행의 바깥 크기를 정하면, 그 안에서는 Lynx [Starlight standalone](https://github.com/lynx-family/lynx/tree/a8e333c457e288831bcd59bc250f4027c8c98df9/core/services/starlight_standalone)의 실제 `SLNodeCalculateLayout`이 자식 사각형을 계산해요. Kotlin은 결과를 Android `Button.measure`·`layout`에 쓰고, 누른 버튼의 인덱스만 RN으로 보내요. 자식마다 React 컴포넌트나 uniwind 스타일을 생성하지 않아요. 호스트 크기·개수·방향이 같으면 직전 좌표를 재사용해요.

이것은 RN의 레이아웃 엔진 교체나 범용 `className` → C++ 컴파일러가 아니에요. 같은 폭의 버튼 0–16개, 고정 간격·명시한 호스트 크기가 계약이에요. 임의의 RN 자식, 텍스트 고유 크기 측정, iOS·웹 렌더러는 구현하지 않았어요. 기본 Expo 앱·npm 패키지·복사형 레지스트리에는 새 모듈이 들어가지 않아요.

## 릴리스 APK로 재현

Linux, Git, Python 3, Clang++, CMake 3.22+, Ninja, Bun, Android SDK·NDK 및 이 저장소의 Android 릴리스 빌드 환경이 필요해요. 저장소 루트에서 실행하세요.

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
bash experiments/starlight/build-android.sh
```

스크립트는 매번 `~/.cache/unikit-starlight/run-*`(또는 `$XDG_CACHE_HOME` 아래)에 **현재 작업 트리의 복사본**을 만들어요. SHA가 고정된 Lynx 소스를 받아 C++ 계약 테스트를 실행하고 NDK로 `.so`를 컴파일해요. 로컬 Expo 모듈과 테스트 라우트는 복사본에만 추가해요. 마지막 줄에 `kr.ll3.unikitstarlightlab` 릴리스 APK 경로가 나와요. 설치·배포는 하지 않아요. 기본 ABI는 `x86_64`이고 `ANDROID_ABI=arm64-v8a`로 바꿀 수 있어요. 다른 NDK는 `ANDROID_NDK_HOME`으로 지정해요.

`unikit` AVD를 `emulator-5554`에 띄운 뒤:

```bash
"$ANDROID_HOME/platform-tools/adb" -s emulator-5554 install -r /path/to/app-release.apk
python3 experiments/starlight/verify-android.py
```

검사는 `unikitstarlight:///starlight-lab`으로 들어가 버튼 세 개의 네이티브 역할과 경계를 읽어요. 월간 선택 → 순서 전환 → 너비 전환 → 주간 선택을 수행하고, RN 텍스트가 실제로 바뀌었는지와 버튼 크기·간격·정렬을 확인해요. x86_64 릴리스 에뮬레이터에서 통과했어요(버튼 너비 228 → 168px). arm64는 `.so` 교차 컴파일까지만 확인했어요. 실험을 끝낸 뒤 해당 `run-*` 복사본을 삭제해도 돼요.

## Yoga와 비교

실험 APK에 Yoga 비교 엔진을 더 넣지는 않아요. 아래는 **호스트 Linux C++ 비교**예요. `RUN`은 빌드 스크립트 첫 줄에 나온 절대 경로예요.

```bash
cmake -S experiments/starlight/compare -B "$RUN/compare" -G Ninja \
  -DCMAKE_BUILD_TYPE=Release -DCMAKE_CXX_COMPILER=clang++ \
  -DLYNX_SOURCE_DIR="$RUN/lynx" \
  -DYOGA_SOURCE_DIR="$PWD/node_modules/react-native/ReactCommon/yoga"
cmake --build "$RUN/compare" --target compare_segments --parallel 6
"$RUN/compare/compare_segments"
```

양쪽 모두 세 자식 트리를 생성하고 폭·방향을 설정한 뒤 배치, 좌표 읽기, 해제까지 실행해요. 240–400 너비의 LTR·RTL 좌표 전체가 일치해야 측정을 시작해요. 워밍업 후 7회씩 순서를 바꾸어 회당 20,000번 실행하고 체크섬을 검증해요. 이번 실험에서 한 행당 중앙값은 Yoga 1.29µs(1.24–1.39), Starlight 1.24µs(1.20–1.29)로 범위가 겹쳤어요. [시행별 원자료](compare/run-linux-x86_64.csv). 이 비교에는 Android JNI, RN 마운트, 네이티브 버튼 생성·그리기가 없으므로 앱 전체 성능 수치는 아니에요. 엔진을 바꾸면 더 빠르다는 결론은 내리지 않았어요.

## CPU를 제한한 Android 화면 비교

`starlight-load` 라우트는 같은 릴리스 APK에서 같은 데이터(64행 × 기간 버튼 3개)를 두 가지로 표시해요. `yoga`는 UniKit `Pressable`·`Text`, `starlight`는 Kotlin `SegmentRow`와 Android `Button`이에요. 양쪽 모두 52dp 행·8dp 간격, 같은 리스트·스크롤 영역·선택 상태를 써요. `windowed`는 `FlatList`(처음 16행, 배치 8, 윈도 5), `eager`는 `ScrollView`(64행 동시 마운트)예요. 버튼의 그리기 비용, React 자식 수, 텍스트 계층도 달라지므로 이 결과를 두 C++ 레이아웃 엔진의 속도 차이로 볼 수 없어요.

아래는 Linux systemd 사용자 서비스와 cgroup v2용이에요. **5554가 비어 있고 `unikit` AVD가 꺼져 있을 때만** 시작하세요. `CPUQuota=150%`는 QEMU·소프트웨어 렌더러를 포함한 서비스 전체에 100ms마다 CPU 시간 150ms를 할당해요. `taskset`만으로는 일부 렌더러 스레드가 affinity를 다시 설정할 수 있어요. 이 API 35 시스템 이미지는 1536MiB를 요청해도 2560MiB로 올리므로 실제 적용값으로 실행해요. 특정 저가폰의 성능이나 메모리 압박을 재현한 것은 아니에요.

```bash
systemd-run --user --unit=unikit-limited --collect \
  -p CPUQuota=150% -p CPUQuotaPeriodSec=100ms \
  "$ANDROID_HOME/emulator/emulator" -avd unikit -port 5554 -read-only \
  -cores 2 -memory 2560 -vsync-rate 60 -gpu swiftshader_indirect \
  -no-window -no-audio -no-snapshot -no-boot-anim
adb="$ANDROID_HOME/platform-tools/adb"
"$adb" -s emulator-5554 wait-for-device
until [ "$("$adb" -s emulator-5554 shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 1; done
"$adb" -s emulator-5554 emu avd name  # unikit 확인 후 진행
"$adb" -s emulator-5554 shell wm dismiss-keyguard
"$adb" -s emulator-5554 install -r /path/to/app-release.apk
python3 experiments/starlight/compare/limited-android.py /tmp/unikit-limited-results
"$adb" -s emulator-5554 emu kill
```

하네스는 게스트 코어·RAM 상한·vsync, API·해상도·밀도, QEMU가 속한 서비스의 실제 `cpu.max`를 확인하고 설치된 APK 해시를 기록해요. 조합별 1회 워밍업(0회차) 뒤 6회씩 순서를 교대해요. 매번 앱을 강제 종료하지만 시스템·파일 캐시는 지우지 않아요. `render_to_target_layout_ms`는 화면 함수 진입부터 목표 행(16번째 또는 64번째)의 **바깥 View** `onLayout`이 JS에 전달될 때까지예요. `process_to_target_layout_ms`는 Android 프로세스 시작 이벤트부터 같은 마커까지예요. 어느 쪽도 버튼이 화면에 그려진 시점은 아니에요. `activity_launch_ms`는 `am start -W`를 별도로 기록한 값이에요.

첫 화면의 버튼 역할을 확인한 뒤 `gfxinfo`를 초기화하고 정해진 좌표에서 같은 스와이프를 두 번 실행해요. 프레임 시간 p95는 `gfxinfo`의 히스토그램 값이에요. 지연 프레임 수는 매 시행의 전체 프레임 수와 함께 읽으세요. 실제 스크롤 도착 행은 입력 이벤트 전달·플링에 따라 다를 수 있어서 원자료에 남겨요. 이후 보이는 버튼을 누르고 RN 선택 문구가 그 행의 값으로 바뀌어야 시행이 성공해요.

### 제한 환경 결과

아래는 780×1688, 320dpi, API 35 x86_64, SwiftShader, 60Hz, 2 vCPU, 게스트 `MemTotal: 2532420 kB`에서 얻었어요. 설치된 APK SHA-256은 `ded6ed024dc386ad07d85495ac2a8886afe9cddddbe26524ba8a23059ac042bd`예요. 측정 중 cgroup 할당 주기 2,908회 중 1,536회에서 CPU 제한이 실제로 작동했어요. 워밍업 4회와 본측정 24회 모두 스크롤·선택 상태 검증에 성공했어요. 표는 **6회 중앙값 (최소–최대)**이며 단위는 ms예요. [워밍업을 포함한 시행별 CSV](compare/run-android-limited.csv).

| 목록 | 행 구현 | 화면 함수 → 목표 행 레이아웃 통지 | 프로세스 시작 → 같은 통지 | 스크롤 프레임 p95 |
|---|---|---:|---:|---:|
| 가상 | RN/Yoga | 31.5 (28–41) | 879 (829–1680) | 73 (65–77) |
| 가상 | Starlight | 26.5 (26–34) | 994 (875–1292) | 89 (85–93) |
| 전체 | RN/Yoga | 80 (57–92) | 1236.5 (879–1257) | 67 (57–77) |
| 전체 | Starlight | 40.5 (30–41) | 910 (802–1065) | 87 (77–93) |

64행을 한꺼번에 만들면 Starlight 행에서 화면 함수 진입 후 레이아웃 통지까지는 일관되게 짧았어요. 가상 목록에서는 그 차이가 작고 시작 시간의 범위도 겹쳤어요. 스크롤은 두 목록 모두 Starlight 행이 더 느렸어요. 가상 목록의 지연 프레임 비율(시행별 비율의 중앙값)은 RN 25.0%, Starlight 32.1%였어요. 마지막 첫 가시 행은 RN 24–25, Starlight 13–24여서 같은 거리만큼 움직인 비교가 아니라 같은 입력을 준 비교예요. 전체 목록에선 양쪽 모두 마지막 첫 가시 행의 중앙값이 24였어요.

별도 `atrace sched gfx view`로 전체 목록을 시작했을 때 RN 행은 JS 스레드, Starlight 행은 RenderThread가 앱 스레드 중 CPU 시간을 가장 많이 썼어요. 이 관찰만으로 스크롤 지연을 JNI나 Starlight 계산 탓으로 분리할 수는 없어요. 가시 행을 실제로 그린 시각, 실기기 GPU, JNI 단독 비용은 측정하지 않았어요. 현재 가상 목록의 기본 행을 바꿀 근거는 없어요.

## 배포 경계

Starlight가 없는 기존 바이너리에 JS OTA만 보내서는 이 기능이 생기지 않아요. 해당 ABI의 `.so`와 Expo 모듈이 포함된 새 바이너리가 먼저 필요해요. 이후에 같은 네이티브 계약 안의 JS를 OTA로 바꿀 수 있어요. 이 실험에서는 운영 업데이트 서버나 스토어에 배포하지 않아요.
