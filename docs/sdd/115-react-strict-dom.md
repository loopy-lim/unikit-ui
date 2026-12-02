# React Strict DOM 브리지 이식 — 조사·설계·증거 (사이클 115)

요청: “지금 보니깐 react strict dom에 대해서 알아서, 이거로 마이스레이션 하자. 안되는 부분이 있으면 알려줘. 수정사항 같은거 해서 PR에 올려버리게. Tailwind안된다? 그러면 그거 어뎁터도 만들어줘.”

## 1. 결론

- `react-strict-dom@0.0.55`는 `className`을 받지 않아요. 웹은 허용 목록 밖 prop을 지우고, 네이티브는 dev에서 `invalid prop "className"`을 남기고 소비하지 않아요. Tailwind은 어댑터 없이는 RSD를 통과할 수 없어요.
- 웹은 이식하지 않았어요. RSD의 웹 구현은 React DOM 래퍼 + prop 허용 목록이고, 이 저장소의 웹 브리지가 이미 같은 DOM을 렌더해요. RSD 웹을 쓰면 얻는 것이 없고 `className`만 잃어요.
- 네이티브 프리미티브 5종(`View`·`Text`·`Pressable`·`TextInput`·`Image`)만 RSD `html.*`를 거치도록 바꿨고, `className`은 어댑터가 uniwind 호스트로 넘겨요. 화면은 바뀌지 않았어요(에뮬레이터 130쌍 중 129장 픽셀 동일, 나머지 1장은 스크롤 위치 변동). Maestro 4/4 통과.
- 비용은 마운트예요. 브리지 노드 3,000개 트리에서 릴리스 기준 212 → 350ms(+65%) 늘었고 쇼케이스 번들은 56.9KB 커졌어요. 이유는 RSD 요소 하나가 훅 20개 안팎·이펙트 3~4개·`AccessibilityInfo.isReduceMotionEnabled()` 호출을 요소마다 실행하기 때문이에요. 감소 모션이 켜진 기기에서는 마운트 뒤 모든 RSD 요소가 한 번 더 재렌더돼요.
- 포털·스크롤·리스트·키보드 회피·Select·Slot·모션·루프·아이콘·드래그·측정·공유·색 테마는 RSD 범위 밖이라 그대로예요(§5).

## 2. RSD 0.0.55 실제 사양 (npm 배포본 소스 근거)

| 사실 | 근거 |
| --- | --- |
| peer: React `^19`·react-dom `^19`·RN `>=0.79.5`. 저장소(19.3·0.88.1)와 호환 | `package.json` `peerDependencies` |
| `react-strict-dom` 진입점은 `react-native` 조건에서 `dist/native/index.js`, 그 밖에서 `dist/web/index.js` | `package.json` `exports` |
| Babel 프리셋은 `platform: 'web'`일 때만 변환. 네이티브는 플러그인 없이 동작 | `babel/preset.js` — `plugins: opts.platform === 'web' ? pluginsWeb : null` |
| 웹은 허용 목록(`strictAttributeSet`)·`data-*` 밖 prop을 `invalid prop` 오류와 함께 삭제. `className`은 목록에 없음 | `dist/web/index.js` `isPropAllowed`·`validateStrictProps` |
| 네이티브도 같은 목록을 dev에서 검사(오류 로그). `useNativeProps`는 `id`·`data-testid`·`role`·`aria-*` 일부·`style`·`tabIndex`·포인터 이벤트만 소비 — `hitSlop`·`onLayout`·`onLongPress`·`focusable`은 하위 RN 컴포넌트에 전달되지 않음 | `dist/native/index.js` `validateStrictProps`·`useNativeProps` |
| 탈출구: `children`를 `(nativeProps) => ReactNode` 함수로 넘기면 RSD가 만든 네이티브 prop을 받아 자체 호스트 컴포넌트를 렌더할 수 있음 | `createStrictDOMComponent` — `typeof props.children === 'function' ? props.children(nativeProps) : …` |
| 요소마다 기본 스타일 `boxSizing: 'content-box'`·`position: 'static'`을 심고, `display: 'flex'`면 CSS 기본값(`flexDirection: 'row'`·`flexShrink: 1`·`alignItems: 'stretch'`…)을 주입 | `dist/native/index.js` `styles.defaults`·`createStrictDOMComponent` |
| 스타일 키 허용 목록(`allowedStyleKeySet`)은 `css.create` 경로에만 적용. `style` prop으로 받은 일반 객체는 키 검증 없이 통과 | `processStyle`·`resolveStyle` |
| 요소당 비용: `useWindowDimensions`·`useColorScheme`·`usePrefersReducedMotion`(요소별 state + `AccessibilityInfo.isReduceMotionEnabled()` + 리스너)·`useStyleTransition` | `useStyleProps`·`usePrefersReducedMotion`·`useStyleTransition` |

## 3. 저장소 사용 현황 — 갈림길 판단 근거

- **`className` 계약**: 컴포넌트 62종 전부가 Tailwind `className`(shadcn 레지스트리 계약, 이식 규칙 3)으로 스타일돼요.
- **상태 변형**(`src/components` 파일 수): `active:` 16·`focus-visible:` 28·`disabled:` 10.
- **uniwind 공개 API**는 state 없이 해석해요 — `useResolveClassNames(className)`과 `withUniwind`는 `UniwindStore.getStyles(className, props, undefined, ctx)`를 호출하고, 눌림·포커스·비활성 상태를 넘기는 건 uniwind가 감싼 RN 컴포넌트뿐이에요(`src/components/native/Pressable.tsx`). Metro 리졸버(`uniwind/metro` `nativeResolver`)가 `react-native` import를 `uniwind/components`로 돌려줘요.
- **RN 전용 prop**(`src/components` 파일 수): `onLayout` 10·`hitSlop` 9·`focusable` 10·`onHoverIn` 10·`nativeID` 20·`accessibilityRole` 45. RSD의 허용 목록으로는 전달할 수 없어요.
- **저장소의 클래스는 이미 RN 친화적**이에요 — `inline-flex` 대신 `flex flex-row shrink-0`을 명시하고 텍스트 스타일을 내부 `Text`에 이중 지정해요(이식 규칙 6). RSD의 텍스트 상속·CSS flex 기본값이 가져올 이득이 작아요.

## 4. 설계 — 어디까지 RSD에 맡기나

| 영역 | 판정 | 이유 |
| --- | --- | --- |
| 웹 브리지(`web-primitives.tsx`) | 이식하지 않음 | RSD 웹은 React DOM 래퍼 + 허용 목록. 기존 웹 브리지가 이미 DOM이에요. |
| 네이티브 `View`·`Text`·`Pressable`·`TextInput`·`Image` | `html.div`·`html.span`·`html.button`·`html.input`·`html.img` + Tailwind 어댑터 | DOM prop → 네이티브 접근성 prop을 RSD가 맡해요. |
| `View`의 모션 분기(`MotionView` — RN `Animated`·Reanimated 드라이버) | 기존 유지 | RSD는 `transition*` 스타일만 알고 모션 값·드라이버 계약이 없어요. |
| `Pressable`의 `asChild`(`Slot`) | 기존 유지 | RSD에 대응물이 없어요. |
| 포털·`ScrollView`·`SectionList`·`KeyboardAvoidingView`·`Select`·루프·아이콘·리스트·`useDrag`·`measureInWindow`·`Share`·색 테마 | 기존 유지 | RSD 범위 밖(§5). |

### 4.1 Tailwind 어댑터 (`src/bridge/native-strict-dom.tsx`)

1. RSD에는 `id`·`data-testid`·`role`·`aria-*`·`tabIndex`·`disabled`·`alt`만 넘겨요. 허용 목록 위반이 dev 로그를 채우지 않게.
2. `children`을 렌더프롭으로 넘겨 RSD가 만든 `nativeProps`를 받고, `style`·`ref`·`children`을 걷어낸 뒤(`strictHostProps`) uniwind가 감싼 RN 호스트에 겹쳐요. `className`은 호스트에 그대로 전달되어 `active:`·`focus-visible:`·`disabled:` 상태 변형이 uniwind의 상태 기반 해석으로 살아남아요.
3. 브리지 `style` prop은 RSD 스타일 파이프라인을 거치지 않고 호스트에 직접 가요. RSD의 기본 `position: 'static'`이 클래스의 `absolute`(오버레이 전체)를 덮어쓰지 않게.
4. ref는 RSD의 DOM 셸이 아니라 소비자 ref를 호스트에 직접 연결해요. `measureInWindow`(`instance.measure`)·`focus`·`blur` 계약이 그대로예요.
5. RN 전용 prop(`onLayout`·`hitSlop`·`pointerEvents`·접근성 조정·`onKeyDown`)은 RSD를 우회해 호스트에 가요.

### 4.2 의도된 동작 변화 (접근성)

| 위치 | 기존 | 변경 |
| --- | --- | --- |
| `Pressable`에 role 미지정 | role 없음 | `button` 기본(RSD `html.button`) — 웹 `<button>`의 암묵 역할과 같아요 |
| `accessibilityRole` | `accessibilityRole` prop(RN `AccessibilityRole` 이름) | `role` prop(RN `Role` = ARIA 이름). `native-strict-dom.tsx`의 `STRICT_DOM_ROLES`는 Android에서 옛 결과와 같은 역할만 담아요 — `image→img`·`search→searchbox`·`slider→slider`·`heading→heading`(Android `ReactAccessibilityDelegate.fromRole`이 IMAGE·SEARCH·ADJUSTABLE·HEADER로 바꿔요). 그 밖의 역할(`text`·`gridcell`·`listbox`·`option`·`dialog`·`alertdialog`…)은 옛 `accessibilityRole` 경로를 유지하고, 역할 없는 `Pressable`만 RSD 기본값 `button`을 받아요 |
| 비활성 `Pressable` | 접근성 노드가 `clickable`(비활성이어도 "눌러서 활성화" 안내) | `clickable`이 false가 돼 비활성 상태만 알려요(웹의 `disabled` 버튼과 같은 방향). `focusable`은 기준선과 같이 true로 남아요(uiautomator 덤프 기준) |
| `aria-labelledby` | 문자열 | 배열(RSD가 콤마 분리) |
| `aria-hidden` 참 | `accessibilityElementsHidden` | + `importantForAccessibility: 'no-hide-descendants'`(하위 숨김 — `aria-hidden`의 웹 의미) |
| `View`의 `aria-expanded` | 네이티브에서 버림 | `accessibilityState.expanded` |

`Image`의 `alt`는 기존과 같이 네이티브에서 쓰지 않아요(RN `Image`에 `alt` prop이 없어요).

## 5. RSD 범위 밖 — 이식하지 않은 것

- **`Portal`·`PortalHost`**(RN `Modal` 창 + 백드롭) — RSD에 포털·모달 호스트가 없어요.
- **`ScrollView`·`SectionList`·`KeyboardAvoidingView`·`Select`** — RSD 요소 집합에 스크롤 컨테이너·키보드 회피·네이티브 선택기가 없어요.
- **모션** — `MotionView`(등장/퇴장 프리셋·`transition-*` 클래스)·`createMotionValue`·`useDrag`·`LoopRotate`·`LoopPulse`·Reanimated 드라이버. RSD의 `transition*`은 CSS 전환 서브셋이고 모션 값 계약이 없어요.
- **`Slot`(`asChild`)** — RSD에 대응물이 없어요.
- **RN 전용 prop** — `onLayout`·`hitSlop`·`onLongPress`·`onAccessibilityAdjust`·`pointerEvents` prop은 RSD 허용 목록 밖이라 어댑터가 호스트로 직접 넘겨요.
- **텍스트 상속·CSS flex 기본값** — RSD의 대표 기능이지만 Tailwind 클래스 스타일이 RSD 파이프라인을 우회하므로 적용되지 않아요. 적용하려면 상태 변형을 잃거나(스타일을 RSD가 소유) 기본 스타일 주입과 충돌해요(§2).
- **CSS-in-JS(`css.create`)** — 이 저장소는 스타일을 `className`으로 쓰므로 쓰지 않아요. 웹에서 `css.create`를 쓰려면 StyleX Babel 플러그인·postcss 추출이 추가로 필요해요.

## 6. 검증

### 6.1 정적

`bun run test` 127개 통과 · `bun run typecheck` 6워크스페이스 exit 0 · `bun run audit:design` 12/12. 커밋한 브랜치를 깨끗한 워크트리(`git worktree add --detach`)에서 `bun install --frozen-lockfile` 뒤 CI `verify` 잡과 같은 순서로 돌렸고 전부 exit 0이에요: `check-parity`·`verify-parity-consumers`·`build:editor`·`generate:design` 뒤 생성물 드리프트 0·`probe:ui-sdk`·웹 빌드·데스크톱 빌드·`expo export --platform android`(4,397모듈)·`--platform ios`(Hermes 번들 안 RSD 표식 확인).

### 6.5 화면 — 에뮬레이터 픽셀 비교

`unikit` AVD(API 35·x86_64·780×1688)에서 apps/expo 디버그 APK + Metro로 홈·`/parity`·`/parity-overlays`·컴포넌트 62종 상세 화면(상단·스크롤 뒤) 130장을 기준선(main 58e9b59)과 변경 뒤에 각각 찍었어요(리뷰 지적 반영 뒤 최종 코드로 다시 찍었어요). 상태 표시줄과 dev 토스트 영역을 잘라내고 4% 퍼지로 비교했어요.

- 129장이 픽셀 동일(차이 0)이에요. [비교 시트](evidence/115-react-strict-dom-parity.jpg) — 왼쪽 기준선, 오른쪽 변경 뒤(button·dialog·parity·slider·tabs·command).
- `home-b`(스와이프 뒤) 1.4% — 같은 변형으로 반복 촬영해도 0.56%·1.93%가 달라요. 플링 거리의 실행 간 변동이에요.
- 앞선 실행에서 `chart-b`(스크롤 뒤)가 5.3% 달랐던 것은 스크롤 위치 차이였어요. 느린 드래그(1.5초)로 스크롤 위치를 고정하자 0.38%, 1px 어긋남을 보정하면 14픽셀이에요.

### 6.3 접근성 트리 — uiautomator 덤프 비교

기준선과 변경 뒤에 같은 화면 10개(`slider`·`tabs`·`table`·`select`·`accordion`·`progress` 상세 화면, 열린 `dialog`·`dropdown-menu`·`alert-dialog`, `command`)의 접근성 트리를 `uiautomator dump`로 받아 클래스·클릭·포커스·선택·라벨 열을 비교했어요. 열린 오버레이 3개는 노드 전부가 같아요(dialog 25·menu 42·alert 19). 나머지 화면은 각각 3~4개 노드만 달라졌고 전부 의도한 변화예요 — 역할 없는 `Pressable`(쇼케이스 내비 링크)이 `ViewGroup` → `Button`이 된 것, `command`의 비활성 항목이 `clickable` true → false가 된 것. 슬라이더는 `SeekBar`로 그대로예요(첫 구현은 `toNativeRole`의 `adjustable`을 `role`에 넘겨 역할이 떨어졌고, 독립 리뷰가 찾아서 고쳤어요).

### 6.4 흐름 — Maestro

`.maestro/` 4개 흐름(컴포넌트 상호작용·쇼케이스 스모크·명시적 포털과 백드롭·공통 설정 화면)이 4/4 통과했어요(main의 e2e-android와 같은 세트). 도그푸딩 앱 `apps/mobile`(UniKit Markdown)도 RSD 번들로 문서 목록 → 에디터 → 편집기 포커스·키보드까지 열렸고 JS 오류가 없었어요.

환경 메모: 에뮬레이터의 애니메이션 스케일을 0(스크린샷 안정화용)으로 두면 `쇼케이스 스모크`의 `하드웨어 다이얼로그 콘텐츠` 단계가 **기준선에서도** 실패해요. 스케일을 1로 되돌리면 둘 다 통과해요. RN은 animator 스케일 0을 “감소 모션 켜짐”으로 읽어요.

### 6.6 마운트 비용

임시 벤치 라우트(커밋하지 않음): `Pressable` 500 + `View` 1,000 + `Text` 1,500 = 브리지 노드 3,000개를 한 번에 마운트하고, 루트의 첫 렌더 시작부터 이펙트 완료까지 `performance.now()`로 재서 화면에 표시했어요. 각 변형 Metro/번들에 RSD 표식 유무를 확인한 뒤 측정했어요.

| 조건 | 기준선(RN core + uniwind) | RSD 래퍼 |
| --- | --- | --- |
| dev, 냉 시작 3회 | 1339·1367·1315 ms | 1766·1793·1801 ms (중앙값 1339 → 1793, +34%) |
| release, 냉 시작 | 211·213·208·222 ms (4회) | 335·339·347·349·351·353·359·371 ms (8회, 중앙값 212 → 350, **+65%**) |
| release 쇼케이스 JS 번들 | 7,324,200 B | 7,381,056 B (+56.9 KB) |

[릴리스 화면 증거](evidence/115-react-strict-dom-release-bench.jpg)는 리뷰 수정 전 4회 측정의 첫 실행 화면(211ms vs 332ms)이에요. 노드당 약 0.05ms. 감소 모션이 켜진 기기에서는 `usePrefersReducedMotion`의 state가 false → true로 바뀌며 마운트 뒤 모든 RSD 요소가 한 번 더 재렌더돼요(dev 3,000 노드에서 마운트 렌더 1180·1234ms에 재렌더 594·576ms가 더해져요. 기준선은 재렌더가 없어요). 저장소의 `useReducedMotionNative`은 모듈 스토어 + `useSyncExternalStore`라 요소별 state가 없어요.

### 6.7 재현 절차

- 빌드: `cd apps/expo/android && ./gradlew assembleDebug -PreactNativeArchitectures=x86_64`. `/tmp` 사용자 할당량이 꽉 찬 호스트에서는 JVM의 `java.io.tmpdir`을 다른 경로로 돌려야 해요(`JAVA_TOOL_OPTIONS=-Djava.io.tmpdir=…` — prefab 스테이징이 `/tmp`에 쓰다 `Disk quota exceeded`로 실패해요).
- Metro: `cd apps/expo && bun x expo start --port 8081` + `adb reverse tcp:8081 tcp:8081`. `CI=1`로 시작하면 감시 모드가 꺼져 파일 변경이 번들에 반영되지 않아요. 새 라우트 파일은 Metro 재시작 뒤에 인식돼요.
- 릴리스 APK: `assembleRelease`의 `createBundleReleaseJsAndAssets`는 입력에 모노레포 패키지 소스가 없어 `packages/unikit/src`를 바꿔도 UP-TO-DATE예요. `app/build/generated/assets/react/release`를 지우고 다시 빌드한 뒤 APK 안 `assets/index.android.bundle`을 확인했어요.

## 7. 한계

- iOS에서는 돌리지 않았어요(Android 에뮬레이터만).
- 마운트 비용은 합성 트리(3,000노드) 기준이에요. 실제 화면(수십~수백 노드)의 절대 증가는 수 ms~수십 ms이고, 긴 목록을 가상화 없이 렌더하는 화면이 가장 민감해요.
- 독립 리뷰는 같은 구독(`pi_pi_zai`·GLM-5.4)의 새 컨텍스트로 돌렸어요(T3 `delegate_task`). pi-subagents 네이티브 도구는 `/tmp` 할당량 초과로 두 번 런칭에 실패했어요. 다른 구독 리뷰는 `antigravity:gemini-*` 운영자 보류로 돌리지 않았어요(원장 참조).
