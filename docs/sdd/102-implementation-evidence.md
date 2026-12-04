# 사이클 102 구현 증거 — 네이티브 에디터 다듬기

요구: [102-requirements.md](102-requirements.md). 설계: [102-design-plan.md](102-design-plan.md). 기준 리비전 fc3725c. 실측일 2026-11-30.

## 1. 구현 결과 (AC 대응)

- **AC-1** — `native.tsx`의 `page { key, html }` 상태가 WebView의 `key`·`source`를 함께 운반한다. 번들 HTML의 테마는 마운트와 재적재 시점에만 정해지고 실행 중 전환은 `theme` 메시지이다.
- **AC-2** — `useLayoutEffect`에서 `src/editor/recovery.ts`의 준비 감시를 시작해요. 메시지와 `onRenderProcessGone`·`onContentProcessDidTerminate`·`onError`는 해당 WebView의 키로 구분해요. 복구 정책이 새 키를 먼저 발급한 뒤 React가 새 WebView를 마운트해요.
- **AC-3** — 가짜 타이머 테스트 15건과 이전 Android 스냅샷의 `ready` 미도착 계측(§3.5). 앱 비활성 중 대기하던 교체와 렌더러 손실은 전면 복귀 때 재개해요.
- **AC-4** — 래퍼 외곽 바닥을 기준으로 겹침을 재고, 입력 및 뷰포트 축소 후 캐럿을 다시 보여줘요. 최종 Android 실측은 §3.3에 있어요.
- **AC-5** — 다크 첫 페인트 녹화 재확인(§3.1).
- **AC-6** — 공개 타입·브리지 메시지 타입·`web.tsx`·`registry`는 바뀌지 않았어요. 헤드리스의 뷰포트 축소 및 텍스트 선택은 `change`를 추가로 보내지 않았어요(§4).
- **AC-7** — §2.

## 2. 기계 검증

| 명령 | 결과 |
|---|---|
| 루트 `bun run typecheck` | `@unikit/web`·`@unikit/editor-web-view`·`@unikit/desktop`·`@unikit/mobile`·`@unikit/expo` exit 0. `@unikit-bridge/ui`는 exit 2 — 에러 16건 전부 `../../gpui-mobile/host/src/*`이고, 작업 트리에 미커밋으로 있던 추적 밖 파일 `src/bridge/gpui.tsx`(`export * from "../../../../../gpui-mobile/host/src/unikit/index"`)가 끌어온 것이다. **저장소 안 파일(이번 변경 포함)의 에러는 0건**(`tsc --noEmit` 출력을 경로로 분류) |
| UI 패키지 타입 검사(GPUI만 제외) | 기존 `tsconfig.json`을 상속한 임시 설정에서 `src/bridge/gpui.tsx`만 제외해 exit 0. 실제 작업 트리는 건드리지 않았어요. |
| 루트 `bun run audit:design` | **12/12 통과**. (j) 261파일에서 주석 0건, (k) 398파일에서 500줄 상한 위반 0건. |
| `cd packages/unikit && bun test` | **117 통과 / 0 실패**(10파일, 복구 테스트 15건 포함). |
| `cd packages/unikit && bun run build:editor` | exit 0. `dist/index.html` 453.89 kB(gzip 143.72 kB). `src/editor/editor-html.ts`를 재생성했어요. |
| 루트 `bun run test:visual` | **128 통과**(Playwright 컨테이너). 기존 126건과 빈 줄 축소·짧은 선택 회귀 테스트 2건이에요. 스크린샷 기준선은 그대로예요. |
| `cd apps/mobile/android && ./gradlew assembleDebug -PreactNativeArchitectures=x86_64` | BUILD SUCCESSFUL(516 tasks) — 실측용 APK |

`bun run typecheck`가 작업 트리에서 exit 0이 되지 않는 것은 사용자의 진행 중 작업(gpui 브리지) 때문이고 이번 변경과 무관하다. gpui 작업이 `gpui-mobile/host`의 `@unikit-src/*` 별칭을 요구하는 상태라, 그쪽이 해소되면 저장소 전체가 exit 0으로 돌아온다.

## 3. 에뮬레이터 실측 (emulator-5554 · AVD `unikit` · android-35 · WebView 124.0.6367.219)

캡처는 전부 `adb -s emulator-5554 exec-out screencap -p`·`adb shell screenrecord`(30fps, ffmpeg로 프레임 추출, ImageMagick으로 편집 영역 x 40..1560·y 240..1700의 평균 휘도) — WebView 서피스가 담긴다(B6).

### 3.1 다크 첫 페인트 (AC-5)

다크 설정 뒤 «새 문서» 진입 녹화 99프레임, 기존 문서 진입 녹화 100프레임 — 평균 휘도 0.029~0.035, 흰 프레임(>0.6) 0.

### 3.2 실행 중 테마 전환 (AC-1)

도그푸딩 화면의 뒤로 버튼에 임시 롱프레스 `toggleColorScheme` 계측(원복). «undoable» 입력 뒤 실행 취소 활성 상태에서 다크→라이트 전환:

- a11y: «되돌리기» `enabled=true` → 전환 뒤에도 `enabled=true`(수정 전 실측 B1은 false).
- 녹화 231프레임: f55까지 평균 0.029(다크) → f56 1.000(라이트). 첫 줄 크롭 f54~f59가 «undoable»과 캐럿을 그대로 유지 — 플레이스홀더 프레임 0(수정 전은 f56–57에 플레이스홀더).

### 3.3 키보드 가림 (AC-4)

도그푸딩 앱 그대로(안드로이드 `KeyboardAvoidingView` `behavior` 미지정). 긴 문서 연 뒤 본문 탭:

- WebView bounds `[0,228][1600,2496]`(키보드 전) → `[0,228][1600,1824]`(키보드 상단까지). 수정 전 실측 B3은 키보드가 떠도 2496 그대로였다.
- 초기 입력 크롭에서 24px 여유를 관찰했지만, 독립 UI 리뷰의 Gboard 연속 입력에서는 캐럿이 키보드 경계에서 0.5–2 CSS px까지 내려왔어요. `input`·`compositionend` 후에 다시 스크롤하도록 바꾼 뒤, Android에서 Gboard Enter와 글자 키를 각 3회씩 눌렀어요. 라이트의 중간·끝 부근, 다크의 중간·마지막 단락에서 총 24개 DOM 표본이 23.6–24.0 CSS px였어요(`android-{light,dark}.log`, `shots/final-{light,dark}-*.png`).
- 화면 아래의 단어를 길게 눌렀을 때 선택 영역 아래 35.7 CSS px가 남고 선택 핸들 두 개가 키보드 위에 드러났어요(`shots/final-dark-selection-crop.png`). 키보드를 닫으면 WebView 높이가 798에서 1134 CSS px로 복귀했어요.
- 다크 화면에서도 키보드 위 여백이 배경색으로 채워진다(흰 띠 없음).

### 3.4 렌더러 종료 복구 (AC-2)

`adb root` 뒤 `kill -9 <com.google.android.webview:sandboxed_process0 pid>` 4회(수정 전 1회·수정 후 3회):

| | 수정 전(`reload()`) | 수정 후(재마운트) |
|---|---|---|
| logcat | «The WebView rendering process was killed by the system» | 동일 |
| 0.5~4초 뒤 a11y | 툴바 활성, 본문 복원 | 툴바 활성(«굵게» en=true), «되돌리기» 비활성(이력 초기화) |
| 화면 | 본문 복원(맨 위로) | 본문 복원(맨 위로). 리뷰 수정 뒤 다시 렌더러를 종료해 입력 내용과 활성 툴바를 확인했어요(`shots/final-device-recovery.{png,xml}`). |
| 키보드 | 닫힘 | 닫힘, WebView `[0,228][1600,2496]`으로 복귀(겹침 보정 0) |

### 3.5 `ready` 미도착 백오프 와이어링 (AC-3)

임시 계측(원복): 번들 끝의 `post({ type: "ready" })` 제거, `READY_TIMEOUT_MS` 2초, `replacePage`에 `console.log` 타임스탬프. Metro 로그의 교체 시각(ms): 70753 → 73836 → 77919 → 84003 → 94086 — 간격 3083·4083·6084·10083ms = (2초 타임아웃 + 0·1·2·4·8초 지연). 5회 뒤 종료, 40초 더 기다려 추가 교체 0, «굵게» `enabled=false` 유지. 계측을 원복한 뒤 `grep`으로 잔존 0을 확인하고 번들을 재생성했어요.

### 3.6 회귀

«제목 1» 토클 뒤 입력, 굵게 토글 입력(«Line3uplain**bold**tail»), 실행 취소(«tail» 제거)·다시 실행(복원) 정상. 문서 목록 복귀·자동 저장 정상.

## 4. 헤드리스 Chromium (Playwright 1.65.1, 번들 `dist/index.html` 직접 로드, `window.ReactNativeWebView` 스텁)

수정 전·후 번들을 같은 스크립트로. 단락 40개 문서, 뷰포트 400×800 → 400×300(키보드가 덮는 상황). 캐럿 여백 = 스크롤 컨테이너 바닥 − 캐럿 직사각형 바닥(px).

| 상황 | 수정 전 | 수정 후 |
|---|---|---|
| 문서 끝 입력 뒤 축소 | −386(가려짐) | **23.7** |
| 중간(20번) 캐럿 뒤 축소 | −479(가려짐) | **24.4** |
| 축소된 뷰포트에서 이어 입력 | 0.4(가장자리에 붙음) | **24.4** |
| 중간 단락 클릭 직후 불필요 스크롤 | 없음(scrollTop 0) | 없음(scrollTop 0) — `focus` 재노출 안을 쓴 중간 버전은 757로 튀어 측정 뒤 버림 |
| `theme` 메시지 | dark 클래스 토글 | 동일 |
| 재노출이 만든 `change` 메시지 | — | 0 |
| 페이지 오류·콘솔 오류 | 0 | 0 |

리뷰 수정 뒤 빈 단락(`<p><br></p>`)에서 800→300px로 줄여도 여유 24px를 확보했어요. 화면 끝에 걸친 짧은 선택은 하단 36px 안쪽으로 올렸어요. 두 경로에서 추가 `change`가 없다는 것을 `apps/web/tests/editor-web-view.spec.ts`로 확인했어요.

React 마운트 프로브에서는 키보드 이벤트와 레이아웃이 반복되어도 패딩이 `300 → 300 → 340 → 340`으로 겹침 높이를 따라갔어요. 준비 전 `change`·`state`가 무시되는지, 음수 글자 수를 반영하지 않는지도 검증했어요. 마크다운 파싱 실패 프로브는 원문이 코드 블록에 남고 `state`가 오며 브라우저 미처리 예외가 0건임을 확인했어요.

## 5. 남은 것

- **iOS 미실측** — 이 머신에 Xcode·iOS 시뮬레이터가 없다. 코드는 플랫폼 대칭(새 인스턴스 마운트·`Keyboard` 이벤트·`measureInWindow`)이고 iOS에서 달라지는 입력은 `keyboardWillShow/WillHide`도 발화한다는 것뿐이다. Mac에서 확인할 것: ① 다크 첫 페인트 ② 실행 중 테마 전환 ③ 키보드 띄울 때 WebView 바닥이 키보드 상단에 닿는지·캐럿 24px ④ `webViewWebContentProcessDidTerminate` 뒤 재마운트 ⑤ `onError`에 `preventDefault`가 호출되는가(RN 합성 이벤트).
- **포커스 전 툴바 탭으로 키보드 열기** — 안드로이드 실측 B4. iOS는 `keyboardDisplayRequiresUserAction={false}`, 안드로이드는 숨은 TextInput(10tap `useAndroidFocusKeyboard`)이 각각 필요해 로드맵.
- **자동 높이** — 콘텐츠 높이 미보고는 계약상 미지원(로드맵).
- **사용자 진행 중 작업** — `src/bridge/gpui.tsx`·`package.json`의 `unikit-gpui` 조건은 건드리지 않았어요.
- **MCP 데이터 동기화** — 처음에는 `../unikit`이 없어 실행하지 못했어요. 게시 준비 중 다른 경로의 포털 체크아웃을 찾아 `packages/mcp`에서 `bun run sync:data`를 실행했고, `src/data.ts`에 에디터 문서가 포함된 것을 확인했어요. 포털 변경은 이 저장소의 게시 범위에 포함하지 않았어요.

## 6. 정리

- 임시 계측 전부 원복: `apps/mobile/app/editor.tsx`(롱프레스 토글)·`native.tsx`(프로브 로그)·`recovery.ts`(타임아웃 2초)·`main.ts`(`ready` 제거). `git status`로 확인.
- 에뮬레이터의 시험 문서는 앱의 삭제 흐름으로 지웠어요. 마지막 a11y 덤프에는 기존 문서 1·2만 남았어요. 이 작업이 기동한 `emulator-5554`와 Metro만 종료했어요.

## 7. 독립 리뷰

첫 코드·입력 경계·Android UI 리뷰는 FAIL이었어요. 키보드 패딩 재측정, 빈 줄·IME 입력·선택 핸들, 백그라운드 복구, 준비 전 메시지와 파싱 실패를 수정하고 재검증했어요. 별도 상태 복구 리뷰와 첫 재검토는 제공자 사용량 제한으로 종료됐어요.

Pi-codex 재검토는 FAIL이었어요. 이전 WebView의 늦은 이벤트가 복구 상태를 바꾸는 문제, 로드 시작 알림이 누락되거나 늦을 때 준비 상태가 어긋나는 문제, 이미 열린 키보드의 좌표를 놓치는 문제와 `screenY: 0`을 화면 겹침으로 처리하는 문제를 지적했어요.

같은 네이티브 컴포넌트를 가짜 타이머·React 렌더러·WebView/Keyboard 이벤트 스텁으로 실행했어요(`bun test /tmp/unikit-editor-pi-review/native.test.ts -t 'quiet first mount|late load-start|old events|replacement renderer loss|visible keyboard at mount|zero keyboard'`). 로드 시작 없이 타임아웃, `ready` 뒤 로드 시작, 교체 커밋 전후 퇴역 이벤트, 교체 직후 종료, 열린 키보드 초기 좌표, 0 좌표의 6개 시나리오가 **수정 전 6 실패 → 수정 후 6 통과**했어요. 현재 WebView만 준비 상태와 Markdown을 갱신할 수 있도록 키 검사를 복구 정책에 넣고, 저장소의 복구 단위 테스트에서 이 조건과 백오프를 검증해요.

§2의 기계 검증은 수정 후 다시 실행했어요(Android APK 빌드 제외). Pi-codex 독립 리뷰어는 실제 코드와 수정 전후 로그를 대조해 지적한 4건의 수정에 **PASS**를 줬어요. 리뷰 환경에 셸이 없어 명령을 재실행하지는 않았어요. §3의 Android 캡처는 이 수정 전 스냅샷의 증거예요. 이때는 런타임 재검증과 루트 타입 검사가 남아 있었고, §8에서 `30f1168` 기준으로 마무리했어요.

## 8. 커밋 뒤 런타임 재검증 (2026-12-04, 기준 `origin/main` 30f1168)

다른 세션이 작업 중인 트리를 두고 `30f1168`만 별도 워크트리로 꺼내 재측정해요. §8.1–8.2는 코드 그대로(iOS 빌드만 §9 패치 적용), §8.3은 임시 계측을 넣은 빌드예요.

| 게이트(워크트리) | 결과 |
|---|---|
| 루트 `bun run typecheck` | 6개 패키지 모두 exit 0 |
| `bun run audit:design` | 12/12 통과 |
| `cd packages/unikit && bun test` | 137 pass / 0 fail |
| 루트 `bun run test:visual` | 150 passed |

### 8.1 Android (AVD `unikit` 읽기 전용 인스턴스 `emulator-5588`, 780×1688, DPR 2, WebView 124.0.6367.219)

APK는 워크트리에서 `assembleDebug -PreactNativeArchitectures=x86_64`로 빌드하고 Metro도 같은 워크트리에서 띄웠어요. 캐럿 여백은 WebView 콘솔(CDP)로 DOM 직사각형을 읽어 CSS px로 재고, 키 입력은 Gboard의 Enter·글자 키를 좌표로 눌렀어요.

- 키보드를 띄우면 WebView가 `[0,396][780,1082]`(높이 343 CSS px)로 줄고, 닫으면 622로 돌아와요.
- 문서 중간(Line25)과 끝(Line54)에서 Enter·글자 키를 3회씩 누른 24개 표본(라이트 12·다크 12)의 캐럿 하단 여백이 **23.6–24.0 CSS px**이에요.
- 키보드 위 가장자리의 단어를 길게 누르면 선택 영역 하단 여백이 35.7 CSS px이고 선택 핸들 두 개가 보여요.
- 살아 있는 렌더러 프로세스를 `kill -9`하면 6초 안에 새 페이지가 뜨고 본문(1074자)이 복원돼요. «되돌리기»·«다시 실행»은 비활성, «굵게»는 활성이에요.
- 다크 설정으로 «새 문서»를 연 30fps 녹화 94프레임에 밝은 프레임이 0장이에요(평균 휘도 0.047–0.055).

### 8.2 iOS (macOS VM Xcode 26.0, iPhone 17 시뮬레이터 · iOS 26.0)

`apps/mobile`을 Release x86_64로 빌드해 설치하고 Maestro 2.12.1로 조작했어요. 캐럿과 키보드 위치는 시뮬레이터 스크린샷(3x) 픽셀과 Maestro 뷰 계층으로 재고, 문서는 앱 컨테이너의 `Documents/markdown/`에 심었어요.

- 키보드를 띄우면 WebView 컨테이너가 `[0,192][402,461]`(pt)이고 키보드 프레임 상단도 461pt예요. 도그푸딩 앱의 `KeyboardAvoidingView(padding)`이 먼저 올려주므로 라이브러리 여백은 0이에요.
- 마지막 줄에 글자·Enter·글자를 입력한 뒤 캐럿 하단이 437.0pt로 WebView 바닥에서 **24.0pt** 위예요(라이트·다크).
- 편집기에 포커스가 있는 채로 설정 앱으로 갔다가 돌아오면 키보드가 다시 뜨고 WebView 바닥은 461pt로 일치해요.
- 디바이스의 WebContent 프로세스를 `kill -9`하면 6초 안에 새 WebContent가 뜨고 본문이 맨 위부터 복원돼요. «되돌리기»·«다시 실행»은 비활성이고 저장 파일에는 마지막 입력(`Line54 keyboardA`, `B Ctest`)이 남아 있어요.
- 다크 설정으로 문서를 연 녹화 395프레임의 평균 휘도가 0.038~0.067로 밝은 프레임이 0장이에요.

### 8.3 편집 중 테마 전환 (임시 계측)

도그푸딩 앱에는 편집 화면에서 테마를 바꾸는 버튼이 없어서, 검증용 빌드에만 «문서 목록으로» 버튼의 길게 누르기에 `toggleColorScheme`을 연결했어요. 계측은 측정 뒤 걷었고 커밋에 들어가지 않아요.

- Android(라이트로 시작): 길게 누르기마다 라이트 → 다크 → 라이트로 바뀌었어요. 네 시점 모두 같은 페이지(마커 유지)이고 본문 길이·실행 취소 가능·포커스가 유지됐으며 WebView 범위 `[0,396][780,1082]`와 키보드도 그대로였어요.
- iOS: 같은 방법으로 라이트 → 다크 → 라이트. 전환 뒤에도 «되돌리기»가 활성이고(재로드되면 비활성) WebView 바닥이 461pt로 유지됐으며 스크롤 위치와 입력 중인 줄이 그대로 보였어요. 전환 사이에 입력도 정상이었어요.

### 8.4 당시 남은 것

이 회차에서 검증하지 못한 `ready` 미도착 백오프와 iOS 선택 핸들은 §10에서 재검증했어요.

- `ready` 미도착 백오프 와이어링은 기기에서 다시 재지 않았어요. `recovery.ts`는 9d50042 이후 바뀌지 않았고 단위 테스트가 남아 있어요.
- iOS 선택 핸들은 재지 않았어요. Maestro 2.12.1의 길게 누르기와 두 번 탭이 단어를 선택하지 않고 캐럿만 옮기며, 편집 메뉴 항목은 접근성 트리에 없어서 자동화로 선택을 만들 수 없었어요.
- iOS 실기기는 재지 않았어요(이 머신에서 접근할 수 있는 건 시뮬레이터뿐이에요).

## 9. Xcode 26.0 빌드 실패 — `expo-modules-jsi` Swift 6 진단 (2026-12-04)

VM(Xcode 26.0 · Swift 6.2)에서 `apps/mobile` iOS 빌드가 `expo-modules-jsi`의 `JavaScriptObject.swift:946`에서 실패했어요: `sending 'slot' risks causing data races`.

- **어디서 컴파일되나**: `ExpoModulesJSI.podspec`의 스크립트 단계(`:64–66`)가 `apple/scripts/build-xcframework.sh`를 돌려 SwiftPM 패키지 `apple/Package.swift`를 xcframework로 빌드하고, CocoaPods 타깃(`SWIFT_VERSION = 5.0`)은 그 결과를 링크해요. `Package.swift:167`이 `swiftLanguageModes: [.v6]`이라 이 컴파일만 Swift 6 모드예요. 실패 로그의 컴파일 명령에도 `-swift-version 6 -enable-upcoming-feature NonisolatedNonsendingByDefault -enable-upcoming-feature InferIsolatedConformances`가 있고 산출물은 `apple/.DerivedData/` 아래예요.
- **진단 내용**: `withUnsafeTemporaryAllocation`이 준 포인터 `slot`을 `JavaScriptActor.assumeIsolated` 클로저가 캡처하고 클로저 뒤의 `body(slot.pointee)`가 다시 써요. Xcode 26.0의 지역 격리 검사가 이걸 데이터 경쟁으로 판정해요. 클로저는 같은 스레드에서 바로 불려요(`JavaScriptActor.swift:41–50`). 그래서 코드는 안전하지만 컴파일러가 그걸 증명하지 못해요.
- **관측 둘**: VM(Xcode 26.0 · Swift 6.2)에서는 패치 없는 `apps/mobile` 빌드가 이 오류로 실패해요. CI(`ios-check.yml`, 러너 Xcode 26.6)에서는 패치 없는 `apps/expo` 빌드가 같은 `expo-modules-jsi` 58.0.22로 통과해요(실행 47258996826). 두 관측은 도구 연결과 앱이 둘 다 달라서 원인을 도구 연결 하나로 분리하진 않았어요. 같은 VM에서 다른 세션도 `apps/expo`에 같은 2줄 수정을 적용해 빌드했지만 원본 실패 로그는 남아 있지 않아요. VM에는 Xcode 26.0만 설치돼 있어요.
- **해결**: `bun patch expo-modules-jsi`로 포인터를 클로저 밖에서 `UInt(bitPattern:)`로 바꿔 넘기고 안에서 같은 타입의 포인터로 되돌리는 2줄 변경을 `patches/expo-modules-jsi@58.0.22.patch`에 두고, `package.json`의 `patchedDependencies`로 `bun install`마다 적용해요. 독립 리뷰(Pi-codex)가 할당 범위·수명·`defer`·스레드 전제가 그대로라고 확인했어요. CI 결과가 바뀌지 않을 것으로 기대하지만 이 변경으로 CI를 돌리기 전까지는 확인된 값이 아니에요.
- **검증**: VM에서 원본 파일로 되돌린 빌드는 같은 오류로 실패하고(`xcodebuild-3.log`), `bun install --frozen-lockfile`이 패치를 적용한 빌드는 **BUILD SUCCEEDED**(`xcodebuild-4.log`)예요.
- **유지**: bun 1.4.3은 범위 안의 `bun update expo-modules-jsi`에서 패치된 버전을 유지해요(`kept expo-modules-jsi@58.0.22 (patched, v58.0.24 available)`). 반면 의존 범위가 바뀌어 해석 버전이 달라지면 경고 없이 패치를 건너뛰어요(58.0.24로 올린 임시 프로젝트에서 패치 미적용, exit 0으로 확인). 그러면 Xcode 26.0에서 같은 오류가 재발할 수 있으니, 그때 `bun patch expo-modules-jsi` → `bun patch --commit 'node_modules/expo-modules-jsi'`으로 패치를 다시 만들거나 업스트림 수정을 확인한 뒤 `patchedDependencies`에서 지워요.
- **독립 리뷰(Pi-codex `gpt-6.2-astra`, 새 컨텍스트 3회)**: 첫 회는 Swift 변경의 안전성에 PASS를 주고 문서의 근거 주장 3건(Swift 6 컴파일 주체, CI 비교 단정, bun 버전 변경 동작)을 FAIL로 짚었어요. 측정으로 바로잡은 뒤 두 번째 회는 `bun.lock`에서 패치 항목이 빠진 것을 찾았고(시험 뒤 `git checkout`으로 커밋 기준본이 되돌아온 것), 항목을 복원하고 `node_modules`을 지운 설치로 확인한 뒤 세 번째 회에서 **PASS**를 받았어요.

## 10. 남은 시뮬레이터 검증 (2026-12-04, `0907837` 기준)

- **iOS 선택 핸들** — Swift 패치를 적용한 `apps/mobile` Release 앱(`x86_64`)을 Xcode 26.0에서 새로 빌드했어요. 앱 소스에는 시험 계측이 없어요. iPhone 17(iOS 26.0)에서 54번째 줄을 편집하고 첫 키보드 사용 안내를 닫은 뒤, `keyboard` 단어를 두 번 탭했어요. 선택 핸들 두 개가 키보드 위에 모두 보였고, 오른쪽 핸들을 끌자 선택 범위가 `keyboard test`로 확장됐어요(`ios-double.png`, `ios-drag.png`).
- **`ready` 미도착** — 별도 시험 빌드에서 0~5번 WebView의 `ready` 송신을 막고 화면에 페이지 키와 교체 시각을 표시했어요. Android 에뮬레이터(API 35, x86_64)는 10초 준비 타임아웃과 0·1·2·4·8초 백오프로 다섯 번 교체한 뒤 중단했고, 굵게 버튼은 비활성이었어요. 앱을 백그라운드로 보냈다가 다시 열자 6번 WebView가 `ready`를 보내 원래 본문을 복원했고 굵게 버튼이 다시 활성화됐어요(`android-watchdog-events.log`, `android-cap-still.xml`, `android-resumed.xml`). iOS 시뮬레이터에서도 다섯 번째 교체 뒤 화면의 페이지 키가 5로 유지되고 굵게 버튼은 비활성이었어요. 설정 앱을 열었다가 에디터로 돌아오자 원래 본문이 복원되고 굵게 버튼이 활성화됐어요(`ios-watchdog-runtime.log`, `ios-watchdog-cap-still.json`, `ios-watchdog-resumed.json`). 시험 계측은 커밋하지 않았어요.
