# 사이클 110 설계·계획 — UI 스레드 제스처 계약과 RN 결함 수리

- 전제: [110-requirements.md](110-requirements.md) (AC-1~6).
- 설계 기준: 이식 9조(export·변형·토큰 유지, 외부 엔진 없음, 플랫폼 분기는 exports 조건)와 «한 벌 소스»는 그대로. 새 의존은 0건(선택 peer도 늘리지 않음).

## 1. 결정

### 1.1 모션 값 — 플랫폼 중립 계약, 구현은 조건별 (AC-1·AC-2)

`@unikit-bridge/ui/primitives`에 다섯 함수와 한 타입을 더한다.

| 계약 | 네이티브(`motion-native.ts`) | 웹(`motion-web.ts`) |
|---|---|---|
| `createMotionValue(initial)` | `Animated.Value` + JS 거울. `set`·`animateTo`(200ms, 네이티브 드라이버) | JS 값 + 구독자. `animateTo`은 rAF 트윈 |
| `motionAdd/Subtract/Multiply/Divide` | `Animated.add/multiply/divide` 노드 | 의존 값 구독으로 다시 계산 |
| `motionMap(value, in, out)` | `interpolate({extrapolate:"clamp"})` | `interpolateClamped`(motion-math 공유) |
| `View`의 `style` | `translateX/translateY/scale/scaleX/scaleY/opacity`에 모션 값 허용 → `MotionView`가 노드를 transform에 직접 꽂음 | 첫 페인트는 `get()`으로 정적 변환, 이후 구독으로 `el.style`을 직접 갱신(React 재렌더 없음) |

- `get()`의 뜻: «JS 스레드가 마지막으로 알게 된 값». 네이티브 구동 값은 JS가 매 프레임 값을 모르므로 리스너가 거울을 갱신한다.
- 파생 값은 읽기 전용(`set` 시 Error). `scaleX/scaleY`는 범용 변환 축약에 추가(기존 `translateX/Y·scale·rotate`와 같은 취급).
- Reanimated 드라이버가 설치돼 있어도 **모션 값이나 네이티브 이벤트를 든 뷰는 코어 경로로 강제**한다(B3). 그 뷰의 등장·퇴장은 코어 드라이버의 같은 프리셋(지속시간 동일)으로 재생되고, 나머지 트리는 드라이버 그대로.
- 버린 안: Reanimated `SharedValue` + 제스처 핸들러 — 선택 peer를 의무화하고 코어 폴백이 사라짐. 버린 안: RN 기능 플래그 `useSharedAnimatedBackend`(레이아웃 속성 네이티브 애니메이션) — 기본값이 아니고 계약을 플래그에 묶을 수 없음.

### 1.2 `useDrag({ track })` — 터치 시작을 네이티브에서 잡는 델타 (AC-1)

- 터치 대상 뷰에 `onTouchStart`·`onTouchMove`로 `Animated.event` 두 개를 붙인다. 시작 좌표는 `onTouchStart`가 네이티브 값에 기록하고(JS 지연과 무관), 이동 좌표는 `onTouchMove`가 기록한다. `offset = clampMap(page − start)`가 노드 그래프로 계산돼 JS가 멈춰도 갱신된다.
- PanResponder는 그대로 두어 `onBegin/onMove/onEnd`와 리스폰더 협상(JS 계약)을 지킨다. `onEnd` 뒤 훅이 `offset`을 0으로 되돌린다 — 소비자는 `onEnd`에서 `offset.get()`(JS 거울)으로 확정 위치를 읽어 자기 기반 값에 옮겨 담는다.
- 제약(B2): 추적하려는 뷰가 터치 대상이어야 해요. 장식 자식은 `pointerEvents="none"`(슬라이더 채움·서랍 막대·토스트 본문)으로 두어요. 슬라이더는 트랙에 `dragHandlers`를 붙여 responder를 한 곳에서 받고, 접근 가능한 손잡이에는 `dragTargetHandlers`로 네이티브 터치 추적만 붙여요. 웹은 트랙에서 버블링한 포인터 이벤트를 받아요.
- `Animated.event` 인스턴스는 함수가 아니라 객체라 `typeof === "function"`으로 탐지하면 안 된다 — `__isNative`·`__attach`로 판정한다(`hasNativeAnimatedEvent`).

### 1.3 슬라이더 — 썸과 범위 채움을 노드로 (AC-1·AC-3)

- 썸 중심 = `clamp(위치_i + offset × 게인_i, 0, 트랙 길이)`. `위치_i`는 JS 상태에서 온 값(드래그 중에는 고정), `게인_i`는 활성 썸만 1. 첫 이동에서 활성 썸의 `위치`를 **터치 시작 좌표**의 값으로 옮긴다(`event.x − event.dx`) — 첫 처리 이동 좌표를 쓰면 JS 지연만큼 앞서 가는 오차가 생긴다(실측 52px).
- 범위 채움: 트랙 폭 만한 `bg-primary` 뷰를 `translateX = 상단 − 트랙 길이`로 밀어 트랙의 `overflow-hidden`이 왼쪽을 자르게 한다. 다중 썸의 아래쪽 가장자리는 같은 폭의 `bg-muted` 덮개 뷰가 가린다. 둘 다 변환이라 UI 스레드다.
- 단일 썸은 최솟값부터 채운다(Radix `Slider.Range`). 측정 전 첫 프레임은 기존 퍼센트 스타일로 그려 플래시가 없다. 측정은 `onLayout`(트랙 길이)이 맡고 `measureInWindow`은 값 환산 좌표에만 쓴다.
- 버린 안: 채움을 JS 상태로 두고 썸만 네이티브로 — JS가 멈춘 동안 썸과 채움이 어긋난다.

### 1.4 서랍·토스트 — 고무줄 지도와 스냅백 (AC-1)

- 지도는 그대로: 아래쪽 서랍 `dy ≥ 0 ? dy : dy×0.18` → `inputRange [−8000, 0, 8000]`, `outputRange [−1440, 0, 8000]`(나머지 방향 대칭). 토스트 불투명도 `|dy|`의 지도(`max(0.35, 1 − |dy|/160)`), `|dy| = dy + 2·max(0, −dy)`로 노드 조합.
- 스냅백은 `transition-transform` 클래스가 아니라 기반 모션 값의 `animateTo(0, 200ms)`다(클래스 전환은 매 프레임 CSS 전환을 촉발해 뒤처짐). 닫기 판정·속도 임계는 변경 없음. 서랍이 닫히는 동안에는 끌린 위치를 유지하고 열릴 때 0으로 되돌린다(퇴장 애니메이션이 끌린 위치에서 이어짐).

### 1.5 ScrollArea·캐러셀· ScrollView 계약 (AC-3·AC-4)

- 캐러셀: `CarouselContent`가 `onLayout`으로 뷰포트 길이를 재고(맥락 `reportViewport`), `CarouselItem`은 네이티브에서 `width`/`height`를 명시한다. 웹은 `basis-full`·스냅 그대로.
- ScrollView에 `onContentSizeChange`·`showsVertical/HorizontalScrollIndicator` 계약을 더한다(웹은 무시).
- ScrollArea는 네이티브에서 기본 경로가 **바뀌지 않는다**(OS 인디케이터). 소비자가 `<ScrollBar />`을 넘기면 네이티브에 커스텀 막대가 나오고(오프셋은 `onScroll`으로 갱신되는 모션 값, 길이는 뷰포트/콘텐츠 비율, 위치는 `motionMap`) OS 인디케이터를 끈다.
- 버린 안: `Animated.ScrollView` + `scrollOffset` 네이티브 바인딩(첫 구현). 같은 3초 스와이프에서 프레임이 370 → 283으로 떨어졌고 썸을 지워도(283) 같았다 — 비용은 이벤트 바인딩이 아니라 `Animated.ScrollView` 래퍼 자체였다(이 에뮬레이터 기준). 계약에서 제거했다.

### 1.6 네이티브 에디터 — 자동 높이와 iOS 키보드 스위치 (AC-5)

- 프로토콜: `init.autoHeight?`(초기 모드), `{type:"autoHeight", autoHeight}`(실행 전환), `{type:"height", height}`(WebView → RN, CSS px = dp). 번들은 `<html class="unikit-auto-height">`를 토글해 `#editor { height:auto; overflow:visible; padding-bottom:12px }`, `.tiptap { min-height:0 }`를 적용하고 `ResizeObserver(#editor)`·`resize`·`update`에서 `Math.ceil(#editor 높이)`가 바뀔 때만 보고한다.
- RN은 `height ≥ 0`인 유한수만 받아 1px 미만 변화는 무시한다. WebView 스타일은 `autoHeight ? {flex:0, height:max(minHeight, 콘텐츠 높이)} : {flex:1}`. 진동 검토: 높이 보고 → RN 높이 → 페이지 `resize` → `reportContentHeight`는 같은 값이라 재보고 0(헤드리스 테스트가 마지막 메시지 고정을 확인).
- 웹은 `EditorContent`의 `flex-1`을 떼고 `minHeight` 스타일만 준다(블록 요소가 콘텐츠에 맞는다).
- `keyboardDisplayRequiresUserAction={false}`: iOS에서 프로그램 포커스로 IME를 열게 하는 스위즐(tiptap mobile 가이드·10tap이 같이 씀, 사적 API — 심사 위험은 README에 명시). 안드로이드는 무시.
- 버린 안(안드로이드 숨은 TextInput 중계): §110 B8. IME가 켜진 뒤 WebView가 포커스를 되찾으면 RN `clearFocus`가 IME를 끊어 `ATTACH_NEW_INPUT`이 중단된다. JS 영역에서 막을 수 없고 네이티브 모듈이 필요하다 — 로드맵에 측정값과 함께 남긴다.

### 1.7 측정 장치 (AC-1·AC-2·AC-4)

- `apps/expo/app/perf.tsx`(성능 실험실): 고정 좌표 행(슬라이더 step 0.1·서랍·토스트·차트 브러시·ScrollArea·캐러셀)과 «JS 멈춤» 토글(300ms/700ms). `perf-probe.tsx`는 원리 검증 행(네이티브 터치·PanResponder·하이브리드).
- 절차: `emulator -vsync-rate 120` + `settings put system min_refresh_rate 120`·`peak_refresh_rate 120` → `dumpsys gfxinfo reset` → `screenrecord` + `input swipe` 3초 → `dumpsys gfxinfo`(총 프레임·마감 누락) + 녹화 타임스탬프(250ms 초과 정지 횟수). 기준은 `git worktree`(HEAD)의 Metro를 같은 포트에서 돌려 교차 측정한다.

## 2. 점검하고 바꾸지 않은 것

| 항목 | 판정 | 근거 |
|---|---|---|
| 툴바 탭으로 키보드 열기(안드로이드) | 미해소 | B8. 중계 코드는 제거(동작하지 않는 코드를 남기지 않음) |
| 차트 브러시 추적 | 유지 | 선택 사각형이 매 이동마다 컨테이너를 재렌더 — `scaleX` 노드로 옮길 수 있으나 이 주기 범위(슬라이더·서랍·토스트)를 넘어 로드맵에 둔다. 실측도 기준선과 같음(멈춤 3회) |
| resizable | 유지 | 패널 `flexBasis` 레이아웃은 네이티브 변환으로 옮길 수 없음 |
| 토스트 안전 영역 | 유지 | RN 코어에 인셋 훅이 없고 `react-native-safe-area-context`는 선택 peer가 아님 — 주입 지점 설계가 필요해 로드맵 |
| iOS 실기기 | 미실측 | 이 머신에 Xcode가 없음. `keyboardDisplayRequiresUserAction={false}`는 원문·참조 구현 2곳 근거 |
| ScrollArea 기본 경로 | 유지 | 1.5의 프레임 실측 |

## 3. 수정 파일

| 영역 | 파일 |
|---|---|
| 브리지 | `src/bridge/types.ts`(분리: `types-motion.ts`·`types-lists.ts`) · `motion-native.ts`·`motion-web.ts`·`motion-math.ts` 신규 · `motion-registry.ts`·`native-style.ts`·`native-motion.tsx`·`native-primitives.tsx`·`native-apis.ts`·`native-lists.tsx`·`native.tsx`·`web-apis.tsx`·`web-lists.tsx`·`web-primitives.tsx`·`web.tsx` |
| 컴포넌트 | `slider.tsx`·`drawer.tsx`·`sonner.tsx`·`scroll-area.tsx`·`carousel.tsx`·`editor-toolbar.tsx`(프로토콜) + `registry/ui` 같은 파일 |
| 에디터 | `src/editor/native.tsx`·`types.ts`·`web.tsx` · `editor-web-view/src/main.ts`·`index.html` · `src/editor/editor-html.ts` 재생성물 |
| 테스트·앱 | `test/motion-values.test.ts` 신규 · `apps/web/tests/editor-web-view.spec.ts`(자동 높이 2건) · `apps/web/tests/visual.spec.ts-snapshots/slider-chromium-linux.png`(의도한 변화) · `apps/expo/app/perf.tsx`·`perf-probe.tsx` |
| 문서 | `CHANGELOG.md`·`README.md`·`llms.txt`·`docs/components.md`·`docs/roadmap-components.md`·`AGENTS.md`·`docs/sdd/110-*`·`112-*`·`113-*`·`ledger.md` |

## 4. 검증 계획

- 게이트: 패키지 `tsc`·`bun test`·`audit:design`·`build:editor`, 루트 `typecheck`, `test:visual`(Playwright 컨테이너), 앱 `typecheck`.
- 에뮬레이터 120Hz: 기준 워크트리와 새 트리를 번갈아 6개 시나리오 × 멈춤 끔/켬. 멈춤 정지(≥250ms) 횟수가 AC-1, 총 프레임이 AC-2·AC-4.
- 화면: 캐러셀·슬라이더·서랍·ScrollArea·토스트 구성요소 페이지 캡처, 자동 높이 에디터 타이핑 캡처.
