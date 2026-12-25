# iOS 하드웨어 키보드 검증

Expo 데모의 `/uisdk-hwkeys`에서 탭, 라디오, 슬라이더, 다이얼로그에 연결한 키 호스트를 확인해요. iOS 개발 빌드에만 로컬 `UnikitHardwareKeys` 모듈이 포함돼요. Expo Go, Android, 웹에는 네이티브 키 호스트를 추가하지 않아요.

iOS에서는 목록이나 트랙을 한 번 누르면 그 영역이 키 입력을 받아요. 다이얼로그는 열릴 때 콘텐츠가 키 입력을 받아요. 네이티브 뷰가 영역별 허용 키를 받아 누름과 해제를 보내고, 데모가 `BridgeKeyEvent` 형식으로 `sdkKeyHostProps`에 전달해요. 키 처리 여부는 UIKit에서 먼저 결정하므로 JS의 `preventDefault`로 뒤집을 수 없어요. 일반 문자 입력과 Command·Option·Control 조합은 이 경로에서 가로채지 않아요.

## XCTest 실행

빈 iOS 빌드 사본에서 `bun install --frozen-lockfile`과 `apps/expo`의 `bun x expo prebuild --platform ios --non-interactive`를 실행해요. CocoaPods를 설치한 Ruby 환경에서 루트 기준으로 아래 명령을 실행해요. 대상은 해당 체크아웃에 할당된 iPhone 시뮬레이터 UDID를 써요.

```sh
ruby experiments/ui-sdk-hwkeys/add-ui-test-target.rb apps/expo/ios/unikitexpo.xcodeproj
xcodebuild test \
  -workspace apps/expo/ios/unikitexpo.xcworkspace \
  -scheme HardwareKeysUITests \
  -configuration Release -sdk iphonesimulator -destination "id=$SIM_UDID" \
  -derivedDataPath apps/expo/ios/build CODE_SIGNING_ALLOWED=NO
```

x86_64 VM에서는 빌드에 `ARCHS=x86_64 ONLY_ACTIVE_ARCH=YES`를 추가해요. 하드웨어 키 검사는 `XCUIElement.typeKey`로 물리 키 이벤트를 주입해요. 화면 키패드나 SDK 자체 합성 이벤트는 쓰지 않아요. 별도 [TriggerImeUITests](../ui-sdk-interactions/coverage/README.md#trigger-menu-한글-조합-58)는 한국어 두벌식 화면 키보드의 키를 직접 눌러요. 시뮬레이터의 하드웨어 키보드 연결을 끄고 한국어를 현재 또는 다음 키보드로 설정해요.

| 테스트 | 확인하는 결과 |
| --- | --- |
| `testTabArrowFocusAndSpaceSelection` | 탭 목록을 누른 뒤 오른쪽 화살표로 포커스를 b로 옮기고 Space로 b를 선택해요. 수동 활성화에서 탭 스톱은 커널의 선택 값을 따르므로 화살표 뒤 `stop`은 a·b 중 하나예요. |
| `testRadioArrowSelectsTheNextItem` | 라디오 목록에서 오른쪽 화살표가 값과 포커스를 함께 b로 옮겨요. |
| `testSliderArrowSteps` | 트랙을 누른 뒤 네 방향 화살표가 값을 50 → 51 → 52 → 51 → 50으로 바꿔요. |
| `testDialogSpaceOpensAndShiftTabStaysInside` | 트리거에서 Space로 다이얼로그를 열고, Shift+Tab 뒤에도 다이얼로그가 열린 채로 남고, 닫기 누름으로 닫혀요. |
| `testTimelineAndToolbarMoveWithTab` | Tab으로 Timeline의 두 번째 항목, Shift+Tab으로 첫 번째 항목을 확인해요. Tab만으로 Toolbar 버튼과 입력란에 도달한 뒤 문자열을 입력해요. |
| `testTriggerMenuReplacesTextAtTheHardwareCaret` | 방향키로 입력란의 중간으로 이동하고 슬래시 메뉴의 항목을 골라 양옆의 문자열을 보존해요. IME 조합은 이 테스트 범위가 아니에요. |

XCUITest의 `typeKey`는 iOS 26 시뮬레이터에서 글자·Space·Tab·방향 화살표·수정자 키만 앱에 전달해요. Return·Escape·Home·End·Forward Delete와 거기에 수정자를 더한 입력은 첫 응답자가 `HardwareKeyHostView`일 때 `pressesBegan`에 닿지 않았고, 글자 입력이 초점인 때에도 Home·End가 커서를 옮기지 않았어요. 그래서 그 키의 매핑은 시뮬레이터에서 미검증이에요. 매핑 표 자체는 `bun test experiments/ui-sdk-hwkeys/key-map.test.ts`가 순수 검증해요.

2026-12-04에 iPhone 17(iOS 26.0.1, x86_64) 시뮬레이터에서 위 테스트 6개가 모두 통과했어요.
