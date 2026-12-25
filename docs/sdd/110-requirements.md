# 사이클 110 요구 — RN 잔여 해소와 120Hz 구동

- 원 요청(해석 없음): «이거 보고 지금 rn에서 부족한 것들 모두 채워줘. 그리고 성능상 120fps가 나오도록 해주고»
- 이어받은 지시(해석 없음): «진행해줘» — 독립 리뷰 자식 2편이 사용량 제한(429)으로 종료된 뒤 진행을 이어가라는 뜻.
- «이거»의 근거: 메시지에 첨부가 없어서 [docs/roadmap-components.md](../roadmap-components.md)의 «미지원 기능 로드맵»과 [102-implementation-evidence.md](102-implementation-evidence.md) §5 «남은 것»을 목록으로 삼았어요. 에뮬레이터 실측 중 로드맵에 없던 결함 셋(슬라이더 단일 썸 범위 채움 누락·캐러셀 항목 폭 붕괴·토스트가 상태 표시줄을 뚫음)이 추가로 드러나 같은 주기에 넣었어요.
- 기준 리비전: 9d50042(main) 위에서 작업. 작업 트리에 먼저 있던 미커밋 변경(`packages/unikit/package.json`의 `unikit-gpui` 조건·`src/bridge/gpui.tsx`, `apps/web` 랜딩 작업 5파일)은 건드리지 않는다.
- 조사: 2026-12-01 — 안드로이드 에뮬레이터(AVD `unikit`·android-35·WebView 124.0.6367.219·`-vsync-rate 120`·`min_refresh_rate`/`peak_refresh_rate` 120 → 게스트 vsync 8.33ms, `-gpu swiftshader_indirect`), 헤드리스 Chromium(Playwright 1.65.1 + 번들 `dist/index.html`), RN 0.88.1·react-native-reanimated 4.7.1·react-native-webview 14.0.1·uniwind 1.13.2 소스.

## 기준선 실측 (수정 전, 에뮬레이터)

| 번호 | 점검 항목 | 결과 | 근거 |
|---|---|---|---|
| B1 | 터치 추적이 UI 스레드에서 도는가 | **가능** — `Animated.View`의 `onTouchMove`에 `Animated.event(useNativeDriver)`를 건 상자는 JS 스레드를 300ms마다 붙잡아도(700ms 주기) 4초 스와이프 동안 8~9ms 간격으로 끊김 없이 따라옴(361개 위치, 16ms 초과 간격 0). `onResponderMove`에 건 같은 핸들러는 한 번도 갱신되지 않고, PanResponder + `setValue`(JS)는 8ms 간격으로 325ms 추적하다 375ms 멈춤을 반복 | 녹화 프레임 타임스탬프와 상자 위치 추출(`/tmp/unikit-perf/shots/probe2.mp4`, `seq.py`) |
| B2 | 카드 뷰가 터치 대상이어야 한다 | **제약** — RN 직접 터치 이벤트(`onTouch*`)는 터치 대상 뷰에만 전달된다. 슬라이더 트랙의 자식 장식 뷰, 서랍 핸들 안의 막대, 토스트 카드의 글자 뷰가 대상이면 부모의 네이티브 이벤트가 발화하지 않는다 | 슬라이더 첫 구현에서 썸이 끝에서만 갱신됨 → 내부 트랙 `pointerEvents="none"` 후 추적 |
| B3 | Reanimated 드라이버와 네이티브 이벤트 | **충돌** — `installReanimatedMotion()` 앱에서 드라이버의 `Animated.View`에 `Animated.event` 인스턴스를 넘기면 `JS Functions are not convertible to dynamic`, RN `Animated.View`를 겹쳐도(하이브리드) 네이티브 연결이 되지 않음. 모션 값(Animated 노드)도 드라이버 뷰에 넘길 수 없음 | Metro 로그, 프로브 `H` 행 |
| B4 | 기존 제스처 구성요소의 프레임 | JS 스레드가 한가하면 105~120fps(단, 슬라이더 step 1은 3.4dp마다 값이 바뀌어 느린 드래그에서 26fps로 보임 — 양자화 착시). JS를 300ms/700ms 붙잡으면 슬라이더·서랍·토스트·차트 브러시가 매번 ~309ms 멈춤(70fps 이하) | §113 3.2 표 |
| B5 | 캐러셀 항목 폭 | **결함** — 가로 ScrollView에서 `basis-full`(100%)이 콘텐츠 컨테이너 기준이라 항목이 글자 폭으로 붕괴(1·2·3·4가 나란히 65px) | 퍼포먼스 실험실 화면 캡처 |
| B6 | 슬라이더 단일 썸 범위 | **결함** — 단일 썸은 `first === last`라 채움 폭이 0. 웹도 같음. shadcn/Radix는 최솟값부터 썸까지 채움 | 웹 베이스라인 `slider-chromium-linux.png` 대조 |
| B7 | 토스트 안전 영역 | **결함** — 상단 배치 토스트가 엣지투엣지 상태 표시줄을 뚫음(인셋 없음). 이 주기에서는 고치지 않음(§112 2) | 캡처 `perf-toast.png` |
| B8 | 툴바 탭으로 키보드 열기(안드로이드, 102 B4) | **미해소** — 숨은 TextInput 중계로 IME가 `onShown`까지 가지만 160~170ms 뒤 WebView가 포커스를 되찾고 RN EditText의 `clearFocus`가 `HIDE_SOFT_INPUT`을 호출, WebView 쪽 `ATTACH_NEW_INPUT`은 `PHASE_WM_ABORT_SHOW_IME_POST_LAYOUT`로 실패 | `ImeTracker` 로그 §113 3.5 |

## 과제

1. **브리지 모션 값** — JS 상태 재렌더 없이 위치·불투명도를 갱신하는 계약. 네이티브는 RN `Animated` 노드(UI 스레드), 웹은 구독 기반 JS 값. `useDrag({ track })`이 터치 시작 좌표를 네이티브에서 잡아 델타를 돌려준다.
2. **제스처 구성요소 전환** — 슬라이더(썸·범위 채움), 서랍(고무줄 저항·스냅백), 토스트(스와이프·페이드)의 화면 갱신을 UI 스레드로 옮긴다. 값 커밋·`onValueChange` 등 JS 계약은 그대로.
3. **결함 수리** — 슬라이더 단일 썸 채움, 캐러셀 항목 폭, ScrollArea 네이티브 커스텀 스크롤바(옵트인)와 콘텐츠 크기 계약.
4. **네이티브 에디터** — `autoHeight`·`minHeight` prop(높이 메시지 프로토콜), `keyboardDisplayRequiresUserAction={false}`.
5. **측정 장치** — 120Hz 에뮬레이터 절차와 `apps/expo/app/perf.tsx`(성능 실험실), 기준 워크트리와의 교차 측정.

## 승인 기준 (AC)

- **AC-1** — JS 스레드를 300ms/700ms 붙잡는 동안 슬라이더·서랍·토스트의 화면 추적이 250ms 이상 멈추지 않는다(기준선은 매주기 3회). 에뮬레이터 120Hz에서 2회 이상 반복.
- **AC-2** — JS가 한가할 때 프레임 수와 마감 누락이 기준선보다 나빠지지 않는다(±10%).
- **AC-3** — 단일 썸 슬라이더가 웹·네이티브에서 최솟값부터 썸까지 채운다. 캐러셀 항목이 네이티브에서 뷰포트 폭으로 페이지 처리된다.
- **AC-4** — ScrollArea 기본 경로의 스크롤 프레임이 기준선과 같다(±2%). 소비자가 `<ScrollBar />`을 넘기면 네이티브에서 커스텀 막대가 나오고 OS 인디케이터가 꺼진다.
- **AC-5** — `autoHeight` 에디터가 콘텐츠 높이를 보고하고(RN·웹) 높이 진동이 없다. 헤드리스 Chromium과 에뮬레이터 둘 다.
- **AC-6** — 공개 계약: 기존 props·export는 제거되지 않고, `registry/ui` 사본이 `src/components`와 같다. 게이트 — `typecheck`(이 작업 파일 0에러)·`audit:design` 12/12·`bun test`·`build:editor`·`test:visual` 전부 exit 0.
