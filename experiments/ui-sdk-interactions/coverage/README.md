# #51 네이티브 조작 실험

`apps/expo/app/uisdk-cov-*.tsx`로 바로 들어가는 수동 실행용 Maestro 흐름이에요. 앱 홈·기존 흐름·자동 CI에는 추가하지 않았어요. 화면은 SDK 슬롯과 React Native 컨트롤 사이의 테스트용 연결이지 배포 컴포넌트는 아니에요. 플랫폼 접미사가 없는 흐름은 양쪽에서 같이 써요.

## Android

Android 전용 디버그 앱(`com.anonymous.unikitexpo`)을 별도 에뮬레이터에 설치하고 이 체크아웃의 `apps/expo` Metro에 연결해요. 영문 시스템 문서 선택기와 `adb`, Maestro, ImageMagick이 필요해요. 아래 스크립트는 지정한 에뮬레이터의 Downloads에 `unikit-51.txt`·`unikit-51.png`를 쓰고, 앱 캐시의 같은 실험용 PNG를 교체해요. 전용 기기에서만 실행하세요. 기존 APK를 재사용하지 말고 `apps/expo`에서 `bun x expo prebuild --platform android`를 실행한 뒤 생성된 `android` 디렉터리에서 `./gradlew assembleDebug -PreactNativeArchitectures=x86_64`로 빌드해요. `adb -s emulator-PORT install -r app/build/outputs/apk/debug/app-debug.apk`로 설치해요.

```bash
bash experiments/ui-sdk-interactions/coverage/android.sh emulator-PORT /absolute/path/to/evidence
bash experiments/ui-sdk-interactions/coverage/hover-pointer-android.sh emulator-PORT /absolute/path/to/evidence
```

`android.sh`는 `*-ios.yaml`을 제외한 흐름을 한 번에 실행해요.

Maestro에는 호버 명령이 없어서 `hover-pointer-android.sh`가 Maestro 흐름 사이에 adb로 호버를 넣어요. 이 스크립트는 `ANDROID_HOME`의 build-tools·platform과 `javac`도 필요해요. `adb shell input mouse motionevent MOVE`는 API 35에서 `ACTION_MOVE`를 만들어요. `dumpsys input`의 `RecentQueue`에 `source=MOUSE, action=MOVE, buttonState=0`로 남고 뷰 계층은 이를 호버로 다루지 않아요. `input motionevent`는 `DOWN|UP|MOVE|CANCEL`만 받아요. 그래서 스크립트는 `hover-pointer/Hover.java`를 `javac`·`d8`으로 빌드해 기기의 `/data/local/tmp`에 올리고 `app_process`로 돌려요. 주입기는 같은 `InputManager` 경로로 `SOURCE_MOUSE`·`TOOL_TYPE_MOUSE` 또는 `SOURCE_STYLUS`·`TOOL_TYPE_STYLUS`의 `ACTION_HOVER_MOVE`를 보내요. 마우스·펜 흐름은 이 스크립트로만 실행하고 `android.sh`에는 넣지 않았어요.

React Native 0.88.1은 Android에서 포인터 이벤트를 기본으로 전달하지 않아요. 데모 앱의 `scripts/with-pointer-events.cjs`는 prebuild 때 `MainApplication.onCreate()`에 `ReactFeatureFlags.dispatchPointerEvents = true`를 넣어 React Native를 불러오기 전에 전달을 켜요.

## iOS

빌드한 `unikitexpo.app`을 시뮬레이터에 설치하고 Maestro를 실행하는 머신에서 아래 명령을 실행해요. Maestro가 macOS에서 시뮬레이터를 다뤄요.

```bash
bash experiments/ui-sdk-interactions/coverage/ios.sh SIMULATOR_UDID /absolute/path/to/evidence
```

`ios.sh`는 플랫폼 접미사가 없는 흐름을 먼저 돌고, 이어서 슬라이더 시스템 취소를 확인해요. `slider-cancel-swipe-ios.yaml`의 20초 드래그가 진행되는 동안 `CANCEL_DELAY`(기본 15초) 뒤에 설정 앱을 열고, 앱으로 돌아와 `slider-cancel-done-ios.yaml`이 끊긴 지점의 값과 `drag` 확정을 검사해요. 드래그가 끝까지 닿으면 값이 100이라 검사가 실패해요.

`crop-ios.sh`는 iPhone 17의 영문 시스템 선택기에서 PNG 선택부터 저장까지 별도로 실행해요. `android.sh`와 같은 160×120 좌표 PNG를 입력으로 주세요. 스크립트가 파일 공유를 켠 앱 사본을 설치하고 Documents에 파일 하나를 준비해요. 시스템 선택기는 아이콘 보기에서 첫 번째 칸을 눌러요. 내보낸 PNG가 80×60인지, 원본의 `(80, 30)` 영역과 픽셀이 일치하는지, 두 오프셋 대조군이 실패하는지 검사해요. 이미지 내보내기 모듈이 포함되도록 기존 앱을 재사용하지 말고 다시 빌드해요.

```bash
magick -size 160x120 xc:black -colorspace sRGB -channel R -fx 'i/255' \
  -channel G -fx 'j/255' +channel -depth 8 unikit-crop.png
bash experiments/ui-sdk-interactions/coverage/crop-ios.sh "$SIM_UDID" "$SIM_APP" unikit-crop.png "$OUT"
```

`file-ios.yaml`은 iPhone 17의 영문 시스템 선택기에서 별도로 실행해요. 테스트 앱 사본의 `Info.plist`에 `UIFileSharingEnabled`와 `LSSupportsOpeningDocumentsInPlace`를 켠 뒤 설치해요. `xcrun simctl get_app_container "$SIM_UDID" com.anonymous.unikitexpo data`로 얻은 경로의 `Documents`에 내용이 `unikit native picker 51`인 `unikit-51.txt`를 넣어요. 선택기에서 이 앱 폴더를 열어 목록을 아이콘 보기로 맞추고 파일을 첫 번째 칸에 두세요. iOS의 선택기 트리가 파일 항목을 노출하지 않아 이 흐름은 첫 칸을 눌러 파일 내용으로 결과를 확인해요. 제품 빌드에는 파일 공유 설정을 추가하지 않아요.

| 흐름 | 검증하는 결과 |
| --- | --- |
| `display` | Meter·Progress 값이 접근성 트리에 노출되고, 불확정 진행 상태로 바뀌어요. Separator 방향·장식 전환과 접근성 이름 제거, RN Image 디코딩 실패·복구에 따른 Avatar 대체 표시를 확인해요. Android는 Maestro가 라벨과 값을 `meter, 40%`로 묶어 보여주고 iOS는 라벨 `meter`와 값을 따로 노출해서 두 플랫폼의 검사가 달라요. |
| `segments` | 네이티브 구간에 날짜·시각을 입력·수정·삭제하고 SDK 값을 확인해요. 구간 입력은 웹 전용 입력 요소 대신 SDK의 `adopt`에 전달해요. |
| `file-android` | 시스템 선택기를 취소한 뒤 다시 열어 텍스트를 선택해요. SDK의 picker 콜백, 선택한 파일의 실제 내용, 제거 콜백을 확인해요. |
| `crop-android` | 시스템 선택기에서 가로·세로로 색이 달라지는 PNG를 골라 확대하고 자르기 영역을 오른쪽 끝으로 끌어요. 호스트가 저장된 PNG를 원본의 해당 영역과 픽셀 단위로 비교하고, 축마다 시작 좌표를 한 픽셀 옮긴 대조군이 실패하는지 확인해요. 회전·반전은 다루지 않아요. |
| `menubar` | 파일 메뉴에서 편집 메뉴로 바꾸면 첫 메뉴가 닫히고, 항목 선택 후 둘째 메뉴도 닫혀요. |
| `resize` | 실제 드래그로 양쪽 제한에 도달하면 표시 크기와 `drag` 확정 콜백이 일치해요. |
| `focus-android` | Android Tab으로 Timeline 두 항목과 Toolbar 버튼·입력 사이를 이동해요. 네이티브 focused 노드와 SDK stop, 편집 내용을 모두 확인해요. SDK 화살표키 탐색 검증과는 별개예요. |
| `trigger` | 네이티브 입력에 `hi /`와 `n`을 차례로 입력해 목록을 열고 좁혀요. 선택된 값과 치환된 입력 문자열을 확인해요. 목록을 입력 아래에 배치하며 캐럿 좌표를 추정하지 않아요. |
| `trigger-mid-android` | `ab cd`를 입력한 뒤 방향키 왼쪽 두 번으로 커서를 공백과 `c` 사이에 두고 `/`·`n`을 입력해요. `Note`를 고르면 `ab /Note cd`가 되고 캐럿 뒤의 `cd`가 그대로 남아요. 치환이 문자열 중간에서 일어났다는 건 결과 문자열로 증명해요. |
| `hover-touch` | 터치 한 번이 실제 누름으로 도달하지만 Hover Card가 열리지는 않아요. |
| `hover-pointer` | `hover-pointer-android.sh`가 Maestro 흐름 사이에 `ACTION_HOVER_MOVE`를 주입해 마우스·펜 호버로 Hover Card가 열리고 닫히는 걸 확인해요. 누름은 0으로 유지해요. 화면의 `입력:` 문자열과 `dumpsys input`의 `hoveringPointers`가 포인터 종류를 증명해요. React Native는 펜을 W3C 이름인 `pen`으로 알려줘요. |
| `slider-cancel-*-ios` | 진행 중인 드래그를 다른 앱이 가로채면 `pointercancel`로 끝나고 끊긴 값으로 `drag` 확정이 한 번 일어나요. |

## 결과와 남은 범위

2026-12-04 기준이에요.

| | Android API 35 | iPhone 17 (iOS 26.0.1) |
| --- | --- | --- |
| `android.sh` 흐름 10종 | 통과 | — |
| 마우스·펜 호버 | 통과 | 미실행 |
| 플랫폼 공통 흐름 6종 | 통과 | 통과 |
| 슬라이더 시스템 취소 | 합성 취소만 확인 | 통과(값 80에서 확정) |

- iOS File Input은 시스템 선택기 취소·선택·내용 읽기·제거를 통과했어요. Image Cropper도 실제 시스템 선택기에서 PNG를 고르고 확대·드래그한 뒤 저장했어요. Android와 iOS 모두 원본 80×60 영역과 일치했어요.
- Maestro 대신 [iOS XCTest](../../ui-sdk-hwkeys/README.md)의 `CoverageUITests`가 실제 방향키로 Trigger Menu의 문자열 중간 커서를 옮기고, Tab과 Shift+Tab으로 Timeline·Toolbar 사이의 초점을 움직여요.

## Trigger Menu 한글 조합 (#58)

`bun test experiments/ui-sdk-gestures/trigger-ime*.test.ts`는 SDK 계약과 어댑터의 이벤트 순서를 확인해요. 아래 기기 검사는 Expo Go가 아니라 `apps/expo/modules/unikit-ime`를 포함해 다시 빌드한 데모에서 실행해요. RN 0.88 TextInput의 변경 이벤트만으로는 조합 여부를 알 수 없어 입력란 태그로 해당 뷰의 조합 범위를 조회해요.

- Android: 영어와 한국어 두벌식을 추가한 Gboard 에뮬레이터에서 `bash experiments/ui-sdk-interactions/coverage/trigger-ime-android.sh emulator-PORT /absolute/path/to/evidence`를 실행해요. `/ㅎ`과 `/하` 조합 중 목록이 닫히고, 키보드를 내려 조합 범위가 사라지면 텍스트 변경 없이 `하나`가 떠요. 공백을 넣었다 지운 뒤 항목 선택, 조합 취소 후 `/n` 입력도 확인해요.
- iOS: [XCTest 실행 절차](../../ui-sdk-hwkeys/README.md)에 `-only-testing:HardwareKeysUITests/TriggerImeUITests`를 추가해요. 한국어 두벌식 화면 키보드가 없으면 건너뛰므로 통과 수와 건너뛴 수를 구분해요. `/하`에서 기다려도 추천이 없어야 해요. 입력란을 탭해 확정하면 `하나`가 나오고, 탭 없이 `ㄴ`, `ㅏ`를 누르면 `/한`, `/하나`로 조합이 이어져요. 중간 커서에서 조합을 취소한 뒤 영문 항목을 골라도 뒷부분이 남아야 해요.

iOS 26 기본 한국어 키보드에서는 `markedTextRange`가 비어 있었어요. 대신 RN `onKeyPress`로 온 자모와 뒤따른 문자열 변경을 짝지어요. 확정 탭에서는 기존 조합 문자열이 키 이벤트로 다시 오지만 텍스트 변경은 없었어요. 이 경로는 관찰한 키보드의 동작에 의존해요. 대기 시간을 확정 신호로 쓰지 않으며 다른 입력기·실기기에서 같은 이벤트 순서를 보장하지 않아요.
