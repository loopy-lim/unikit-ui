# 차트 상호작용 프로브

`chart-interaction.tsx`는 실제 `ChartContainer`와 선 시리즈, 브러시를 프로덕션 React DOM으로 마운트해요. 두 버전에 같은 프로브를 복사하고 각 소스 트리의 루트에서 빌드하세요. `before.js`와 `after.js`를 다른 경로에 저장해요.

```sh
bun build scripts/perf/chart-interaction.tsx --target browser --production --outfile /tmp/after.js
bun scripts/perf/run-chart-probe.ts /tmp/before.js /tmp/after.js
```

- 별도 Playwright Chromium 설치가 필요해요. 각 번들을 새 페이지에 올리고 같은 작업으로 한 차례 워밍업한 뒤 번갈아 측정해요. 0번 라운드만 getter로 값 접근을 세고, 시간 비교에는 보통 객체를 쓰는 1~5번 라운드만 써요.
- `ms`는 4,096행 차트에 합성 mousemove를 128번 보내 마커의 DOM 변경을 기다리는 총 시간이에요. 각 마커의 x·y와 마지막 선 경로가 맞지 않거나 DOM 변경이 없으면 실패해요. 페인트나 첫 로드는 포함하지 않아요.
- `dragMs`는 별도로 Chromium 마우스로 32단계 드래그를 보내 선택 영역이 나타나고 축소된 데이터 범위가 반영될 때까지의 실제 경과 시간이에요. 프레임에 맞춘 입력과 Playwright 대기도 포함해요. 구간의 행 수가 정확해야 통과해요.

## 8d9e890 대비 결과

동일 호스트의 Chromium에서 교대로 5회, 검증 실패 0건이었어요. 포인터 이동마다 다시 계산하던 시리즈 경로와 접근성 요약을 정적인 차트 본체에 남겨 두고 마커·툴팁·브러시만 각 상태를 구독하도록 바꿨어요.

| 경로 | 변경 전 중앙값 (범위) | 변경 후 중앙값 (범위) |
|---|---:|---:|
| 128회 hover → DOM 반영 | 77.1 ms (68.2–85.9) | 4.0 ms (3.7–5.3) |
| 32단계 브러시 → 범위 확정 | 553.4 ms (546.9–557.3) | 554.3 ms (546.4–555.7) |

별도 계수에서 hover 128회의 데이터 값 조회는 1,048,704회에서 128회로 줄었어요. 선 렌더와 요약 계산이 하던 전체 순회 두 번이 사라지고, 마커 위치를 정하는 한 행만 읽어요. 이는 데이터 조회 수이지 FPS가 아니에요. 프레임 간격에 맞춰 입력한 브러시의 총 소요 시간에는 측정 가능한 개선이 없었어요. Android에서는 `unikitexpo://perf`에서 12행 → 드래그 후 7행 → 초기화 후 12행 전환만 검증했어요. 이 웹 측정으로 RN 프레임 시간, 실기기의 배터리 소모나 전체 앱의 성능 배수를 추정하지 않아요.

## Android 릴리스: 2,048행 막대 첫 표시와 브러시

Android API 35 x86_64 에뮬레이터(320×640, 프레임 간격 16.67ms)의 `unikitexpo://perf`에서 확인했어요. A는 위에서 설명한 피드백 분리까지 적용된 개별 Rect 렌더러이고 B는 단색 막대 경로 묶음과 제스처 래퍼 분리를 적용한 렌더러예요. 두 빌드 모두 같은 2,048개 값을 그려요. 투명도·그라데이션·사용자 클래스·토큰 클래스와 작은 데이터는 원래 Rect를 써요. 막대 모양은 보존하지만 Android의 둥근 사각형과 SVG 경로의 가장자리 안티앨리어싱은 픽셀 단위로 동일하지 않아요.

| 측정 경로 | 변경 전 | 변경 후 |
|---|---:|---:|
| 12 → 2,048행 탭부터 조밀한 막대 픽셀 관측까지, 중앙값 (5회 범위) | 342.4ms (324.6–381.1) | 120.5ms (113.1–166.1) |
| 밀집 화면 전체 Android View 수 (`dumpsys meminfo`) | 2,145 | 135 |
| 480ms 드래그 중 `gfxinfo` 지연 프레임 / 렌더 프레임, 5회 합 | 20/132 | 6/146 |

각 APK 설치와 앱 실행 후 큰 차트로 한 번 왕복하고 측정했어요. 탭 시간에는 ADB 입력·캡처 전송과 샘플 간격도 포함되므로 앱 시작 시간이나 정확한 첫 프레임 타임스탬프가 아니에요. 같은 캡처에서 막대 내부의 RGB와 외부 배경을 확인하고, 드래그 후 행 수와 초기화 후 2,048행 복구를 검사했어요. 5쌍 모두 성공했고 원래 개발 APK 복원 후 SHA-256 일치도 확인했어요. [A/B 원자료](evidence/android-bars-release.jsonl)의 `sha256`은 APK 해시예요. 두 JS 번들 해시 접두사는 `20576afa3069`와 `6f1d24acbe8b`예요.

추가로 경로의 절대좌표를 상대좌표로 줄여 같은 방식으로 [5쌍을 비교](evidence/android-bars-path-encoding.jsonl)했어요. 첫 표시 중앙값 125.1ms(112.5–163.1)와 111.9ms(109.0–125.2), 지연 프레임 6/145와 5/146이었어요. 단축 폭이 반복 편차보다 작고 뷰 수도 변하지 않아 이 변경은 채택하지 않았어요. 마지막 빌드의 Hermes 번들 해시가 채택된 B와 같은 것도 확인했어요.

재현하려면 동일한 성능 화면을 포함한 기준·후보 APK를 별도로 보관해요. 각 앱의 Android 프로젝트를 생성한 뒤 `ANDROID_HOME`과 `NODE_ENV=production`을 지정하고 `./gradlew :app:assembleRelease -PreactNativeArchitectures=x86_64`로 빌드해요. `with-workspace-bundle-inputs.cjs`가 없는 예전 리비전에서는 앱 바깥의 패키지 변경이 Gradle 입력에 없으므로 번들 태스크를 명시적으로 다시 실행해야 해요. 새 설정에서는 공유 소스 하나를 바꿨을 때 `unikitSources ... has changed`, 무변경 재실행에서는 `UP-TO-DATE`를 확인했어요.

```sh
python3.11 scripts/perf/android-chart-probe.py --serial emulator-5556 \
  --adb "$ANDROID_HOME/platform-tools/adb" --aapt "$ANDROID_HOME/build-tools/36.0.0/aapt" \
  /tmp/baseline.apk /tmp/candidate.apk
```

프로브는 같은 application ID의 비디버그 APK와 서로 다른 JS 번들만 허용해요. 지정한 에뮬레이터에 단일 APK가 설치돼 있어야 하며, 데이터 삭제 없이 `install -r`을 쓰고 종료 시 원래 APK를 복원해요. 이 화면의 좌표와 픽셀 검사를 쓰므로 실기기나 다른 화면 크기에는 그대로 적용하지 않아요.
