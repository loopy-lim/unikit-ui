# 사이클 110 실행 증거 — UI 스레드 제스처와 RN 결함 수리

대상 스냅샷: 9d50042(main) 위의 작업 트리(2026-12-01). §1~5는 중단 전 작업의 기록이에요. 손잡이 드래그 수정 이후의 검증과 현재 판정은 §6에 있어요.

## 1. 구현 결과 (AC 대응)

- **AC-1** — 슬라이더·서랍·토스트의 화면 추적이 `useDrag({ track })`의 모션 값으로 바뀌었어요(§3.2·3.3). JS를 300ms/700ms 붙잡는 3초 제스처에서 250ms 이상 정지가 기준선 3회 → 0회(2회 반복 모두).
- **AC-2** — JS가 한가할 때 `dumpsys gfxinfo` 총 프레임이 슬라이더 358→358·359, 서랍 360→401, 토스트 352→353, ScrollArea 370→371·372(±2% 안).
- **AC-3** — 단일 썸 채움이 웹(시각 베이스라인 갱신)·네이티브(구성요소 페이지 캡처) 모두 최솟값부터 나와요. 캐러셀 항목이 뷰포트 폭으로 페이지 처리돼요(캡처 `c-carousel`, 실험실 `lab-carousel`).
- **AC-4** — ScrollArea 기본 경로 370/370/371 → 371/372/372. `<ScrollBar />` 옵트인 경로는 구성요소 페이지 캡처로 확인(우측 막대).
- **AC-5** — 헤드리스 Chromium 2건 통과(`auto-height editor reports…`, `full-height editor never reports…`). 에뮬레이터: 빈 문서 160dp(최소) → 9단락 입력 뒤 377dp(`WebView [0,396][780,1150]`).
- **AC-6** — §2.

## 2. 기계 검증

| 명령 | 결과 |
|---|---|
| `cd packages/unikit && bun test` | **123 통과 / 0 실패**(11파일 — 기존 117 + `test/motion-values.test.ts` 6) |
| `cd packages/unikit && bun run audit:design` | **12/12** — (d) registry 65종 동일, (j) 주석 0건(267파일), (k) 500줄 이내(408파일) |
| `cd packages/unikit && bun run build:editor` | exit 0 — `dist/index.html` 454.53 kB(gzip 143.91 kB), `editor-html.ts` 재생성 |
| `bun x tsc --noEmit -p packages/unikit` | 에러 12건 전부 `../../../gpui-mobile/host/src/unikit/*` — 다른 세션의 미커밋 `src/bridge/gpui.tsx`가 끌어온 것. **저장소 안 파일(이번 변경 포함) 0건** |
| 루트 `bun run typecheck` | `@unikit/web`·`editor-web-view`·`desktop`·`mobile`·`expo` exit 0, `@unikit-bridge/ui`만 위 GPUI 12건으로 exit 2 |
| 루트 `bun run test:visual` | **131 통과**(Playwright 컨테이너) — 기존 128 + 자동 높이 2 + 다른 세션의 `landing-form.spec.ts` 1. `slider-chromium-linux.png` 베이스라인만 의도한 변화로 재생성(`-g 'component page — slider' --update-snapshots`) |

## 3. 에뮬레이터 실측 (emulator-5554 · AVD `unikit` · android-35 · 780×1688@320dpi)

### 3.1 120Hz 세팅과 한계

- `emulator -avd unikit -vsync-rate 120` + `settings put system min_refresh_rate 120`·`peak_refresh_rate 120` → `dumpsys SurfaceFlinger` «VSYNC period: 8333333 ns», `mActiveRenderFrameRate=120.00001`. 종료 시 두 설정을 `settings delete`로 되돌리고 `wm size reset` 상태를 유지했어요(다른 프로젝트가 남긴 `Override size: 2560x1600`는 측정 중에만 해제).
- GPU: `-gpu host`(RTX 4060, gfxstream)는 120fps 측정이 더 고르게 나왔지만 두 번 모두 «error null ctx»와 함께 에뮬레이터가 죽어 최종 표는 `-gpu swiftshader_indirect`예요. 호스트 GPU로 얻은 기준선(죽기 전, 기준선만): 슬라이더 멈춤 끔 341·켬 180(정지 3), 차트 313·154(3), 스크롤 343·293(0), 서랍 401·170(3), 토스트 370·178(3) — 경향은 §3.2와 같아요.
- 녹화(`screenrecord`)의 프레임 수는 인코더가 프레임을 떨어뜨려 왕복 편차가 커서(같은 빌드·같은 제스처에서 234~299) 프레임 비교에는 `dumpsys gfxinfo`의 «Total frames rendered»를 썼고, 녹화는 250ms 이상 정지 횟수(프레임 타임스탬프 간격)에만 썼어요.
- 빌드는 디버그(dev client + Metro)라 JS 비용이 릴리스보다 크지만, UI 스레드 경로는 빌드 종류와 무관해요. 5회 교차는 하지 못했어요(교차 1회 + 새 트리 2회) — 수치는 «경향」으로 읽어야 하고, 정지 횟수(3회 ↔ 0회)만이 2회 모두 재현된 사실이에요.

### 3.2 기준(9d50042 워크트리 Metro) ↔ 새 트리, 3초 `input swipe`

| 시나리오 | 기준 멈춤 끔: 총 프레임 / 마감 누락 | 새 멈춤 끔 | 기준 멈춤 켬: 총 프레임 / ≥250ms 정지 | 새 멈춤 켬 |
|---|---|---|---|---|
| 슬라이더(step 0.1) | 358·357 / 3 | 358·359 / 0 | 194 / **3**(309ms) | 323·322 / **0** |
| 서랍 드래그 | 360·352 / 21 | 401·401 / 6 | 236 / **3**(310ms) | 400·400 / **0** |
| 토스트 스와이프 | 352·351 / 6 | 353·353 / 7 | 208 / **3**(309ms) | 353·353 / **0** |
| 캐러셀 | 항목 붕괴 — 381·382는 오버스크롤 반동 | 410·410 / 0 | — | 409·410 / 0 |
| ScrollArea | 370·370·371 / 1 | 371·372·372 / 2 | 371 / 0 | 371·372 / 0 |
| 차트 브러시 | 303 / 18 | 302·303 / 10 | 173 / 3(309ms) | 179 / 3(309ms) — JS 경로 유지 |

- «멈춤 켬»은 실험실 토글(JS 스레드 300ms 붙잡기 / 700ms 주기). 기준선의 정지 3회는 3초 제스처의 4.3주기와 일치해요(녹화에서 308.6·308.8·309.7ms).
- 새 트리의 썸 위치 시계(녹화 추출): 163 → 647px까지 8.3ms 간격(323표본), 50ms 초과 간격 0 — 손가락 끝 좌표(660px)와 일치(앞서 썼던 첫 이동 좌표 기반 점프는 52px 앞서 갔고 터치 시작 좌표로 고쳤어요).
- 캐러셀 410프레임은 `pagingEnabled` ScrollView의 네이티브 페이지 애니메이션이라 0 누락이에요. 차트 브러시는 이 주기에서 바꾸지 않아 그대로예요.

### 3.3 원리 검증 (`/perf-probe`)

| 행 | 방식 | JS 멈춤 켬 4초 스와이프 |
|---|---|---|
| A | `Animated.View` + `onTouchMove={Animated.event(useNativeDriver)}` | 위치 361개, 16ms 초과 간격 0 |
| B | PanResponder + `Animated.Value.setValue`(JS) | 8ms 추적 325ms ↔ 375ms 정지 반복 |
| H | reanimated `createAnimatedComponent(RN Animated.View)` + 같은 이벤트 | 표면상 121fps지만 JS 멈춤 구분 없이 추적 — 드라이버 경로는 채택하지 않음(B3) |

### 3.4 자동 높이 (에뮬레이터)

도그푸딩 화면에 `autoHeight`를 임시로 켜서(원복) 빈 문서 → WebView `[0,396][780,716]`(160dp) → 본문 탭·9단락 입력 → `[0,396][780,1150]`(377dp). 빈 문서에서 본문 아래 빈 곳을 탭하면 텍스트 필드가 아니어서 키보드가 열리지 않아요(문서화).

### 3.5 안드로이드 키보드 중계 — 측정과 철회

숨은 TextInput(`focus()` → IME) → `keyboardDidShow` 뒤 지연 포커스 이동을 여러 지연(0·120·250·350ms)으로 시도했어요. `ImeTracker`:

```
onRequestShow SHOW_SOFT_INPUT (hidden EditText) → onShown
+168ms onRequestHide HIDE_SOFT_INPUT (ORIGIN_CLIENT)
       onRequestShow ATTACH_NEW_INPUT (WebView WebEditText)
       onCancelled PHASE_CLIENT_APPLY_ANIMATION / PHASE_WM_ABORT_SHOW_IME_POST_LAYOUT
       onHidden
```

지연과 무관하게 IME가 켜인 뒤 WebView가 포커스를 되찾고, RN `ReactEditText.clearFocus`의 숨김이 뒤따라 WebView 쪽 표시가 중단됐어요. 보이는 200×40 입력으로도 같았고(가시성 문제 아님), 제목 입력란 탭은 키보드가 유지돼요(WebView 존재 자체의 문제도 아님). 동작하지 않는 코드는 남기지 않았고, `keyboardDisplayRequiresUserAction={false}`(iOS)만 남았어요.

### 3.6 화면 캡처

- 구성요소 페이지(`unikitexpo://component/<slug>`): 캐러셀 «슬라이드 하나 (1/5)» 뷰포트 폭·이전 버튼 비활성, 슬라이더 단일 썸 최솟값부터 채움·범위 채움, ScrollArea·서랍·Sonner 정상(`/tmp/unikit-perf/shots/c-*.png`).
- 웹 슬라이더 베이스라인: 썸 33%·채움 0→33%(`apps/web/tests/visual.spec.ts-snapshots/slider-chromium-linux.png`).

## 4. 남은 것

- **독립 리뷰 BLOCKED** — 자식 2편(R1 코드·아키텍처, R2 보안·신뢰성)이 `pi_pi_zai` 5시간 사용량 제한(429, 1308)으로 판정 없이 종료. 라우터에 `record-failure`로 기록(쿨다운 `pi_pi_zai:*` 2026-12-01T05:34:38Z까지). §5는 오케스트레이터의 `role-perspective self-review`라서 독립성이 없어요.
- **실기기 120Hz 실측 없음** — 에뮬레이터 게스트 vsync만. GPU 소프트웨어 렌더러라 프레임 비용이 실기기와 다르고, 디버그 빌드라 JS 비용이 릴리스보다 커요.
- 차트 브러시·resizable은 JS 경로. 토스트 안전 영역, 안드로이드 키보드 중계(네이티브 모듈), iOS 실측은 로드맵.
- `apps/expo/app/perf.tsx`·`perf-probe.tsx`는 실험실 화면으로 남겨두었어요(인덱스 링크 없음 — 딥링크 `unikitexpo://perf`).

## 5. role-perspective self-review (오케스트레이터, 독립성 없음)

- 코드: `useTrackedOffset`의 `offset`이 렌더마다 새 객체가 되어 슬라이더 노드 그래프가 매 이동 재생성되던 첫 구현을 고쳤고(정지 1회 108ms → 없음), `jumpTo` 좌표 오차(52px)를 고쳤어요. 첫 웹 렌더에서 `sync`가 `useLayoutEffect`에 있어 구독 전에 값이 설정되는 순서 결함(썸이 0에 붙음)을 `useEffect` + `onLayout` 동기 설정으로 고쳤어요 — 웹 슬라이더 캡처로 확인.
- 보안·신뢰성: `height`는 `Number.isFinite && ≥ 0`만 반영, 1px 미만 무시, `autoHeight` 메시지는 `initialized` 뒤·불리언만. 번들의 `ResizeObserver`는 모듈 수명과 같아 해제 대상이 아니에요. `perf.tsx`의 JS 멈춤은 토글해야만 켜져요.
- 뺀 것: Animated.ScrollView 바인딩(프레임 370→283), 안드로이드 키보드 중계(동작 안 함), 드라이버 하이브리드 래퍼(네이티브 연결 안 됨).

## 6. 재개 후 검증 — Android 슬라이더 손잡이

- 수정 전 `unikitexpo://perf`에서 손잡이 중앙부터 오른쪽으로 드래그하면 값 `40.0`, 이동 콜백 `0`이 그대로였어요. 빈 트랙에서 같은 끝점으로 드래그하면 `76.6`, 이동 콜백 `56`이었어요. 트랙과 손잡이에 같은 PanResponder를 붙이지 않도록 분리했어요. 손잡이는 네이티브 터치 추적만 붙이고, 트랙이 responder 콜백을 처리해요. 슬라이더는 첫 이동의 PanResponder 델타를 역산하는 대신 브리지가 기록한 터치 시작 좌표를 써요.
- 회귀 검사: `python3 apps/expo/scripts/check-slider-android.py emulator-5554 --adb /home/loopy/Android/Sdk/platform-tools/adb`. 실제 구성요소 페이지의 접근성 트리에서 손잡이 위치를 찾아 드래그해요. 제어형 슬라이더 값은 손잡이에서 `40 → 55`, 트랙에서 `55 → 24`였고 화면 위치도 같은 방향으로 변했어요. `unikitexpo://perf-probe`의 세로 손잡이는 중앙 y=1107에서 위로 드래그하자 y=997로 이동했어요.
- 120Hz Android 에뮬레이터(디버그 빌드, SwiftShader)에서 JS 멈춤을 켜고 손잡이부터 3초 스와이프를 2회 했어요. 두 회차 모두 값이 `40.0 → 88.0` 부근으로 바뀌었고, 추적이 시작된 뒤 녹화에서 위치 변화 간 250ms 이상 정지는 없었어요. 한 회차에서 손을 뗄 때 잠깐 뒤로 움직였고, `gfxinfo`에는 두 회차 모두 프레임 마감 누락이 있었어요. 녹화는 위치 변화만 확인한 것이므로 120fps 달성 여부는 **미확인**이에요. 실기기 릴리스 빌드에서 같은 입력으로 교차 반복 측정이 필요해요. 로컬 원본: `/tmp/unikit-perf/runs/resume-thumb-origin/`.
- 재검증: `audit:design` 12/12, 라이브러리 단위 테스트 124건, Playwright 시각 회귀 131건, 에디터 번들 빌드 통과. 루트 `typecheck`는 기존 외부 GPUI 경로 `../gpui-mobile/host/src/unikit/`의 12개 오류로 실패했고 Expo를 포함한 다른 워크스페이스는 통과했어요. 포털 MCP 동봉 데이터는 이 환경에 `../unikit` 체크아웃이 없어 재생성하지 못했어요.
- 독립 코드 리뷰에서 두 번째 스와이프가 이동 후에도 손잡이 위에서 시작할 수 있는 검사 허점을 확인했어요. 회귀 검사에 시작점이 이동한 손잡이 바깥인지 확인하는 조건을 넣고 같은 에뮬레이터에서 다시 통과했어요.

## 7. 앱의 고주사율 요청과 GPUI 제거

- Expo 쇼케이스와 UniKit Markdown 모바일 앱에서 [공용 Expo 설정 플러그인](../../scripts/with-preferred-refresh-rate.cjs)을 적용했어요. Android 앱 창은 현재 해상도에서 지원되는 120Hz 이하 모드 중 가장 빠른 것을 요청해요. 해당 모드가 없으면 창 설정을 건드리지 않아요. iOS는 `CADisableMinimumFrameDurationOnPhone`으로 ProMotion 고주사율을 허용해요. 이 설정은 새 네이티브 빌드에 반영돼요. Expo Go나 운영체제의 절전 정책을 바꾸지는 않아요.
- 두 앱의 Android prebuild, Expo `assembleRelease -PreactNativeArchitectures=x86_64`, 모바일 `:app:compileReleaseKotlin`이 통과했어요. iOS는 두 앱의 Expo 설정을 확인했고 기기에서는 실행하지 않았어요.
- Android 릴리스 APK를 `emulator-5554`에 설치했어요. 테스트 중 `min_refresh_rate`와 `peak_refresh_rate`를 해제한 상태에서 `dumpsys window`의 앱 창 `preferredDisplayMode=1`, `dumpsys display`의 모드 1 `120.00001Hz`, `SurfaceFlinger`의 vsync `8333333 ns`를 확인했어요. 에뮬레이터에는 120Hz 모드 하나만 있어 60Hz에서 전환되는지는 검증하지 못했어요. 테스트 후 두 시스템 설정은 원래 값으로 돌려놓았어요.
- 릴리스 빌드에서 슬라이더 손잡이부터 3초 스와이프를 5회 재실행했어요. 모두 값이 `40.0`에서 `87.9` 또는 `88.0`으로 바뀌었지만, `gfxinfo`에서 모든 회차에 프레임 마감 누락이 있었어요. 디스플레이 모드 요청은 확인했고, 지속 120fps 달성은 확인하지 못했어요. 원본은 `/tmp/unikit-perf/runs/frame-lock-release/`에 있어요.
- UniKit UI의 GPUI export 조건과 브리지 파일을 제거했어요. 외부 GPUI 저장소는 변경하지 않았어요. 이제 루트 `typecheck` 전체가 통과하며, `audit:design` 12/12, 단위 테스트 124건, 시각 회귀 131건도 통과했어요. 독립 리뷰에서는 생성된 네이티브 설정, 앱 창 요청 자료와 GPUI 제거 범위를 확인했어요.

### Android 에뮬레이터 2대 교차 확인

같은 Expo 릴리스 APK로 각 기기에서 전역 주사율 설정 없이 확인했어요. `emulator-5554`(`unikit`)에서는 앱의 요청과 활성 모드 모두 120Hz였고, `emulator-5556`(`flake-probe`)에서는 둘 다 60Hz였어요. 두 기기 모두 지원 모드가 하나뿐이므로 한 기기에서 모드가 전환되는지는 이 검사로 확인할 수 없어요.

두 기기 모두 쇼케이스의 손잡이·빈 트랙 드래그에서 값과 손잡이 위치가 바뀌었어요. 성능 실험실의 3초 손잡이 드래그도 기기별 5회 모두 목표 위치에 도달했어요. `gfxinfo`에서 120Hz 기기는 5회 모두 프레임 마감을 놓쳤으므로 지속 120fps는 확인하지 못했어요. 원본은 `/tmp/unikit-perf/runs/two-emulators/`에 있어요. 검사 후 기존 주사율 설정과 `emulator-5556`의 기존 APK 및 전면 앱을 복원했어요.
