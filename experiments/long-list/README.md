# 복잡한 작업지시 목록 A/B

같은 Expo(Android) 릴리스 APK에서 React Native `FlatList`와 Legend List 3.9.2를 비교해요. 1만 또는 5만 개 설비 작업지시를 만들고, 한 번에 화면에 보이는 범위만 렌더링해요. 세 가지 높이의 카드, 로컬 JPEG 36개, 제목·팀·상태·긴 설명·저장 버튼을 공유해요. 실제 서버 데이터나 네트워크 이미지에 대한 시험은 아니에요.

- `FlatList`는 `getItemLayout`으로 정확한 행 높이와 오프셋을 받고 스크롤 창은 3뷰포트예요. `LegendList`는 같은 높이를 `getFixedItemSize`로 받고 `drawDistance=720`dp, `getItemType`, `recycleItems`를 써요. 화면 높이 약 660dp에서 한 화면 안팎을 양쪽에 미리 그리도록 맞춘 설정이지 동일 개수의 셀을 보장하지는 않아요.
- 검색과 ID별 저장 상태는 엔진 밖에 있어요. 중간으로 이동하면 첫 번째 행의 저장 표시가 다른 행으로 옮겨가지 않아야 하고, 위로 돌아오면 원래 행이 저장된 상태여야 해요. 마지막 ID를 검색하면 결과는 한 건이어야 해요.

## 릴리스 빌드와 재현

격리된 저장소 복사본에만 실험을 넣어요. 아래는 `30f1168`에서 시작하는 재현 예시예요. 측정 APK는 그 커밋에서 만든 이전 카탈로그 실험 복사본에 이 라우트를 넣어 빌드했어요. 두 엔진이 같은 APK를 쓰고 스크롤 전에 카탈로그 홈을 열지 않아요. Bun, Android SDK·JDK, ImageMagick과 Python이 필요해요. 녹화 검사에는 FFmpeg도 필요해요.

```sh
LAB=$(mktemp -d "$HOME/.cache/unikit-long-list.XXXXXX")
git archive 30f1168 | tar -x -C "$LAB"
(cd "$LAB" && bun install --frozen-lockfile)
bash experiments/long-list/stage.sh "$LAB"
(cd "$LAB/apps/expo" && bun run typecheck && CI=1 bun x expo prebuild --platform android --no-install)
(cd "$LAB/apps/expo/android" && NODE_ENV=production CI=1 ./gradlew :app:assembleRelease -PreactNativeArchitectures=x86_64)
APK="$LAB/apps/expo/android/app/build/outputs/apk/release/app-release.apk"
```

전용 API 35 x86_64 AVD의 일련번호와 이름을 확인하고 실행해요. 이 실험은 780×1688px, 320dpi, 60Hz, SwiftShader에서 수행했어요. 릴리스 APK를 설치하면 해당 AVD의 Expo 쇼케이스 APK를 교체해요. 공용 기기에서는 실행하지 마세요.

```sh
ADB="$ANDROID_HOME/platform-tools/adb"
AAPT="$ANDROID_HOME/build-tools/36.0.0/aapt"
"$ADB" -s "$SERIAL" install -r "$APK"
python3 -B experiments/long-list/verify-android.py "$APK" --serial "$SERIAL" --avd "$AVD" --adb "$ADB" --aapt "$AAPT" --rounds 6
python3 -B experiments/long-list/verify-android.py "$APK" --serial "$SERIAL" --avd "$AVD" --adb "$ADB" --aapt "$AAPT" --mode capture --record-dir /tmp/unikit-long-list-video
```

성능 모드는 워밍업 한 쌍을 제외하고 순서를 바꾸며 각각 6회 실행해요. 같은 스와이프 3회의 `gfxinfo`, 도착 행 ID와 정착 후 메인 프로세스 PSS를 기록해요. `am start -W`는 Activity 시작 시간이고 첫 픽셀이 아니에요. 스크롤 후 도착한 ID가 같아도 모든 중간 프레임이 같다는 뜻은 아니에요. 기능 검사와 녹화는 프레임 측정과 분리해요. 녹화가 실제 목록 이동을 담았는지 먼저 확인하고, 디코딩된 프레임에서 목록 영역이 거의 통째로 비는지 검사해요. 녹화가 놓친 프레임이나 부분 공백은 검출하지 못해요.

## 60Hz 에뮬레이터 관측

기본 설정은 크기·엔진별 6회예요. 같은 릴리스 APK(`0ddaa3f2542d…`)에서 모든 프레임 측정의 도착 범위가 `WO-00012`~`WO-00015`였어요. 5만 행 첫 화면은 엔진명이 표시된 헤더를 빼면 픽셀이 같았어요. [시행별 원자료](evidence/android-default.jsonl).

| 데이터 | 엔진 | 스크롤 p95 중앙값 (범위) | 마감 누락 / 프레임 합 | PSS 중앙값 (범위) |
| --- | --- | ---: | ---: | ---: |
| 1만 행 | FlatList | 16ms (16–16) | 8 / 634 | 120.3MiB (120.1–121.4) |
| 1만 행 | Legend List | 20ms (16–29) | 12 / 631 | 125.4MiB (125.0–126.2) |
| 5만 행 | FlatList | 16ms (16–16) | 10 / 631 | 141.4MiB (141.3–142.3) |
| 5만 행 | Legend List | 19.5ms (17–22) | 13 / 630 | 150.9MiB (149.7–152.5) |

두 엔진 모두 중간 행 이동, 저장 표시 누출 방지, 맨 위 복귀 후 저장 표시 유지, 마지막 ID 단건 검색을 통과했어요. [별도 빠른 플링 녹화](evidence/android-fling.jsonl)에서는 네 조건 모두 영상 속 이동을 확인했고, 목록 영역이 거의 통째로 비는 캡처는 없었어요. 이는 같은 실행 내 상태 검증이며 앱을 종료한 뒤 저장 상태가 유지되는지는 테스트하지 않아요. Legend List의 뷰 객체는 더 적었지만 앱 프로세스 PSS는 더 컸어요. PSS는 프로세스 전체의 스냅샷이고 리스트나 이미지 캐시 하나의 비용이 아니에요.

[별도 Perfetto 수집](evidence/android-profile.csv)에서는 5만 행의 Legend List가 Fabric 마운트 구간에 쓴 시간이 짧았지만, 이것이 반복 시험의 프레임 p95에 나타난 차이를 설명하지는 못했어요. 원인을 특정하지 못했고, 실기기·다른 주사율·높이를 미리 알 수 없는 행에는 결과를 일반화하지 않아요.

### 5만 행, 렌더 여유 공간 축소

`--sizes 50000 --buffer compact`로 FlatList 창 2와 Legend List 거리 350dp를 각각 6회 비교했어요. 이 모드는 화면 접근성 라벨에서도 실제 설정값을 확인해요. 실험 중 전용 에뮬레이터의 호스트 프로세스가 한 차례 `SIGABRT`로 종료돼 실패한 세션을 제외하고 재시작했어요. 여기의 설정 간 비교는 유효하지만, 위 세션과의 직접 차이를 창 크기만의 효과로 보지는 않아요.

| 엔진 | 스크롤 p95 중앙값 (범위) | 마감 누락 / 프레임 합 | PSS 중앙값 (범위) |
| --- | ---: | ---: | ---: |
| FlatList | 16ms (16–16) | 12 / 632 | 142.3MiB (141.1–143.3) |
| Legend List | 20ms (16–21) | 12 / 630 | 148.1MiB (147.9–148.9) |

두 엔진 모두 기능 검사를 통과했고 도착 범위도 같았어요. [시행별 원자료](evidence/android-compact.jsonl), [빠른 플링 녹화 집계](evidence/android-compact-fling.jsonl). 이 작업지시 화면에는 `FlatList`를 유지해요. 앱이나 공용 UI 패키지에는 실험 의존성을 추가하지 않았어요.
