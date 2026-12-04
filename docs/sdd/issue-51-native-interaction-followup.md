# 이슈 #51·#44 — 네이티브 조작 후속 검증과 iOS 하드웨어 키보드

- [#44](https://github.com/loopy-lim/unikit-ui/issues/44)의 iOS 하드웨어 키 호스트는 시뮬레이터에서 검증했어요. [#51](https://github.com/loopy-lim/unikit-ui/issues/51)의 남은 기기 경로는 아래에 적었어요. 상위 이슈는 [#35](https://github.com/loopy-lim/unikit-ui/issues/35)예요.
- 산출물: `.maestro/z-ui-sdk-tabs.yaml`·`z-ui-sdk-slider.yaml` · `apps/expo/app/uisdk-cov-*.tsx` 9종 · `apps/expo/parts/uisdk-slider-touch.ts`·`uisdk-hwkeys-host.tsx`·`uisdk-hwkeys-radio.ts` · `apps/expo/modules/unikit-hwkeys`(iOS 전용 Expo 모듈) · `scripts/with-pointer-events.cjs` · [coverage 흐름](../../experiments/ui-sdk-interactions/coverage/README.md) · [XCTest와 매핑 검사](../../experiments/ui-sdk-hwkeys/README.md) · `experiments/ui-sdk-gestures/gesture-key.test.ts`
- 게이트: `typecheck` 6패키지 exit 0 · `audit:design` 12/12 · 패키지 `bun test` 137 · `probe:ui-sdk` PASS · `test:visual` 150 · 기기 실증은 아래 표(2026-12-04, Android API 35 에뮬레이터·iPhone 17 iOS 26.0.1 x86_64 시뮬레이터)

## 실패 3종

| 항목 | 원인 | 수정 | Android | iPhone 17 |
| --- | --- | --- | --- | --- |
| Tabs | 데모가 `instance.get()`을 렌더 시점에만 읽어 커널 값·패널 표시가 갱신되지 않았어요. 같은 에뮬레이터에서 `30f1168` 원본은 B 탭 선택 검사에 실패해요. | `useSdkSnapshot`으로 값·탭 스톱을 구독하고 패널을 선택 값에 연결했어요. | 통과 | 통과 |
| Slider | iOS 26의 `react-native-screens`가 전체 화면 뒤로가기를 기본 허용해서 드래그가 뒤로가기 제스처와 겹쳤어요. | Slider 화면만 `fullScreenGestureEnabled: false`. PanResponder 연결을 `uisdk-slider-touch.ts`로 분리하고 소유 터치가 끝날 때 한 번만 확정해요. | 통과 | 통과 |
| Number Input | Apple Hermes는 `Intl.NumberFormat.prototype.formatToParts`를 등록하지 않아요(Hermes `Intl.cpp`가 `__APPLE__`이면 빼고, `PlatformIntlApple.mm`은 미구현). SDK 증가 슬롯이 첫 스텝에서 `TypeError`로 실패해요. | PR #52의 Workbench가 메서드가 없을 때만 FormatJS 보완을 불러오고 증가·감소 커밋을 화면에 표기해요. 라이브러리와 일반 앱에는 적용하지 않아요. | `4 → 6 → 4`와 커밋 2건 통과 | `4 → 6 → 4`와 커밋 2건 통과 |

Slider의 시스템 취소는 iOS에서 실제로 일으켰어요. 20초 드래그가 진행되는 동안 설정 앱을 열어 반응자를 빼앗자 `pointercancel`로 끝나고 끊긴 값 80으로 `drag` 확정이 한 번 일어났어요([ios.sh](../../experiments/ui-sdk-interactions/coverage/ios.sh)). Android는 화면 버튼으로 일으킨 SDK 합성 취소만 확인했어요.

## 미검증 14종

Avatar, Date Input, File Input, Hover Card, Image Cropper, Menubar, Meter, Progress, Resizable, Separator, Time Input, Timeline, Toolbar, Trigger Menu에 [별도 화면과 흐름](../../experiments/ui-sdk-interactions/coverage/README.md)을 더했어요. Android는 10개 흐름과 마우스·펜 호버가 통과했어요. iOS는 공통 6개 흐름과 슬라이더 시스템 취소를 각각 확인했어요. iOS File Input의 실제 파일 읽기까지 별도로 확인했어요.

- **Trigger Menu iOS 종료:** 기존 트리에서는 status 슬롯이 연결되기 전에 SDK의 웹 공지 경로가 `doc.body.append`를 호출해 앱이 종료됐어요. 데모가 status 슬롯을 연결한 뒤 입력을 받고 네이티브 접근성 공지를 보내도록 수정했어요. PR #52의 가상 트리 변경 없이 iOS에서 메뉴 열기·필터·선택이 통과했어요.
- **Hover Card 포인터:** React Native 0.88.1은 `ReactFeatureFlags.dispatchPointerEvents`가 꺼져 있어 Android 호버 이벤트가 JS에 닿지 않았어요. `scripts/with-pointer-events.cjs`가 prebuild 때 `MainApplication.onCreate()`에 플래그를 켜요. `adb shell input mouse motionevent MOVE`는 호버가 아니어서 `hover-pointer-android.sh`가 InputManager로 `ACTION_HOVER_MOVE`를 주입해요.
- **파일 선택·자르기(iOS):** File Input의 SDK 폼 연결을 활성화한 뒤 시스템 선택기 취소·선택·내용 읽기·제거를 확인했어요. Image Cropper는 선택기는 열리지만 Maestro가 PNG를 선택하지 못해 자르기·파일 저장을 확인하지 못했어요.
- **문자열 중간 커서·Tab 초점 이동(iOS):** Maestro가 iOS에서 방향키·Tab `pressKey`를 받지 않고 입력란을 눌러 커서를 옮긴 시도도 실패했어요.

## iOS 하드웨어 키보드(#44)

`apps/expo/modules/unikit-hwkeys`의 `HardwareKeyHostView`가 첫 응답자가 되어 `capturedKeys`에 든 키의 `pressesBegan`·`pressesEnded`를 W3C `key` 이름과 수정자 4종으로 보내요. `HardwareKeyPressable`·`HardwareKeyView`가 이를 자식의 `onKeyDown`·`onKeyUp`·`onFocus`·`onBlur`에 건네고 데모는 그대로 `sdkKeyHostProps`에 연결해요. 브리지 패키지의 `sdkKeyHostProps`는 플랫폼 무관이라 바꾸지 않았어요. 이슈 계획의 «브리지 `native.tsx`에 iOS 경로 추가» 대신 앱의 Expo 모듈이 경로를 맡았어요. 네이티브 모듈이 필요한 결정이라 패키지에 넣지 않았고 일반 문자 입력과 Command·Option·Control 조합은 가로채지 않아요.

XCTest 4종(탭 화살표·Space 선택, 라디오 화살표, 슬라이더 네 방향 스텝, 다이얼로그 Space 열기·Shift+Tab 유지·닫기)이 iPhone 17 시뮬레이터에서 통과했어요. XCUITest `typeKey`가 이 시뮬레이터에서 Return·Escape·Home·End를 앱에 전달하지 않아 그 키의 매핑은 미검증이고, 매핑 표는 `key-map.test.ts`가 순수 검증해요. 탭 스톱은 커널이 선택 값을 따르므로(`remember: false`) 화살표로 포커스를 옮긴 뒤 `stop`이 그대로일 수 있어요.

## 검증 경로

Android Maestro는 `.maestro/z-ui-sdk-tabs.yaml`과 `.maestro/z-ui-sdk-slider.yaml`에서 실행해요. `bun test experiments/ui-sdk-gestures/gesture-key.test.ts`는 보조 터치가 SDK 값을 바꾸지 않는지, 소유 터치가 끝날 때 한 번만 커밋하는지, iOS 라디오가 올바른 키만 받는지 확인해요. iOS XCTest는 `experiments/ui-sdk-hwkeys/README.md`의 절차를 따라요.

원본 캡처·JUnit은 Git에 포함하지 않고 작업 머신의 `e2e-evidence/ui-sdk-interactions/`와 `e2e-evidence/ui-sdk-hwkeys/ios/`에 두었어요. iOS 시뮬레이터 빌드는 Xcode 26용 `expo-jsi-xcode26-simulator.patch`를 테스트 사본에만 적용했어요.
