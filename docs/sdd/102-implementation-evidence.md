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

§2의 기계 검증은 수정 후 다시 실행했어요(Android APK 빌드 제외). Pi-codex 독립 리뷰어는 실제 코드와 수정 전후 로그를 대조해 지적한 4건의 수정에 **PASS**를 줬어요. 리뷰 환경에 셸이 없어 명령을 재실행하지는 않았어요. §3의 Android 캡처는 이 수정 전 스냅샷의 증거예요. 현 스냅샷의 Android·iOS 런타임은 **BLOCKED**, 루트 타입 검사는 범위 밖 GPUI 진단으로 **FAIL**이라 사이클 전체 승인으로 보지 않아요.
