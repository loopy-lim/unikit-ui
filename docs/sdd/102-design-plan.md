# 사이클 102 설계·계획 — 네이티브 에디터 다듬기

- 전제: [102-requirements.md](102-requirements.md) (AC-1~7).
- 설계 기준: 사이클 95의 계약(`native.tsx` = WebView 브리지, 공개 타입은 `types.ts`, 프로토콜은 `editor-toolbar.tsx` 단일 출처)은 그대로 두고, 네이티브 렌더러와 번들 내부만 바꾼다. `web.tsx`·`registry`·`registry.json`은 건드리지 않는다.

## 1. 결정

### 1.1 페이지 소스 고정 — 테마는 «적재 시점»에만 번들에 심는다 (AC-1·AC-5)

`native.tsx`가 `page { key, html }` 상태 하나로 WebView를 운반한다. `html`은 마운트와 재적재 시점에만 `themedEditorHtml(colorScheme)`로 만들고 `source`는 `page.html`로 메모이즈한다. 첫 페인트용 다크 클래스 주입(9aaeed5)의 효과는 그대로이고, 실행 중 전환은 기존 `theme` 메시지가 라이브 문서의 클래스만 토글한다.

- 버린 안: `colorScheme` 메모 유지 + 다른 수단으로 재로드 억제 — react-native-webview는 `source` 내용이 바뀌면 양 플랫폼에서 반드시 재적재한다(iOS `setSource` → `visitSource` → `loadHTMLString`, Android `setSource` → `onAfterUpdateTransaction` → `loadDataWithBaseURL`). 참조 구현 둘 다 소스를 고정한다(tiptap-mobile-bridge `useMemo(() => ({html}), [])` «Stable source so the (large) inline HTML is not reloaded on every render», 10tap `Page` «its source never changes»).
- 버린 안: 번들을 `prefers-color-scheme`로 중립화 — 앱이 고른 테마(`UnikitThemeProvider`)와 시스템 테마가 다를 수 있어 첫 페인트가 틀린다.

### 1.2 장애 복구 감시 — 순수 정책 모듈 + 인스턴스 재마운트 (AC-2·AC-3)

`src/editor/recovery.ts`의 `createEditorRecovery(replacePage)`가 타이머와 상태만 갖는다(React 결합 0 → 단위 테스트).

| 입력 | 동작 |
|---|---|
| 첫 설치·교체 요청 | 준비 타임아웃(10초)을 걸어요. 앱이 비활성이면 걸지 않아요. 교체할 때는 새 `key`를 발급하고 이전 페이지를 즉시 무효화해요. |
| `onPageReady(key)` | 현재 페이지가 준비 대기 중이거나 타임아웃 뒤 아직 교체되지 않았다면 한 번만 수락해요. 모든 타이머를 해제하고 백오프를 초기화해요. |
| `onPageLost(key)`(렌더러 종료·로드 오류), 준비 타임아웃 | 앱이 활성 상태이면 첫 실패는 즉시 교체하고, 이후 1·2·4·8초 뒤 교체해요. 교체 5번이 모두 준비에 실패하면 중단해요. 같은 사고는 한 번만 처리하고, 종료·로드 오류가 확인된 페이지의 `ready`는 무시해요. |
| `onAppActive` | 중단 상태면 처음부터 다시 시도해요. 대기 중인 교체는 해당 차례의 지연을 다시 시작하고, 교체 대기가 아닌 미준비 페이지에는 준비 타임아웃을 다시 걸어요. |
| `onAppInactive` | 준비 타임아웃과 교체 타이머를 해제해요. 비활성 상태에서 렌더러를 잃어도 교체는 앱이 활성 상태로 돌아올 때까지 기다려요. |
| `dispose` | 전부 해제, 이후 입력 무시 |

`native.tsx`는 `useLayoutEffect`에서 복구 감시를 시작해요. `ready`·편집 메시지·로드 오류·렌더러 종료 콜백은 해당 WebView를 렌더링할 때의 `page.key`를 사용해요. 교체 요청에서 복구 정책이 키를 먼저 바꾸므로 React가 새 WebView를 커밋하기 전에도 이전 인스턴스의 이벤트가 새 상태를 바꿀 수 없어요. `onLoadStart`를 감시 시작에 쓰지 않으므로 알림이 누락돼도 복구하고, 페이지가 먼저 `ready`를 보내도 상태가 되돌아가지 않아요. 장애와 교체 시 `ready:false`·서식·undo/redo를 초기화하고, 새 인스턴스가 `ready`를 보내면 마지막으로 수락한 Markdown을 `init`으로 복원해요.

- `reload()` 재사용을 버린 이유: 안드로이드 `WebViewClient.onRenderProcessGone` 문서는 «The given WebView can't be used, and should be removed from the view hierarchy», 10tap은 «an iOS reload does not bring an html page back»를 기록한다. B2 실측에서는 WebView 124가 `reload()`를 되살렸지만 문서가 보장하지 않는 경로이고 iOS는 잴 수 없다. 새 인스턴스 + `loadHTMLString`은 최초 마운트와 같은 경로라 양 플랫폼에서 구조적으로 성립한다.
- 준비 타임아웃 10초: 공식 RN 예제의 `COMMAND_TIMEOUT_MS = 10_000`과 같다. 10tap의 5초는 저사양 기기의 첫 적재(450 kB 인라인 HTML + tiptap 초기화)에 오탐위험이 있고 오탐은 재적재 루프로 이어진다. 초기 로드부터 매 시도에서 `ready`가 오지 않는다면 다섯 번째 교체는 65초에 시작하고, 이 교체의 준비 타임아웃까지 지나면 75초에 중단해요(앱이 계속 활성 상태이고 로드 지연은 계산에서 제외).
- `onError`에 `preventDefault()`: react-native-webview의 기본 오류 화면은 흰 바탕 «Error loading page» 오버레이라 에디터 위에 뜨면 깜빡인다. 교체가 백오프로 늦어지는 동안은 빈 화면이 낫다.
- 중복 `ready`에 `init`을 또 보내면 번들이 실행 취소 이력을 비워요. 준비 판정은 복구 정책 한 곳에서 하고, 현재 키가 준비된 뒤에만 `change`·`state`를 수락해요. 글자 수는 음이 아닌 정수만 반영해요.

### 1.3 키보드 가림 보정 — 겹침 실측 → 래퍼 바닥 여백 (AC-4)

`native.tsx`가 구독 시 `Keyboard.metrics()`를 읽고, 이후 `Keyboard` 이벤트(`willShow/didShow/willHide/didHide`)의 `endCoordinates.screenY`로 갱신해요. 120ms 뒤 래퍼를 `measureInWindow`로 재서 `max(0, 래퍼 외곽 바닥 − 키보드 상단)`을 `paddingBottom`에 넣어요. 래퍼 `onLayout`에서도 다시 맞춰요. iOS에서 교차 페이드 전환을 선호할 때 RN이 보고할 수 있는 `screenY: 0` 등 양의 유한 좌표가 아닌 값은 보정에 쓰지 않아요.

- `flex-1` 래퍼에서 패딩은 내부 WebView만 줄여요. 외곽 바닥에서는 이미 적용한 패딩을 다시 빼지 않아요. 독립 리뷰에서 `willShow`·`didShow`를 연달아 보내면 이전 식이 패딩을 `300 → 0`으로 떨어뜨리는 것을 재현했어요.
- 부모가 이미 피하면 겹침 0 → 아무것도 안 한다. 도그푸딩 앱처럼 안드로이드에서 `KeyboardAvoidingView`의 `behavior`를 주지 않은 화면이 실측 결함(B3)이었고, Expo의 엣지투엣지 기본에서 `adjustResize`는 창을 줄이지 않으므로 «그냥 동작»이 기본 계약이어야 한다.
- 버린 안(10tap 방식): 겹침을 `inset` 메시지로 번들에 보내 `.ProseMirror` 여백과 ProseMirror `scrollMargin`/`scrollThreshold`를 바꾼다 — 프로토콜 확장·동적 props·스크롤 여유 계산이 따라 붙는다. WebView를 실제로 줄이면 페이지 안 논리가 전부 «보이는 뷰포트» 기준으로 맞춰져 번들 변경이 여백 상수 하나로 끝난다.
- 버린 안: 문서에 «소비자가 `KeyboardAvoidingView behavior=\"padding\"`으로 감싸세요»만 적는다 — 계측으로 동작은 확인했으나(Level 1 실험) 도그푸딩 앱조차 그러지 않았고 소비자가 실수하면 치명적(입력 줄이 안 보임)이라 라이브러리가 안전망이 된다.

### 1.4 캐럿 여백·재노출 (AC-4·AC-6)

번들 `main.ts`:

- `scrollMargin`과 `scrollThreshold` 아래쪽을 모두 24px로 지정해요. Android IME가 캐럿을 이미 보이는 영역 끝에 배치하면 하단 여백만 설정해서는 ProseMirror가 스크롤을 시작하지 않아요.
- `resize`·`input`·`compositionend` 이벤트는 프레임당 한 번으로 묶어요. 포커스가 있으면 DOM 선택의 위치를 읽어 `#editor`를 스크롤해요. 빈 줄에서 범위의 높이가 0이면 단락의 직사각형을 써요. 트랜잭션 없이 움직이므로 `change` 메시지를 보내지 않아요.
- 짧은 텍스트 선택이 이미 보이는 영역에 있고 아래 공간이 부족하면 36px을 확보해 Android 선택 핸들에 자리를 내줘요. 긴 선택이나 화면 밖으로 드래그 중인 선택의 위치는 강제로 바꾸지 않아요.
- 버린 안: `editor.on("focus")`에서 `tr.scrollIntoView()` — 헤드리스 실측에서 클릭 직후 에디터 상태의 선택이 DOM보다 늦게 동기화되어 **방금 전 선택 위치로 화면이 튀었다**(중간 단락 클릭 뒤 `scrollTop` 0 → 757). 측정 뒤 제거했다.

## 2. 점검하고 바꾸지 않은 것

| 항목 | 판정 | 근거 |
|---|---|---|
| 명령 `id` 상관·타임아웃 | 두지 않음 | 공개 API(`setMarkdown`·`runFormat`·`runCommand`)는 모두 응답 없는 명령이라 걸어줄 호출자가 없다. 참조 구현의 id는 `getJSON(): Promise` 같은 값을 돌려주는 명령의 상관용이다(공식 `TiptapBridge.ts`: «Generous, because every command responds synchronously in the editor»). 유실은 «페이지 미준비» 상태로만 일어나므로 준비 타임아웃(§1.2)이 그 감시를 대신한다. 안드로이드 중복 실행(RNW #3305)은 제보자가 «I was totally wrong here»로 철회한 오탐 — 이슈 원문 확인 |
| iOS 브리지 준비 폴링 | 불필요 | 참조 구현은 `didFinish` 뒤 `window.tiptapBridge`를 폴링하지만, 이 라이브러리는 문서가 준비된 뒤 스스로 `ready`를 보내고 호스트가 그 응답으로 `init`을 보낸다. 핸드셰이크 방향이 반대라 폴링이 필요 없다 |
| 첫 페인트 화이트 플래시 | 유지·재확인 | 다크 클래스 주입을 «적재 시점 1회»로 옮기고 녹화로 재확인(99·100프레임 모두 흰 프레임 0) |
| iOS 실기기 | 미해소(환경) | 이 머신에 Xcode·iOS 시뮬레이터가 없다. 플랫폼 대칭 코드(새 인스턴스 마운트·`Keyboard` 이벤트·`measureInWindow`)로 두고, `.github/workflows/ios-check.yml`(apps/expo 빌드·실행 전용)의 apps/mobile 확장을 제안한다 |
| WebView 서피스 캡처 | 해소 | `adb exec-out screencap -p`·`adb shell screenrecord`는 WebView 서피스를 담는다(B6) |
| 캐럿 가림 | 고침 | §1.3·§1.4 |
| 콘텐츠 높이 미보고(자동 높이) | 미지원 유지 | 현 계약은 `flex-1` 안에서 문서가 스크롤되는 전체 화면 편집기. 자동 높이는 새 prop(높이 메시지·컨테이너 높이 피드백)이 필요한 기능 추가라 요청 범위 밖 — 로드맵 |
| 표 셀 안 리턴 | 해당 없음 | StarterKit에 Table 확장이 없고 포맷 9종에 표가 없다 |
| `keyboardDisplayRequiresUserAction={false}` | 보류 | iOS 전용·사적 API 스위즐. 양 참조가 쓰지만 안드로이드는 같은 수단으로 못 열고(B4) 10tap은 숨은 TextInput + 네이티브 모듈로 따로 해결한다. 한쪽만 고치면 플랫폼이 어긋나고 iOS 실측이 없어 로드맵 |
| `hideKeyboardAccessoryView` | 미변경 | iOS에서 «완료»가 유일한 키보드 닫기 수단일 수 있는 앱에서 빼면 회귀 — 소비자 판단 |
| 보안 기준선 | 유지·확인 | 가이드의 RN 주의 3건(`onMessage` 필수·`true;` 접미·인라인 HTML)과 Security 절(신뢰 HTML만·들어오는 메시지 검증)을 이미 충족하고 `originWhitelist`는 가이드의 `['*']`보다 좁다 |

## 3. 수정 파일

| 영역 | 파일 |
|---|---|
| 패키지 | `src/editor/native.tsx`(페이지 소스 고정·복구 연결·키보드 겹침·중복 `ready` 가드) · `src/editor/recovery.ts` 신규 · `editor-web-view/src/main.ts`(캐럿 재노출·파싱 실패 처리) · `editor-web-view/{index.html,vite.config.ts}`(주석 제거) · `src/editor/editor-html.ts` 재생성물 |
| 테스트 | `packages/unikit/test/editor-recovery.test.ts` · `apps/web/tests/editor-web-view.spec.ts` |
| 규칙 장치 | `packages/unikit/scripts/audit-design.ts`(검사 (j) 대상에 `editor-web-view/src` 추가) · `AGENTS.md`(주석 금지 범위·에뮬레이터 캡처 경로) |
| 문서 | `packages/unikit/CHANGELOG.md` · `docs/components.md` · `packages/unikit/README.md` · `llms.txt` · `docs/roadmap-components.md` · `docs/sdd/99-implementation-evidence.md`(BLOCKED 해소 표기)·`102-*`·`ledger.md` |

## 4. 검증 계획

- 게이트: 루트 `bun run typecheck`·`bun run audit:design`·`cd packages/unikit && bun test`·`bun run build:editor`·`bun run test:visual`.
- 헤드리스 Chromium(Playwright): 수정 전·후 번들을 같은 스크립트로 — 문서 끝·중간에서 뷰포트 800→300 축소, 축소 뒤 입력, 클릭 직후 불필요 스크롤 없음, `change` 메시지 증가 0.
- 에뮬레이터(emulator-5554, AVD `unikit`): 다크 첫 페인트 녹화 · 실행 중 테마 전환(임시 롱프레스 토글 계측 — 원복) · 키보드 띄우고 끝줄 입력 · `kill -9` 렌더러 · `ready` 미도착 번들(임시 계측 — 원복)로 백오프 와이어링.
- 계측은 전부 원복하고 `git status`로 확인한다. 에뮬레이터에 남은 시험 문서는 앱의 삭제 흐름으로 지운다.

## 5. 번들 소스 주석 제거와 근거 이전 (2026-11-30 추가)

사이클 102 초고는 `editor-web-view/src/main.ts`에 설명 주석 3덩어리를 새로 넣었다. audit (j) 대상이 아니라는 이유였는데, 조항의 취지(«코드의 의미는 이름·타입·구조로, 설계 근거는 docs/sdd와 커밋 메시지로»)에 어긋난다. 같은 파일에 사이클 94~95부터 남아 있던 주석 10덩어리도 audit (j) 범위 밖이라 2026-11-28 전면 소거에서 빠져 있었다. 사용자 지시로 13덩어리 38줄을 전부 지우고, 검사 (j)에 `editor-web-view/src`와 `vite.config.ts`를 추가했어요. `index.html`에 남은 CSS 주석도 지웠어요.

주석으로만 남아 있던 설계 근거는 여기로 옮긴다(지식 보존).

- **번들의 타입·검사 테이블은 `editor-toolbar.tsx` 계약의 의도적 복제다.** 단일 HTML 번들이 패키지 배럴을 끌어오면 react까지 번들에 들어오므로 타입과 `FORMAT_CHECKS`를 복제한다. 본문 타이포그래피는 `editor-prose.css`를 그대로 import한다.
- **placeholder는 `Placeholder.configure`의 옵션으로 지정한다.** `editorProps`의 `data-placeholder` 속성은 확장 기본값(«Write something …»)에 덮어씌워진다. 함수형 placeholder를 쓰는 이유는 브리지 `init`이 온 뒤에 문구를 바꿀 수 있게 하기 위해서다.
- **문구만 바꿀 때는 빈 트랜잭션(`redrawPlaceholder`)으로 충분하다** — Placeholder 장식은 문서 상태가 바뀔 때 다시 만들어진다. 하지만 플레이스홀더가 문서와 함께 바뀌는 `init`에서는 `replaceDocAndResetHistory`를 함께 거친다.
- **`replaceDocAndResetHistory`가 히스토리를 비우는 이유** — `setContent`가 한 단계로 기록되어, 그대로 두면 첫 실행 취소가 불러오기 이전의 빈 문서로 돌아가 오토세이브 내용을 잃는다.
- **`change`는 디바운스 없이 즉시 보낸다.** RN 쪽에 500ms 저장 디바운스가 있고, 웹 쪽 지연 큐는 뒤로 가기(WebView 파괴) 때 마지막 입력을 잃는 창을 만든다. `chars`는 이미 키 입력마다 가는 메시지에 얹어 추가 트래픽이 0건이다.
- **`state`는 서식·undo/redo 가능 여부가 바뀔 때만 보낸다.** 매 트랜잭션마다 보내면 키 입력 하나하나가 RN 리렌더를 일으킨다(사이클 94). 디듀프 키에 `chars`는 넣지 않는다.
- **`__mdReceive`의 바깥 빈 `catch`는 제거했어요.** 독립 리뷰에서 깊게 중첩된 문서가 마크다운 파싱 중 예외를 낸다는 것을 재현했어요. 문서 교체에서만 파싱 실패를 잡고, 경고를 남긴 뒤 원문을 코드 블록에 표시해요. 불러오기 자체는 `change`를 보내지 않아요. `JSON.parse`의 `catch`는 잘못된 메시지를 거르는 데 남겨요.
- **`scrollMargin`·`scrollThreshold` 네 변을 모두 지정해요.** ProseMirror `getSide`는 없는 변을 `undefined`로 돌려 계산 결과가 `NaN`이 돼요. `ScrollInsets` 타입은 네 변을 모두 요구해요.
- **인라인 HTML 구성** — `index.html`의 라이트·다크 색은 `src/theme/tokens.ts`와 맞춰요. 본문 타이포그래피는 `main.ts`가 가져오는 `editor-prose.css`가 담당해요. `.tiptap`의 `min-height`는 여백을 포함한 WebView 화면을 편집 영역으로 써요. Vite가 스크립트와 CSS를 HTML 하나로 묶어요.
- **캐럿 재노출이 DOM 선택을 읽는 이유** — §1.4(포커스 직후 에디터 상태의 선택이 DOM보다 늦게 동기화되어 상태 선택으로 스크롤하면 화면이 튄다).

주석 제거 빌드는 헤드리스 기준표(§4)에서 직전 빌드와 같은 값을 낸다(문서 끝 축소 23.7·중간 축소 24.4·축소 뒤 입력 24.4·불필요 스크롤 없음·`change` 증가 0).
