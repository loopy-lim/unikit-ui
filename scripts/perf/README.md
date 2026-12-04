# 차트 상호작용 프로브

`chart-interaction.tsx`는 실제 `ChartContainer`와 선 시리즈, 브러시를 프로덕션 React DOM으로 마운트해요. 두 버전에 같은 프로브를 복사하고 각 소스 트리의 루트에서 빌드하세요. `before.js`와 `after.js`를 다른 경로에 저장해요.

```sh
bun build scripts/perf/chart-interaction.tsx --target browser --production --outfile /tmp/after.js
bun scripts/perf/run-chart-probe.ts /tmp/before.js /tmp/after.js
```

- 별도 Playwright Chromium 설치가 필요해요. 각 번들을 새 페이지에 올리고 같은 작업으로 한 차례 워밍업한 뒤 번갈아 측정해요. 0번 라운드만 getter로 값 접근을 세고, 시간 비교에는 보통 객체를 쓰는 1~5번 라운드만 써요.
- `ms`는 4,096행 차트에 합성 mousemove를 128번 보내 마커의 DOM 변경을 기다리는 총 시간이에요. 각 마커의 x·y와 마지막 선 경로가 맞지 않거나 DOM 변경이 없으면 실패해요. 페인트나 첫 로드는 포함하지 않아요.
- `dragMs`는 별도로 Chromium 마우스로 32단계 드래그를 보내 선택 영역이 나타나고 축소된 데이터 범위가 반영될 때까지의 실제 경과 시간이에요. 프레임에 맞춘 입력과 Playwright 대기도 포함해요. 구간의 행 수가 정확해야 통과해요.

## Android: JS가 멈춘 동안 선택 띠가 움직이는지 확인하기

`/perf`의 행 수를 2,048로, `JS 멈춤`을 켬(300/700ms)으로 두세요. 녹화 첫 프레임에는 아직 손을 대지 않아요. 화면 규격이 기존 프로브와 같은 320×640일 때의 예예요. 다른 화면에서는 먼저 차트 위치를 확인하고 좌표를 바꿔요.

```sh
adb -s "$SERIAL" shell screenrecord --time-limit 5 /sdcard/chart-brush.mp4 &
record=$!; sleep 1
adb -s "$SERIAL" shell input swipe 111 292 248 292 1800
wait "$record"
adb -s "$SERIAL" pull /sdcard/chart-brush.mp4 /tmp/chart-brush.mp4
python3 scripts/perf/chart-brush-video.py /tmp/chart-brush.mp4 \
  --from-x 111 --to-x 248 --sample-y 246 --duration-ms 1800
```

- `--sample-y`는 띠가 지나가되 막대·손가락·초기화 칩이 없는 플롯 내부 배경 한 줄이에요. 대비가 충분한 색을 사용해요. 검사는 코덱의 프레임 타임스탬프와 **실제로 색이 바뀐 영역의 끝**을 사용해요. 첫 이동·끝 도달·띠 소거를 모두 관측하고, 진행 구간이 입력 시간의 75~125%이며 관측된 최장 정지가 250ms 미만이어야 통과해요. 화면 녹화의 제한으로 120Hz나 JS 스레드 자체의 정지 시간을 증명하지는 않아요.
- 기존 Android 프로브의 행 수 검사를 별도로 사용해요. 이 예의 예상 범위는 `floor((248-72)*2048/216) - floor((111-72)*2048/216) + 1`행이에요(실제 플롯 기준). 칩 탭으로 전체 행이 복구되는지 확인해요. 반대 방향 드래그도 `--from-x`·`--to-x`를 뒤집어 검사해요. 12/2,048행, 정지 끔/켬을 나눠서 양방향을 반복하고 JS 피드백 경로와 같은 앱·화면·설정에서 대조해요.
- 이 동영상 검사는 줌·탭·취소 결과를 판정하지 않아요. 브러시+줌+툴팁 화면에서는 대각선 선택으로 x/y가 함께 바뀌고 작은 탭은 선택만 바꾸며, 칩/더블 탭은 축을 복원해야 해요. 드래그 도중 두 번째 손가락을 대서 취소하면 띠만 사라지고 축·행 수가 유지되어야 해요.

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

## Android 카탈로그 행 가상화

`30f1168` 기준의 Expo 실제 홈에서 [행 가상화 후보](evidence/catalog-row-windowing.patch)를 비교했어요. 후보는 `SectionList`의 셀을 카테고리에서 개별 행으로 바꾸고, `windowSize=5`로 실행해요. 동일한 60Hz API 35 x86_64 AVD(780×1688·320dpi·SwiftShader)에서 Hermes 릴리스 APK를 교체하며 워밍업 한 쌍 뒤 다섯 쌍을 번갈아 실행했어요. [APK·번들 해시와 시행별 원본](evidence/android-catalog-windowing.jsonl).

| 지표 | 기준 | 후보 |
| --- | ---: | ---: |
| 홈이 뜬 뒤 Android 뷰 수 | 504 | 342 |
| 세 번 스와이프의 `gfxinfo` p95, 실행별 중앙값(범위) | 16ms (16–16) | 26ms (24–34) |
| Android Activity 프로세스 콜드 시작 `am start -W TotalTime`, 중앙값(범위) | 925ms (887–999) | 1,272ms (1,173–1,321) |

`am start -W`는 첫 카탈로그 행이 픽셀로 보인 시점이 아니에요. 접근성 트리로 목록이 바뀌고 원래 위치로 돌아오는지 별도로 확인했어요. 기준·후보 모두 빠른 왕복 스크롤, 빈 결과 검색·초기화, Button 검색·데모 열기·되돌아오기를 세 번 통과했어요. 뷰 수는 줄었지만 이 후보의 스크롤과 시작 관측치는 나빠졌어요. 정확한 스레드별 원인은 분리하지 못했으므로 다른 목록이나 윈도 설정으로 일반화하지 않고, 카탈로그 구현도 변경하지 않았어요.

```sh
python3.11 scripts/perf/android-catalog-probe.py /tmp/base.apk /tmp/windowed.apk \
  --serial "$SERIAL" --avd "$AVD" --adb "$ADB" --aapt "$AAPT"
```

### 후속: 셀 단위와 렌더 창을 따로 비교

기준은 같은 `30f1168`의 Expo 홈이에요. 카테고리 셀과 이전 패치의 행 셀 각각에서 `windowSize=5`와 기본값 `21`을 비교해요. 행 후보는 테두리도 행별로 그리므로, 이 실험은 셀 단위와 행 스타일을 서로 분리하지 않아요. FlashList 같은 별도 엔진은 사용하지 않아요.

```sh
python3.11 scripts/perf/android-catalog-probe.py /tmp/group-21.apk /tmp/group-5.apk \
  /tmp/row-21.apk /tmp/row-5.apk --rounds 8 \
  --serial "$SERIAL" --avd "$AVD" --adb "$ADB" --aapt "$AAPT"
```

같은 트리에서 네 APK를 만드세요. `group-21`은 기준, `group-5`는 [카탈로그의 `windowSize`만 변경한 버전](../../apps/expo/app/index.tsx), `row-5`는 [이전 행 가상화 패치](evidence/catalog-row-windowing.patch), `row-21`은 행 가상화 패치의 `windowSize`만 `21`로 바꾼 버전이에요. `--stress-only`는 프레임 측정을 건너뛰고 빠른 스크롤로 카탈로그 마지막 안내까지 도달한 뒤 홈 맨 위로 돌아오는지, 검색 초기화와 데모 진입·복귀가 되는지 확인해요.

같은 60Hz API 35 x86_64 AVD에서 웜업 한 바퀴 뒤 네 조건의 순서를 회전하며 각 여덟 번 실행했어요. [시행별 원자료](evidence/android-catalog-tuning.jsonl).

| 셀 | 렌더 창 | `gfxinfo` p95 중앙값 (범위) | 홈이 뜬 뒤 프로세스 `Views:` |
| --- | ---: | ---: | ---: |
| 카테고리 | 21 | 16ms (16–16) | 504 |
| 카테고리 | 5 | 16ms (16–16) | 372 |
| 개별 행 | 21 | 24ms (22–36) | 492 |
| 개별 행 | 5 | 26ms (23–36) | 342 |

카테고리 단위를 유지하고 렌더 창만 줄였어요. p95는 그대로였고, 렌더한 프레임 695개 중 마감을 놓친 수는 기존 8개, 후보 9개였어요. `Views:`는 `dumpsys meminfo`에 나온 **앱 전체 뷰 객체 수**이며 가시 행 수나 메모리 바이트 수가 아니에요. 콜드 시작 범위가 겹쳐 더 빨라졌다고 판단하지 않았어요.

기준과 채택 후보는 각각 두 차례 맨 아래 안내까지 빠르게 스크롤한 뒤 맨 위로 돌아왔고, 검색 초기화 및 데모 진입·복귀도 통과했어요. 상태 표시줄을 제외한 첫 화면 픽셀은 같았어요. 별도 왕복 녹화에서는 후보의 디코딩된 프레임 473개에서 중앙 본문이 통째로 비는 화면은 없었어요. 녹화는 일부 프레임을 놓칠 수 있으므로 디스플레이 전체 프레임이나 짧은 부분 공백을 보장하지 않아요. [왕복 스트레스 원자료](evidence/android-catalog-tuning-stress.jsonl).

별도 [Perfetto 실행](evidence/android-catalog-tuning-profile.csv)에서 좁은 창으로 비교하면 행 후보의 Fabric 마운트 구간이 길어졌어요. 창을 21로 넓힌 행 후보에서도 `DrawFrames` 구간이 길었어요. 창 크기만으로 이전 회귀를 설명할 수 없으며, 행별 테두리·셀 래퍼 중 어느 쪽이 그리기 비용에 더 영향을 주는지는 분리하지 않았어요.

Perfetto는 프레임 수치를 재는 실행과 분리해요. 780×1688 AVD에서 카탈로그 홈이 뜬 상태로 [트레이스 설정](catalog-frame-trace.pbtxt)을 보내고 같은 스와이프를 실행해요. [Trace Processor 쿼리](catalog-frame-trace.sql)는 앱 프로세스만 골라 FrameTimeline 구분, 스레드별 CPU 시간과 `DrawFrames`·마운트 구간을 출력해요.

```sh
trace=/data/misc/perfetto-traces/unikit-catalog.pftrace
"$ADB" -s "$SERIAL" shell perfetto --background-wait --txt -c - -o "$trace" < scripts/perf/catalog-frame-trace.pbtxt
"$ADB" -s "$SERIAL" shell 'input swipe 390 1282 390 607 360 && input swipe 390 1282 390 607 360 && input swipe 390 1282 390 607 360'
"$ADB" -s "$SERIAL" shell "while [ ! -s $trace ]; do sleep 1; done"
"$ADB" -s "$SERIAL" pull "$trace" /tmp/unikit-catalog.pftrace
"$ADB" -s "$SERIAL" shell rm "$trace"
trace_processor query /tmp/unikit-catalog.pftrace -f scripts/perf/catalog-frame-trace.sql
```

### Legend List와 비교

Expo 카탈로그의 기존 React Native `SectionList`(`windowSize=5`)를 기준으로 잡고, [실험 패치](evidence/catalog-legend-list.patch)로 해당 화면의 리스트만 `@legendapp/list/section-list`로 바꿨어요. 검색, 카테고리별 데이터, 카드와 행 렌더러는 유지해요. Legend List 3.9.2에는 `recycleItems`를 켜고 `drawDistance` 기본값 250과 넓은 버퍼 768을 각각 적용해요. FlashList는 설치하지 않아요.

Android 60Hz API 35 x86_64 전용 AVD에서 워밍업 뒤 세 조건을 각 6회씩 순서를 바꿔 실행했어요. 세 릴리스 APK의 네이티브 라이브러리와 DEX는 바이트 단위로 일치했어요. 상태 표시줄을 제외한 첫 화면 픽셀과 접근성 요소의 이름·경계도 같았어요.

| 설정 | `gfxinfo` p95 중앙값 (범위) | 마감 누락 / 전체 프레임 | 첫 화면 후 프로세스 `Views:` |
| --- | ---: | ---: | ---: |
| React Native `SectionList`, 창 5 | 16ms (16–16) | 7 / 524 | 372 |
| Legend List, 거리 250 | 16ms (16–16) | 6 / 520 | 272 |
| Legend List, 거리 768 | 16ms (16–16) | 6 / 523 | 402 |

스크롤 개선은 확인하지 못했어요. 모든 시행에 같은 세 스와이프를 보냈고, 종료 화면의 행 범위는 한 시행에서 맨 위 기준 행이 한 줄 달랐던 것을 제외하면 같았어요. 입력이나 도착 행이 같더라도 실제 이동 거리와 중간 프레임이 같다는 뜻은 아니에요. 세 설정에서 모두 빠른 스크롤로 끝까지 갔다 돌아오고, 빈 검색 결과 초기화와 Button 상세 진입·복귀까지 두 번씩 통과했어요. 별도 왕복 녹화에서도 캡처된 프레임의 중앙 본문이 통째로 비는 장면은 없었어요. 녹화에서 빠진 프레임이나 부분 공백까지 보장하지 않아요. [APK 해시와 시행별 결과](evidence/android-catalog-legend-list.jsonl), [녹화 검증 집계](evidence/android-catalog-legend-fling.jsonl). `Views:`는 프로세스의 뷰 객체 수이고 RAM 바이트 수가 아니에요. Activity 콜드 시작 시간 범위도 겹쳤어요. [별도의 Perfetto 수집](evidence/android-catalog-legend-profile.csv)은 앱의 전체 추적 구간을 합산하므로 프레임 성능 차이와 혼용하지 않아요. 이 결과는 카테고리 셀을 재사용한 기존 카탈로그에 해당하며 개별 행이 많은 목록이나 iOS·실기기로 일반화하지 않아요. 앱 소스와 의존성은 교체하지 않았어요.

재현할 때는 `30f1168`에 앞 절의 카테고리 `windowSize=5` 변경만 적용한 복사본을 사용하세요. 복사본의 `apps/expo`에서 `bun add --exact @legendapp/list@3.9.2`를 실행해요. 같은 생성 Android 프로젝트에서 기준 APK, 실험 패치의 APK, 패치의 `drawDistance`만 250으로 바꾼 APK를 `NODE_ENV=production CI=1 ./gradlew :app:assembleRelease -PreactNativeArchitectures=x86_64`로 각각 빌드해요.

```sh
python3.11 scripts/perf/android-catalog-probe.py /tmp/section-list.apk \
  /tmp/legend-list-250.apk /tmp/legend-list-768.apk --rounds 6 --stress-cycles 2 \
  --serial "$SERIAL" --avd "$AVD" --adb "$ADB" --aapt "$AAPT"
```

카테고리 묶음과 별개로, [복잡한 개별 행 1만·5만 개 비교](../../experiments/long-list/README.md)에서는 React Native `FlatList`를 기준으로 검증했어요. 이 실험에서도 앱에 Legend List를 도입하지 않았어요.

아래 릴리스 검사도 `--serial`과 `--avd`가 일치하는 **전용 AVD**에서만 실행하세요. 파일 삭제는 시드 문서·녹화 임시 파일에 한정하지만, APK는 `install -r`으로 교체하고 원래 APK로 복원하지 않아요. `SERIAL`은 그 AVD의 `emulator-*` 일련번호, `AVD`는 이름, `ADB`와 `AAPT`는 Android SDK 실행 파일 경로예요.

## Android 차트 브러시 JS 부하

`/perf`의 JS 멈춤 토글은 700ms 주기 중 300ms 동안 JS 스레드를 붙잡아요. [영상 프로브](android-chart-brush-stress.py)는 두 APK에서 각각 12행과 2,048행을 1.8초 동안 양방향 드래그해요. 녹화 픽셀로 선택 영역이 이동하고 사라지는지 확인하고, 접근성 트리로 선택 행 수와 초기화를 확인해요. 다섯 쌍에서 기존 경로는 10회 모두 250ms 이상의 픽셀 이동 공백이 나왔고, UI 스레드 미리보기 후보는 10회 모두 그런 공백 없이 선택·초기화에 성공했어요. Android 60Hz AVD의 입력 부하 검사이며 화면 FPS나 실기기 지연 측정은 아니에요. [시행별 결과](evidence/android-chart-brush-stress.jsonl).

```sh
python3.11 scripts/perf/android-chart-brush-stress.py /tmp/base.apk /tmp/brush.apk /tmp/brush-videos \
  --serial "$SERIAL" --avd "$AVD" --adb "$ADB" --aapt "$AAPT"
```

기존 컴포넌트 상세 페이지는 스크롤 안에서 대각선 줌을 지원해요. 드라이버를 그 화면에도 연결했더니 Android 부모 스크롤이 대각선 제스처를 가져갔어요. 앱 전체에 제스처 루트를 두는 후보는 같은 입력에서 네이티브 예외가 발생했어요. 둘 다 철회했어요. 상세 페이지는 기존 경로를 유지하고, 새 드라이버는 현재 `/perf`에만 연결해요. 최종 APK에서 상세 페이지의 대각선 드래그가 6행에서 4행으로 바뀌는지 재확인했고, `/perf`의 [최종 확인 1쌍](evidence/android-chart-brush-final.jsonl)도 통과했어요. `/perf`에 Android `ACTION_CANCEL`을 보냈을 때에는 보이던 선택 영역이 사라지고 원래 12행이 유지됐어요. 다중 터치 취소는 검증하지 않았어요.

## 긴 Markdown 문서의 편집과 저장

[노트 프로브](editor-input-probe.mjs)는 에디터 프로덕션 HTML 두 개를 Chromium에서 실행해요. 제목·목록·인용·코드가 있는 작업 노트(745블록)에서 실제 `beforeinput`부터 모의 WebView 수신기가 JSON을 파싱할 때까지 재요. 프로파일에서 Markdown 변환과 인라인 서식 처리 비용을 확인한 뒤, 바뀌지 않은 블록의 Markdown과 글자 수만 재사용하도록 바꿨어요.

7쌍에서 실행별 입력 p50 중앙값은 5.5ms(4.9–12.0)와 2.0ms(1.8–5.2)였어요. 첫 편집 시간 범위는 겹쳤어요. 매 실행 217건의 스냅샷은 바이트 단위로 일치했고 전송량도 같았어요. 이 결과는 RN 브리지, 디스크 저장, 첫 픽셀을 포함하지 않아요. [시행별 결과](evidence/editor-notebook-chromium.jsonl).

```sh
bun scripts/perf/editor-input-probe.mjs /tmp/base-editor.html /tmp/candidate-editor.html
python3.11 scripts/perf/android-editor-stress.py /tmp/mobile-release.apk \
  --serial "$SERIAL" --avd "$AVD" --adb "$ADB" --aapt "$AAPT"
```

Android 검사는 전용 AVD에서 `adb root`로 고유한 Markdown 파일을 하나 시드해요. 실제 UniKit Markdown 화면을 열고 키 입력 직후 툴바 뒤로 가기, 시스템 뒤로 가기, Home 전환을 반복해요. Home 경로의 저장은 앱을 다시 열기 전에 확인해요. 저장 파일은 첫 회부터 시드 내용과 삽입한 문자열을 합친 예상 결과에 바이트 단위로 일치해야 해요. 검사를 끝내면 이 파일만 지워요. OS가 RN에 전달하기 전에 프로세스를 강제로 종료한 입력까지 보존하는 검사는 아니에요.

기존 릴리스에서는 빠른 입력 뒤 툴바 뒤로 가기에서 마지막 `z`가 빠졌고, Home 전환 뒤에는 새 입력이 디스크에 저장되지 않는 경우를 확인했어요. 최종 릴리스는 58,353바이트 문서에서 세 동작을 두 번씩 반복해 모두 저장 파일과 본문이 일치했어요. `--renderer-recovery`를 추가한 별도 시행에서는 앱 프로세스를 유지한 채 해당 앱 WebView 렌더러만 종료했어요. 새 렌더러에서 이전 내용이 보였고, 이어서 입력한 문자열까지 정확히 저장됐어요. [릴리스 증거](evidence/android-editor-lifecycle.jsonl).
