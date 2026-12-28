# 변경 이력

`@unikit-bridge/ui`의 눈에 보이는 모든 변화를 이 파일에 기록해요. 형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/), 버전 규칙은 [유의적 버전](https://semver.org/lang/ko/)을 따라요. 1.0.0 이전(0.x)에서는 마이너 업데이트가 하위 호환을 깰 수 있어요 — 하위 호환을 깨는 변경에는 **⚠ 마이그레이션** 절을 붙여요.

## [미게시]

### 호환성 변경

- `@unikit-bridge/ui/nsh` 진입점과 전용 OTA 예제를 제거했어요. React Native에서는 `@unikit-bridge/ui`에서 컴포넌트를 가져오고, Expo 앱의 `/a2ui`에서 프로필 설정 예제를 확인하세요.

## [0.9.0] - 2026-12-26

### 추가

- `@unikit-bridge/ui/core`는 `react-hook-form` 없이 불러올 수 있어요. 폼 연동은 `/form`에서 가져와요. 기존 루트 진입점에서도 계속 두 모듈을 내보내요.
- `Toggle`과 `ToggleGroup`에서 `variant="line"`으로 선택한 항목을 밑줄로 표시해요. `ItemSequence`는 순번, 긴 제목, 현재 위치와 메타 정보를 한 행에 배치해요.
- `/a2ui`에 웹과 React Native에서 A2UI v1.0 메시지를 렌더링하는 프로세서와 카탈로그를 추가했어요. 기본 카탈로그는 `/a2ui/catalog-basic`, 차트와 폼 연동은 `/a2ui/optional`에서 가져와요.

### 수정

- A2UI에서 렌더링 오류가 난 노드만 안내 문구로 대체해요. 내비게이션 메뉴를 열면 연결된 패널이 표시되고, 선 그래프는 실제 x 좌표 간격을 반영해요.

## [0.8.0] - 2026-12-12

### 추가

- `@unikit-bridge/ui/nsh`에서 레지스트리 62종에 대응하는 NSH 0.8.1 컴포넌트를 내보내요. `nsh/base`의 기본 컨트롤과 UniKit의 입력·메시지·차트·편집기 도구를 조합해요. React용 props·하위 파츠와 호환되지는 않아요. [카탈로그 대응표](https://github.com/loopy-lim/unikit-ui/tree/v0.8.0/experiments/nsh-settings/catalog)에 폼·차트 등 9종의 차이를 정리했어요.
- NSH 앱에서 React 없이 기본 라이트·다크 토큰을 적용하고 네이티브 버튼을 쓸 수 있도록 `@unikit-bridge/ui/nsh`에 `applyTheme()`과 `Button`을 추가했어요.

## [0.7.2] - 2026-12-09

### 수정

- Android에서 `TextInput`의 글자색이 완전히 투명(`text-transparent` 클래스, `color: "transparent"`·`"#00000000"`·`0`)이면 React Native가 이를 정수 `0`로 넘기고, 제조사(삼성 One UI 등) `EditText`는 `0`을 "색 없음"으로 보고 기본 검은 글자색을 되살려 입력한 글자가 커스텀 OTP 칸 위로 비쳐 보이던 문제를 고쳤어요. 네이티브 브리지 `TextInput`이 투명 글자색을 감지하면 0이 아닌 알파 1/255 색으로 바꾸고 캐럿(`caretHidden`)·선택 영역·밑줄(`underlineColorAndroid`)을 함께 숨겨요. 소비자가 지정한 `caretHidden`·`selectionColor`·`underlineColorAndroid`가 있으면 그 값을 우선해요.
- `InputOTP`의 숨은 입력이 캐럿·선택 영역·밑줄과 웹 포커스 링(`focus:outline-none`·`focus:ring-0`)을 명시적으로 숨기게 했어요. 웹에서는 `caretHidden`을 `caret-color: transparent`로 연결하고 RN 전용 prop은 React Strict DOM 호스트에 넘기지 않아 콘솔 경고를 내지 않아요.
- `TextInput`에 `caretHidden`·`selectionColor`·`underlineColorAndroid`를 선택 prop으로 추가했어요.

## [0.7.1] - 2026-12-08

### 수정

- `Alert`, `CardHeader`(`CardAction` 동반 시), `AlertDialogHeader`(`AlertDialogMedia` 동반 시 `sm:` 가로 배치), `ItemContent`, `FieldContent`(`horizontal` 방향)의 가로 행(`flex-row`) 내부 콘텐츠 열에 `min-w-0 flex-1`(및 `CardAction`에 `shrink-0`)을 지정해 React Native(Yoga)와 웹에서 텍스트 세로 1글자 붕괴와 우측 넘침을 막았어요. `FieldContent`는 기본 세로(`vertical`) 방향에서 불필요한 `flex-1`을 빼 높이 붕괴를 방지해요.

## [0.7.0] - 2026-12-08

### 추가

- UI SDK 네이티브 렌더러에 Color Picker의 픽셀 출력, Scroll Area의 크기·스크롤 위치 동기화, Toast의 알림 영역, Label의 가상 트리 연결을 추가했어요. Expo 실험 화면의 Android 동작(18종)과 53종 전체 슬롯 바인딩을 확인했어요.
- 웹과 RN에서 `UnikitThemeProvider`의 `defaultPreset`과 `useUnikitTheme().setPreset()`으로 색 프리셋을 바꿀 수 있어요. Expo 아이콘·차트와 네이티브 에디터에도 적용돼요.
- 라이트 보조 텍스트와 다크 위험 버튼의 전경색을 조정했어요. 네 앱의 CSS 매핑과 네 테마 양쪽 스킴의 시맨틱 텍스트 대비를 `audit:design`으로 검사해요.
- `unikit-motion-css`로 모션 전용 CSS의 `@keyframes`·`animation`·`transition`을 미리 컴파일해 `installReanimatedMotion(sheet)`에 넘길 수 있어요. UniKit `View`는 네이티브에서 Reanimated 4, 웹에서 원본 CSS로 같은 `.motion-*` 클래스를 재생해요. 기존 무인자 설치도 그대로 동작해요.

### 변경

- **호환성 변경:** React 19가 필요해요. 네이티브 앱에는 `react-strict-dom@0.0.55`도 설치하세요.
- `View`·`Text`·`Pressable`·`TextInput`·`Image`를 React Strict DOM 0.0.55로 연결했어요. 웹은 패키지에서 StyleX 결과를 미리 컴파일하므로 앱은 기존 Tailwind 설정을 그대로 써요. 네이티브에서는 `View`·`Text`를 RN 호스트로 직접 렌더해 사용하지 않을 RSD 스타일을 계산하지 않아요. `Pressable`·`TextInput`·`Image`의 RSD 어댑터와 uniwind `className` 처리는 유지해요.
- `SectionList`에서 네이티브 렌더 창 크기를 `windowSize`로 설정할 수 있어요. 웹에서는 기존처럼 모든 행을 렌더링해요.
- 네이티브 Markdown 편집기는 긴 제목·문단 문서에서 바뀌지 않은 블록의 Markdown을 재사용해요. 목록·인용·코드 블록 등이 섞인 긴 문서에도 재사용을 적용해요. `onChange`는 전처럼 입력마다 최신 문서 전체를 전달해요.
- `MarkdownEditor`의 `synchronize()`는 처리 대기 중인 입력을 반영하고 응답을 기다려요. UniKit Markdown은 뒤로 가기 전에 이를 확인하고 저장해요. 백그라운드로 갈 때는 앱에 도착한 변경을 저장해요.
- `ChartContainer`에 선택적 `gestureDriver`를 추가해 브러시의 화면 갱신과 최종 값 반영을 분리할 수 있어요. 드라이버를 지정하지 않은 차트는 기존 경로를 쓰고, 취소된 드래그는 범위를 확정하지 않아요.
- 차트에서 포인터나 브러시를 움직일 때 전체 시리즈 경로와 접근성 요약을 다시 만들지 않고 마커·툴팁·선택 영역만 갱신해요.
- Android의 밀집 막대 차트는 반투명 효과나 사용자 클래스가 없는 불투명 단색(`#RGB`·`#RRGGBB`) 막대가 256개 이상일 때 겹치지 않는 막대를 같은 SVG 경로로 그려요. 행, 축 범위, 개별 값 선택은 그대로예요. 다른 스타일과 웹·iOS는 기존 사각형 렌더링을 유지해요.
- 명령 팔레트에서 같은 검색어로 그룹마다 전체 목록을 다시 훑지 않아요. 방향키와 Enter도 이미 계산한 검색 결과를 사용해요.
- 네이티브 모션과 드래그에서 리렌더 때 버려지던 애니메이션 값과 제스처 응답기를 만들지 않아요.
- UI SDK 카탈로그에 Accordion·Collapsible의 Android 화면 검증을 반영했어요. Expo 실험 메뉴에서 UI SDK 코어로 동작하는 항목 전환과 접기를 체험할 수 있어요. 기존 UniKit 컴포넌트의 API와 동작은 그대로예요.

### 수정

- UI SDK 네이티브 가상 DOM은 관찰자 전역이 잠겨 있으면 슬롯을 연결하기 전에 실패해요. 바인딩된 슬롯은 가상 `body`의 자식으로 시작해 모드 호출 없이 연결되고 문서 조회로 찾아요. `parentElement`로 연결한 슬롯은 `append()`와 같은 연결이에요. 다른 부모로 옮기거나 뗀 요소와 바인딩을 해제한 슬롯은 그 안의 초점을 비우고, 분리된 요소는 초점을 받지 못하며 그 요소의 `getRootNode()`는 떨어진 루트예요. 분리된 요소에서 보낸 이벤트는 그 서브트리 안으로만 퍼져요. `textContent`는 자손 텍스트를 합쳐 돌려주고 자식 교체를 하나의 `childList` 기록으로 남겨요. 가상 `MutationObserver`는 관찰 범위 안의 레코드만 전달하고, 떨어진 하위 트리의 임시 구독은 다음 알림 주기에 끝내요. 한 관찰자의 예외가 뒤 관찰자의 알림을 막지 않아요. 폼 글로벌만 준비해도 호스트 `Event`를 바꾸지 않고 가상 입력에서 값 변경 이벤트를 처리해요.
- **⚠ 마이그레이션:** `setSdkElementFormMode`와 `setSdkElementAgentMode`를 `@unikit-bridge/ui/behaviors/ui-sdk-renderer`에서 제거했어요. 바인딩된 슬롯은 호출 없이 연결되므로 호출을 지우세요. `setSdkElementPopupMode`·`setSdkElementFocusMode`는 `getBoundingClientRect` 측정에만 쓰여요.

### 내부

- 웹과 NSH가 공용 A2UI 화면 계약을 사용하도록 비공개 워크스페이스 `packages/a2ui`(`@unikit-bridge/a2ui`)와 NSH 네이티브 카탈로그·서명된 데스크톱 OTA 검증 예제 `experiments/nsh-settings`를 추가했어요.
- Xcode 26.0의 Expo JSI SwiftPM 빌드 오류를 해결하는 `patches/expo-modules-jsi@58.0.22.patch`와 iOS 시뮬레이터 에디터 복구·선택 핸들 검증 기록을 반영했어요.
- UI SDK iOS 하드웨어 키 데모·네이티브 조작 회귀 검사와 Android 네이티브 UI 부하 시험(`scripts/perf/`·`experiments/long-list/`)을 보강했어요.

## [0.6.0] - 2026-12-01

### 제거

- **nsh 지원 제거** — `@unikit-bridge/ui/nsh`·`@unikit-bridge/ui/behaviors/ui-sdk-nsh` 진입점과 도그푸딩 앱 `apps/nsh`가 사라지고 React·React Native 전용으로 복원됐어요(8e25214).
  - **⚠ 마이그레이션**: nsh 소비자는 `0.5.x`에 머물러요. React·React Native 소비자는 영향이 없어요.

### 변경

- **슬라이더 단일 썸이 최솟값부터 채움** — 썸이 하나일 때 범위 채움 폭이 0이었던 것(웹·네이티브 공통)을 Radix `Slider.Range`처럼 최솟값~썸으로 고쳤어요. 네이티브에서 썸·채움은 UI 스레드 모션 값으로 그려지고 값 커밋·`onValueChange` 계약은 그대로예요. Android에서는 손잡이를 직접 잡거나 빈 트랙에서 드래그할 수 있어요.
- **서랍·토스트 스냅백이 `transition-transform` 클래스 대신 모션 값 애니메이션** — 드래그 추적도 UI 스레드. `!dragging && "transition-transform"` 클래스가 두 컴포넌트에서 빠졌어요(사용자 지정 클래스에는 영향 없음).
- **캐러셀 항목 폭** — 네이티브 가로 ScrollView에서 `basis-full`이 콘텐츠 컨테이너 기준이라 항목이 글자 폭으로 붕괴하던 것을 뷰포트 실측 폭(`onLayout`)으로 고쳤어요. 웹은 그대로예요.
- **네이티브 에디터 `keyboardDisplayRequiresUserAction={false}`** — iOS에서 프로그램 포커스로 키보드가 열리게 하는 스위즐(tiptap mobile 가이드·10tap과 같은 설정, 사적 API — 심사 위험은 README). 안드로이드는 무시해요. 툴바 탭으로 키보드 열기(안드로이드)는 여전히 미지원이에요(측정: docs/sdd/113 §3.5).
- **차트 팔레트를 디자인 토큰 시스템으로 편입** — `--chart-1`..`--chart-5` 5색 범주 팔레트(스틸 블루 앵커·청록·황·보라·장미, 비텍스트 WCAG ≥3:1)가 토큰 단일 출처에 들어가고(누적 25키), 프리셋 3종(blue·emerald·amber)에 chart 키가 추가됐어요. RN SVG용 `chartPalette()` 헬퍼가 토큰 채널을 hex로 조립해요(49fe07c).
  - **⚠ 마이그레이션**: 레지스트리 복사 소비자는 `globals.css` 토큰 블록을 최신화해야 차트 색이 나와요 — 원본 저장소에서 `bun run generate:design` 재생성물을 받거나 `--chart-1`..`--chart-5` 키를 수동으로 더하세요. npm 설치 소비자는 토큰이 패키지에 담기므로 영향이 없어요.

### 추가

- **오버레이와 날짜 버튼 파츠** — Dialog·AlertDialog·Drawer에서 `Portal > Overlay + Content`로 조합할 수 있어요. AlertDialog는 배경을 눌러도 닫히지 않아요. `CalendarDayButton`은 Calendar가 사용하는 날짜 버튼을 공개하며 선택·범위·비활성 상태를 표현해요.
- **차트 공개 진입점** — `@unikit-bridge/ui/chart`에서 `ChartContainer`, 시리즈·축·범례를 가져올 수 있어요. 기존 저수준 export는 유지하며 `/chart/primitives`에서도 제공해요.
- **Button·Dialog·Slider·Sidebar** — Button과 Dialog 트리거·닫기 버튼이 단일 자식 `asChild`를 지원해요. 웹 Button은 `type="submit"`·`"reset"`을 받고, Slider는 값 변경과 별도로 `onValueCommit`을 호출해요. Sidebar의 `useSidebar`를 루트에서 내보내요.
- **토스트 안전 영역** — 앱에서 `Toaster.insets`로 시스템 상태 표시줄과 홈 인디케이터의 여백을 전달할 수 있어요.
- **브리지 Slot** — `asChild` 조합 지원을 순수 훈(`useComposedRefs` 기반 `src/bridge/slot.ts`)으로 자체 구현하고, 오버레이 계열·기초 컴포넌트에 이식했어요. 외부 slot 의존은 없어요. 높이 접힘 전이(accordion·collapsible·tabs·calendar)는 측정 높이 전이·언마운트 유예·RTL 대응으로 정비됐고, `CardAction` 스킨 변형이 추가됐어요(dae8574, 80f8c5c).
- **차트 신규 시리즈** — 원형(파이·도넛)·레이더 시리즈와 스택 바·다중 y축·브러시 줌(04831bf).
- **네이티브 모션 선택 드라이버** — `@unikit-bridge/ui/motion` 진입점의 `installReanimatedMotion`로 Reanimated 4 드라이버를 끼울 수 있어요. 기본은 RN `Animated` 코어 구동이고 설치형 의존은 없어요(8bf6c6e).
- **네이티브 에디터 장애 복구 감시** — 렌더러 종료(`onRenderProcessGone`·`onContentProcessDidTerminate`)·로드 오류·`ready` 미도착(10초)을 한 사고로 묶어 WebView 인스턴스를 새로 마운트해요. 첫 실패는 즉시, 이어지는 실패는 1·2·4·8초 백오프로 4회 더 시도하고 포기한 뒤 앱이 전면으로 돌아오면 다시 시도해요(백그라운드 동안은 타임아웃을 걸지 않아요). 문서는 마지막 `change` 마크다운으로 복원되고 실행 취소 이력은 비워져요. 기존 `reload()` 재사용 방식을 대체해요 — 안드로이드 공식 문서는 렌더러가 죽은 WebView의 재사용을 금지하고, 10tap은 iOS에서 reload가 HTML 문서를 되살리지 않는다고 기록해요(안드로이드 WebView 124 실측에서는 `reload()`도 되살리지만 문서가 보장하는 경로가 아니에요).
- **네이티브 에디터 키보드 가림 보정** — 키보드가 WebView를 덮는 레이아웃(엣지투엣지 — 안드로이드 15+·Expo 기본)에서 입력 줄이 키보드 밑에 가려지던 것을 고쳤어요. 라이브러리가 키보드 상단과 에디터 바닥의 겹침을 실측해 그 높이만큼 바닥 여백을 넣고(소비자가 `KeyboardAvoidingView` 등으로 이미 피하면 0이 되어 겹치지 않아요), 입력이나 뷰포트 축소로 캐럿이 화면 아래에 가까워지면 번들이 약 24px의 여유를 확보해요.
- **브리지 모션 값 — UI 스레드 제스처 추적** — `@unikit-bridge/ui/primitives`에 `createMotionValue`·`motionAdd`·`motionSubtract`·`motionMultiply`·`motionDivide`·`motionMap`(범위 밖 클램프)과 `useDrag({ track: { axis, map? } })`의 `offset`(읽기 전용)이 더해졌어요. `View`의 `style`에서 `translateX`·`translateY`·`scale`·`scaleX`·`scaleY`·`opacity`에 모션 값을 쓸 수 있어요. 네이티브는 RN `Animated` 노드로 UI 스레드에서, 웹은 React 재렌더 없이 구독으로 갱신돼요. `offset`은 터치 시작 좌표를 네이티브에서 기록한 이동 델타(지도 적용)라 JS 스레드가 바빠도 화면은 손가락을 따라가고, `onEnd` 뒤 0으로 돌아와요. 추적하려는 뷰가 터치 대상이어야 해요. 장식 자식은 `pointerEvents="none"`으로 두고, 터치 대상이 되는 자식에는 `dragTargetHandlers`만 붙여 부모와 responder를 공유해요. 에뮬레이터에서 확인한 범위와 남은 한계는 사이클 110 실행 증거에 기록했어요.
- **에디터 자동 높이** — `MarkdownEditor`에 `autoHeight`(기본 `false`)·`minHeight`(기본 160) prop. 콘텐츠 높이를 번들이 보고하면 WebView 높이가 그것을 따라가요(웹은 콘텐츠에 맞는 블록). 실행 중 전환은 `autoHeight` 메시지로 처리돼요.
- **ScrollArea 계약** — `ScrollView`에 `onContentSizeChange`·`showsVerticalScrollIndicator`·`showsHorizontalScrollIndicator`가 더해졌고, 네이티브에서도 `<ScrollBar />`을 직접 넘기면 커스텀 막대가 나와요(OS 인디케이터는 꺼짐). 네이티브 기본 경로는 OS 인디케이터 그대로예요 — `Animated.ScrollView`로 네이티브 바인딩한 첫 구현은 같은 스와이프에서 프레임이 370 → 283으로 떨어져 채택하지 않았어요(측정: docs/sdd/113).

### 수정

- **Select·Sidebar·Dialog** — Select의 다크 트리거 표면, 한 페이지씩 이동하는 스크롤 버튼, 웹 폼 초기화를 연결했어요. `item-aligned`는 앵커를 유지하고 선택 행을 목록 가운데로 가져와요. Sidebar 액션은 웹 hover·키보드 초점에서 보이고 터치에서는 유지돼요. Dialog 설명을 다이얼로그 접근성 노드에 연결했어요.
- **좁은 네이티브 화면 레이아웃** — Calendar 날짜 칸과 선택 배경이 옆 열을 덮지 않도록 달력 폭과 날짜 버튼의 최대 너비를 지정했어요. 에디터 툴바의 블록 서식 버튼이 넘치기 전에 줄을 바꾸고, 탭 콘텐츠와 인라인 명령 목록이 스크롤 화면 안에서 필요 이상으로 높아지지 않아요.
- resizable의 리사이즈 가드, select 네이티브 미러 잔여, slider 역할 결함 수리(80f8c5c).
- **네이티브 에디터 런타임 테마 전환이 WebView를 재로드하던 결함** — 첫 페인트용 다크 클래스 주입(0.4.0)이 `colorScheme` 메모에 묶여 있어 편집 중 다크·라이트를 바꾸면 WebView가 통째로 다시 로드되고 실행 취소 이력·캐럿·키보드가 사라졌어요(플레이스홀더도 한 번 깜빡). 이제 번들 HTML의 테마는 마운트·재로드 시점에만 정해지고, 그 다음 전환은 `theme` 메시지(라이브 문서의 클래스 토글)로 처리해요.

### 내부

- CI 관문 확장 — 생성물 드리프트 검사(`generate:design` → `git diff --exit-code`), 에디터 WebView 번들 빌드 관문, Maestro E2E 스모크(안드로이드), iOS export 컴파일, 단위 테스트·ui-sdk 계약 프로브(f7d2bdc, a845995, 4310b2b 외).
- 소스 주석 전면 소거 — 의미는 이름·타입으로 인코딩하고 설계 근거는 docs/sdd로 이동(5a6e9c5), `audit:design` 검사 (j)로 상시 강제(d9eca02).
- 네이티브 에디터 복구 정책을 `src/editor/recovery.ts`로 분리하고, 이전 WebView의 이벤트 무시와 준비 타임아웃·백오프를 단위 테스트로 검증해요. 에뮬레이터 실측(테마 전환·렌더러 종료·키보드·`ready` 미도착 백오프)은 docs/sdd/102-implementation-evidence.md에 남겼어요.

## [0.5.0] - 2026-11-24

### 추가

- **ui-sdk 계열 진입점 5종** — `@unikit-bridge/ui/behaviors/ui-sdk`(순수 헬퍼)·`ui-sdk-dom`(position() 어댑터)·`ui-sdk-renderer`(파트 렌더러 코어)·`ui-sdk-agent`(에이전트 브리지 가상 DOM)·`ui-sdk-catalog`(카탈로그 단일 출처). `@ui-sdk/core`는 선택 peer(00025e8, 6fc9095, 28697a0 외).
- **overlay-position 진입점** — 오버레이 위치 계산 엔진의 플랫폼 분기 노출(`react-native`/`default`).
- **브리지 키보드 계약** — View/Pressable에 `focusable`·`onKeyDown`(f8b3e81).
- nsh 네이티브 킵 1차(`./nsh`·`./behaviors/ui-sdk-nsh`) — 다음 버전에서 제거돼요(1acd72b).

### 수정

- menubar 트리거·input-group의 네이티브 포커스 피드백(52ea674).

### 내부

- `probe:ui-sdk` 계약 프로브 관문 신설, 53종 ui-sdk 카탈로그 이중 유지 검증 자동화.

## [0.4.1] - 2026-11-17

### 추가

- **행동 훈 진입점 `@unikit-bridge/ui/behaviors`** — 오버레이·메뉴 탐색·브리지 훈 재노출(npm 전용). 컴포넌트 62종·editor 진입점은 0.4.0과 동일해요.

## [0.4.0] - 2026-11-16

### 추가

- **EditorToolbar**(62번째 컴포넌트) — 에디터 툴바 스킨+훅(서식 9종·실행 취소/다시 실행, tiptap 런타임 의존 0).
- **`@unikit-bridge/ui/editor` 진입점** — 마크다운 에디터 엔진 `MarkdownEditor`(웹=tiptap v3 직접 마운트, 네이티브=WebView+동봉 단일 HTML 번들). peer: `@tiptap/*` 5종·`react-native-webview`(전부 선택).
- **editor-prose 스타일**(registry:style).

### 수정

- 네이티브 다크 모드 첫 페인트 화이트 플래시 제거(마운트 시점 dark 클래스 주입).
- 네이티브 본문 입력 크래시(react-native-webview 14 Fabric `dataDetectorTypes` 배열 전달).
- 웹 placeholder 교체 시 문서 리셋(함수형 Placeholder + 빈 트랜잭션).
- 툴바 ￼(U+FFFC) 접근성 노이즈(toggle 문자 children만 Text 래핑).

## [0.3.0] - 2026-11-13

### 추가

- **컴포넌트 61종 전량 제공** — 배럴 60종 + `@unikit-bridge/ui/chart` 단독 진입점, `registry/ui` 61종 바이트 동기화와 디렉터리 교차 검증.
- **테마 프리셋·Provider 개선** — `./presets` 재노출, `storageKey`/`onColorSchemeChange` 지원, 콜백·컨텍스트 메모이제이션.
- **오버레이 플립 & 웹 모션** — 뷰포트 경계 충돌 시 자동 방향 전환(`computeOverlayPositionWithPlacement`, `OverlayPlacementContext`, `TooltipArrow`), `.unikit-popover-in`·`.unikit-toast-in` 진입 모션과 레지스트리 `animations` 의존성 연결.
- **인터랙션** — `ToggleGroupItem`의 `onPressedChange` 전달 누락 수정, `Tabs` 좌우/Home/End·`Select` 방향키 지원, `CommandItem` ref 안정화.

### 성능

- 브리지 `cn()` 조건부 스킵, 스타일 상수 호이스팅, `measure()` 상태 동일성 가드.

## [0.2.0] - 2026-11-10

### 추가

- **shadcn 컴포넌트 1차 23종 이식(누적 28종)** — accordion, alert, aspect-ratio, avatar, breadcrumb, button-group, checkbox, collapsible, empty, field, item, kbd, pagination, progress, radio-group, separator, skeleton, switch, table, tabs, textarea, toggle, toggle-group. radix 의존 제거 — 한 벌 소스로 웹·네이티브 동일 렌더(브리지 프리미티브 기반).
- **브리지 계약 확장** — 전 프리미티브 `style` 동적 값, TextInput `multiline`(웹 textarea 분기), Image `onError`, Pressable `aria-pressed`, 네이티브 aria-* 직접 전달, 웹 View/Text role·aria-label 치환.

### 수정

- 다크 모드 경고색(`--destructive`) 대비 1.99:1 → 6.08:1(red-400 계) — 기본·프리셋 3종 전부.
- 꺼짐 상태 비텍스트 대비 3:1 이상(스위치 트랙·라디오/체크박스 링·진행 트랙·스켈레톤·활성 페이지 테두리).

## [0.1.0] - 2026-11-09

### 추가

- 첫 게시 — Button·Card·Input·Label·Badge 5종, React Native와 웹에서 같은 소스로 동일 렌더링.
- 디자인 토큰 시스템 — 라이트/다크 20키, zinc 기본 + blue/emerald/amber 프리셋 3종(WCAG 대비 ≥4.5 규칙 기반 선정).
- shadcn 배포용 `registry.json`(아이템 10종)·`registry/` 소스, 생성(`generate:design`)·감사(`audit:design`)·소비자 검증(`check:consumer`) 스크립트.

[미게시]: https://github.com/loopy-lim/unikit-ui/compare/v0.9.0...HEAD
[0.9.0]: https://github.com/loopy-lim/unikit-ui/compare/v0.8.0...v0.9.0
[0.5.0]: https://github.com/loopy-lim/unikit-ui/compare/v0.4.1...1acd72b
[0.4.1]: https://github.com/loopy-lim/unikit-ui/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/loopy-lim/unikit-ui/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/loopy-lim/unikit-ui/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/loopy-lim/unikit-ui/compare/27045dd...v0.2.0
[0.1.0]: https://github.com/loopy-lim/unikit-ui/commit/27045dd
