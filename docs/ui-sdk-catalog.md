# @ui-sdk/core 53종 카탈로그 — RN 구동 («다 go» M3, 이슈 #42)

`@unikit-bridge/ui/behaviors/ui-sdk-catalog`가 단일 출처예요. 이 문서는 그
전사(轉寫)고, `bun run probe:ui-sdk` (14)가 매 실행마다 실물과 대조해요.

## 요약

- **53종** — 에픽 표기 «51종»은 발표 시점 집계(실측: alert-dialog·time-input
  별도 export 포함). 전종 팩토리가 존재·함수.
- **이중 유지 35종** — UniKit 62종과 동일 기능(에픽 표기 34종 — 재계산에서
  trigger-menu↔context-menu 대응 포함). 양쪽 중 어느 한쪽이 바뀌면 계약이
  갈라져요 — 프로브가 소스·배럴 재수출 존재를 검사해요.
- **Android 화면 실증 18종** — 기존 12종에 Accordion·Collapsible·Color Picker·Label·Scroll Area·Toast를 추가했어요. [개폐 스모크](../.maestro/z-ui-sdk-disclosure.yaml)와 [네이티브 표면 스모크](../.maestro/z-ui-sdk-native-surfaces.yaml)를 다시 실행할 수 있어요.
- **나머지 35종** — 프로브 (1)–(13)의 커널 패밀리 검증과 (17)의 기본 슬롯 바인딩 결과를 참고할 수 있어요. 개별 컴포넌트의 전체 터치·키보드·보조기기 동작까지 검증한 것은 아니에요.
- **커널 패밀리 의존(이행적)** — form 32종·gesture 10종·modality 43종·motion 24종·popup 16종·press 4종·roving 36종.

## 패밀리

| 패밀리 | 커널 | RN 계약 | 검증 |
|---|---|---|---|
| press | 상태기계(벽 없음) | 프레임워크 이벤트만 | 프로브 (2)–(7)·uisdk-press/toggle |
| popup | createPopup | position() rect 캐시·문서 실 이벤트 대상 | 프로브 (9)·uisdk-popover |
| form | ElementInternals 등가 | attachInternals·ownerDocument 리스너 | 프로브 (10)·uisdk-form |
| roving | 가상 포커스 레지스트리 | document.activeElement | 프로브 (11)·(15)·uisdk-roving·uisdk-hwkeys(하드웨어 키) |
| gesture | 문서 포인터 드래그 | pointermove/rAF flush | 프로브 (12)·uisdk-slider |
| modality | layers·창 리스너 | 바깥누름·Escape·잠금 | 프로브 (13)·uisdk-dialog |
| motion | 등장/퇴장 presence | 즉시 전환(마운트 수명은 modality에서 검증) | 프로브 (13) 언마운트 수명 |

## 53종 전체

| @ui-sdk/core | 팩토리 | 패밀리(이행적) | UniKit 동일 기능 | RN 근거 | 비고 |
|---|---|---|---|---|---|
| `accordion` | `accordion` | form·modality·motion | accordion | 화면 | 기본 항목·단일 개방·비활성 항목 |
| `alert-dialog` | `alertDialog` | modality·motion·popup·roving | alert-dialog | 패밀리 | dialog 모듈 내 별도 export |
| `autocomplete` | `autocomplete` | form·modality·motion·popup·roving | — | 패밀리 |  |
| `avatar` | `avatar` | press | avatar | 패밀리 |  |
| `button` | `button` | form·modality | button | 화면 |  |
| `calendar` | `calendar` | form·modality·roving | calendar | 패밀리 |  |
| `carousel` | `carousel` | gesture·modality·motion·roving | carousel | 패밀리 |  |
| `checkbox` | `checkbox` | form·modality·motion·roving | checkbox | 화면 |  |
| `collapsible` | `collapsible` | form·modality·motion | collapsible | 화면 | 누르기 개폐 |
| `color-picker` | `colorPicker` | form·gesture·modality·roving | — | 화면 | OKLCH 영역 디코딩·터치 값 변경 |
| `combobox` | `combobox` | form·modality·motion·popup·roving | combobox | 패밀리 |  |
| `command` | `command` | form·modality·motion·popup·roving | command | 패밀리 |  |
| `date-input` | `dateInput` | form·modality | — | 패밀리 |  |
| `date-picker` | `datePicker` | form·modality·motion·popup·roving | — | 패밀리 |  |
| `dialog` | `dialog` | modality·motion·popup·roving | dialog | 화면 |  |
| `drawer` | `drawer` | gesture·modality·motion·popup·roving | drawer | 패밀리 |  |
| `field` | `field` | form | field | 화면 |  |
| `file-input` | `fileInput` | form·modality·roving | — | 패밀리 |  |
| `hover-card` | `hoverCard` | modality·motion·popup·roving | hover-card | 패밀리 |  |
| `image-cropper` | `imageCropper` | gesture·modality | — | 패밀리 |  |
| `input` | `input` | form·modality | input | 화면 |  |
| `label` | `label` | form | label | 화면 | 대상 탐색·네이티브 입력 초점 |
| `listbox` | `listbox` | form·modality·motion·roving | — | 패밀리 |  |
| `menu` | `menu` | gesture·modality·motion·popup·roving | dropdown-menu | 패밀리 | 이름 상이(UniKit dropdown-menu) |
| `menubar` | `menubar` | popup·roving | menubar | 패밀리 |  |
| `meter` | `meter` | press | — | 패밀리 |  |
| `navigation-menu` | `navigationMenu` | modality·motion·popup·roving | navigation-menu | 패밀리 |  |
| `number-input` | `numberInput` | form·gesture·modality·roving | — | 패밀리 |  |
| `otp-input` | `otpInput` | form·modality | input-otp | 패밀리 | 이름 상이(UniKit input-otp) |
| `pagination` | `pagination` | modality | pagination | 패밀리 |  |
| `password-input` | `passwordInput` | form·modality | — | 패밀리 |  |
| `popover` | `popover` | modality·motion·popup·roving | popover | 화면 |  |
| `progress` | `progress` | press | progress | 패밀리 |  |
| `radio` | `radioGroup` | form·modality·motion·roving | radio-group | 화면 | 이름 상이(UniKit radio-group) |
| `rating` | `rating` | form·modality·roving | — | 패밀리 |  |
| `resizable` | `resizable` | form·gesture·modality·roving | resizable | 패밀리 |  |
| `scroll-area` | `scrollArea` | gesture·roving | scroll-area | 화면 | 뷰포트 측정·썸 위치·처음/끝 이동 |
| `segmented-control` | `segmentedControl` | form·modality·roving | — | 화면 |  |
| `select` | `select` | form·modality·motion·popup·roving | select | 패밀리 |  |
| `separator` | `separator` | press | separator | 패밀리 |  |
| `slider` | `slider` | form·gesture·modality·roving | slider | 화면 |  |
| `switch` | `switchPrimitive` | form·modality | switch | 화면 |  |
| `tabs` | `tabs` | modality·motion·roving | tabs | 화면 |  |
| `time-input` | `timeInput` | form·modality | — | 패밀리 | date-input 모듈 내 export |
| `timeline` | `timeline` | roving | — | 패밀리 |  |
| `toast` | `toast` | gesture·modality·motion·popup·roving | sonner | 화면 | `toastRegion` 발행·닫기, UniKit은 sonner 포팅 |
| `toggle` | `toggle` | form·modality·roving | toggle | 화면 |  |
| `token-input` | `tokenInput` | form·modality·motion·roving | — | 패밀리 |  |
| `toolbar` | `toolbar` | form·roving | — | 패밀리 |  |
| `tooltip` | `tooltip` | modality·motion·popup·roving | tooltip | 패밀리 |  |
| `tree` | `tree` | form·modality·motion·roving | — | 패밀리 |  |
| `trigger-menu` | `triggerMenu` | form·modality·motion·popup·roving | context-menu | 패밀리 | 이름 상이(UniKit context-menu) |
| `waterfall` | `waterfall` | modality·roving | — | 패밀리 |  |

## 이중 유지 검증(자동화)

`cd packages/unikit && bun run probe:ui-sdk` — 섹션 (14)가 매번:

1. 53종 팩토리가 `@ui-sdk/core/<sdk>` export에 존재·함수인지
2. 카탈로그 `families`가 dist 소스의 이행적 foundation 의존 재스캔과 **정확히 일치**하는지
3. 이중 유지 35종의 UniKit 소스(`src/components/<이름>.tsx`)와 배럴 재수출이 존재하는지
4. 역방향 — 패키지 exports의 컴포넌트급 서브경로가 전부 카탈로그에 등재됐는지(버전 승급·신규 컴포넌트 드리프트 감지)

`@ui-sdk/core` 버전을 올리면 (2)·(4)가 커널 재배치·신규 export를 잡아요 —
카탈로그를 고치고 프로브를 다시 맞추는 것이 승급 절차예요(M0 계약).

## 슬롯 바인딩과 네이티브 화면 연결

네이티브 슬롯을 가상 요소에 연결하기 전에 `installSdkEventGlobals()`로 가상 DOM을 준비해요. 전역 `MutationObserver`와 `ResizeObserver`는 **모두** 다시 정의할 수 있거나 값에 쓸 수 있는 데이터 속성이어야 해요. 아직 없는 전역에는 새 속성을 만들어요. 하나라도 교체할 수 없으면 슬롯 종류와 관계없이 초기화에서 잠긴 이름을 알려 주는 오류가 나요. 바인딩 때도 커널 ref를 호출하기 전에 같은 조건을 확인해요. 실제 브라우저 문서가 있으면 초기화에서 브라우저의 전역을 바꾸지 않아요.

`append()`와 `remove()`로 연결한 가상 트리는 문서 순서를 따르고, `parentElement`에 부모를 지정하면 `append()`와 같은 연결이라 부모의 `children`에 들어가요. 바인딩된 슬롯은 처음부터 가상 `body`의 자식이라 모드 호출 없이 연결되고 문서 조회로 찾아요. 바인딩되지 않은 요소는 트리에 연결된 때만 연결이에요. `body`는 `documentElement` 아래에 있어 이벤트 경로가 요소·`body`·`html`·문서·창 순이에요. 연결은 체인의 맨 위 요소가 `documentElement`인지로 판정하고, `remove()`로 뗀 요소는 분리돼요. 팝업·포커스 모드 호출은 `getBoundingClientRect` 측정에만 쓰여요.

다른 부모로 옮기거나 트리에서 뗀 요소의 초점은 옮기기 전 경로로 `focusout`을 보낸 뒤 비워요. `focusout` 처리기가 초점을 옮겼다면 트리 변경이 끝난 뒤에도 연결된 요소에 한해 그 초점을 지켜요. 바인딩을 해제하면 그 안의 초점도 비워요. 분리된 요소는 `focus()`로 초점을 받지 못하고 `getRootNode()`는 떨어진 루트를 돌려줘요. 분리된 요소에서 보낸 이벤트는 그 서브트리 안으로만 퍼지고, `fireSdkEvent(container, …, { target })`의 `container`는 연결된 `target`의 경로에만 들어와요. 같은 부모 안에서 `append()`로 순서만 바꾸면 초점을 유지해요 — 브라우저는 이때 초점을 잃어요.

`textContent`는 자손 텍스트를 합쳐 돌려주고, 값을 넣을 때마다 자식 교체를 하나의 `childList` 기록으로 남겨요. `append(a, b, c)`는 이동 전 부모의 제거를 발생 순서대로, 새 부모의 추가를 하나의 기록으로 남겨요. 떨어진 텍스트 노드는 부모를 잃어요.

가상 `MutationObserver`는 관찰 대상과 `subtree` 범위 안의 레코드만 전달해요. 떨어진 하위 트리에 대한 조상 관찰자의 임시 구독은 다음 알림 주기에 끝나고, `disconnect()`하거나 다시 관찰하면 바로 끝나요. 콜백이 예외를 던지면 호스트에 보고하며 나머지 관찰자에게도 알림을 전달해요. 코어의 키 탐색 순서 캐시(`createOrder`)는 코어가 직접 관찰하는 부모의 레코드로만 갱신되어, 코어가 보지 않는 조상의 이동이나 다른 그룹의 제거에는 캐시가 남아요. 이는 Chromium에서 같은 코어로 재현되는 upstream 동작이고, 가상 DOM은 프로브 (18)의 `native-tree-contract`·`native-tree-fidelity`에서 Chromium 실측값을 그대로 따라요.

프로브 (16)은 Accordion의 항목 전환·비활성 처리와 Collapsible의 개폐를 확인해요. (17)은 53종의 364슬롯 전체를 연결하고 해제해요. Toast는 알림 발행 함수 `toast`가 아닌 UI 파트를 가진 `toastRegion`을 연결해요. (18)은 픽셀·스크롤 왕복·알림 수명·입력 라벨의 상태 변화까지 확인해요. 별도 프로세스에서 폼 글로벌만 설치해도 호스트 `Event`를 보존하면서 Field 라벨과 Input의 입력·값 변경·초기화가 동작하는지 확인해요. 기본 바인딩 결과는 기기 검증이나 전체 동작 검증으로 세지 않아요.

| 슬롯 | 네이티브 연결 |
|---|---|
| `color-picker/area-canvas` | `useSdkPart(instance, "area-canvas", props, "canvas")`로 픽셀을 구독해요. Expo 예제는 `sdkCanvasDataUri`와 네이티브 `Image`를 사용해요. 일반 Canvas API를 제공하지는 않아요. |
| `scroll-area/viewport`, `scroll-area/scrollbar` | `setSdkRect`, `setSdkScrollContent`, `setSdkScrollOffset`으로 레이아웃과 위치를 전달해요. `scrollObserver`는 커널의 이동 요청을 네이티브 `ScrollView`로 돌려줘요. |
| `toast/region`, `toast/root` | 가상 문서에 영역과 본문을 연결하고, 루트와 안쪽 콘텐츠의 `onLayout`을 각각 대응하는 요소에 전달해요. 콘텐츠 높이만 바뀌어도 토스트 스택을 갱신할 수 있어요. `SdkDocument.subscribeAnnouncements`로 공지 문구를 네이티브 접근성 API에 넘겨요. |
| `label/root` | 가상 트리에서 `for` 대상을 찾고 트리 변경 시 연결을 다시 계산해요. `focusObserver`로 실제 입력에 초점을 주고, 입력의 `onFocus`와 `onBlur`도 가상 요소에 전달해요. |

별도 Release 진단 화면에서 Android 에뮬레이터와 iPhone 17 시뮬레이터의 Hermes로 각각 53종의 364슬롯을 연결했어요. 앱 조작 테스트는 [별도 테스트 모음](../experiments/ui-sdk-interactions/README.md)에 두고, 실제 터치·입력 결과와 합성 이벤트 결과를 구분해 저장해요. iPhone 검증 빌드는 내부 macOS VM의 Xcode 26.0에서 Expo Swift 호환 수정과 테스트용 진입 화면을 사용했어요. 이 수정은 저장소 의존성에 반영하지 않았어요.
