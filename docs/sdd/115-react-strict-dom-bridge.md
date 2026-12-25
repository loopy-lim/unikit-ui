# React Strict DOM 브리지 전환

## 전환 범위

- 웹의 `View`·`Text`·`Pressable`·`TextInput`·`Image`를 React Strict DOM 0.0.55에 연결해요. 네이티브 `View`·`Text`는 아래 후속 최적화에서 RN 호스트로 직접 렌더하도록 바꿨어요. 플랫폼 선택은 패키지의 `react-native`/`default` exports가 맡아요.
- 웹은 `packages/unikit/scripts/build-styles.ts`에서 RSD 웹 런타임과 어댑터의 StyleX 스타일을 미리 컴파일해요. RSD 기본 스타일은 어댑터에서 상쇄하고 앱의 Tailwind가 `className`을 그대로 해석해요. 소비자에게 별도 StyleX 설정이나 클래스 목록을 요구하지 않아요. CI는 `bun run build:styles --check`로 배포 파일의 드리프트를 검사해요.
- 네이티브 `Pressable`·`TextInput`·`Image`는 `feat/react-strict-dom`의 렌더 프롭 어댑터를 재사용해요. RSD가 `id`·`aria-*`·포커스 속성을 변환하고, RN 호스트가 `className`과 스타일·ref·RN 전용 이벤트를 받아요. 명시한 접근성 역할은 RN의 기존 매핑을 유지해요. `search`와 `adjustable`의 iOS 접근성 trait을 `searchbox`·`slider`로 바꾸면 잃기 때문이에요. `asChild`, 모션, 포털과 스크롤은 기존 구현을 써요.
- React 19가 필요해요. 네이티브 앱은 `react-strict-dom@0.0.55`를 설치해요. 이번 전환에서 속도 향상은 확인하지 않았어요. 아래 릴리스 비교에서 네이티브 대량 마운트 비용이 늘었어요.

## 회귀 방지

- 기존 Tailwind 결과를 원자 CSS로 다시 만드는 시제품은 비교 기준과 다른 레이아웃을 만들었어요. 클래스 변환을 제거하고, Playwright의 컨테이너 안에서 테스트 전용 정적 서버를 띄워 포트에 남은 다른 빌드를 읽지 않게 했어요.
- 비활성 `Pressable asChild`의 클릭 캡처와 입력·textarea의 RTL 상속을 RSD 웹 빌드에 반영했어요. 두 동작은 `apps/web/tests/bridge-contract.spec.ts`에서 실제 DOM을 검증해요.
- Expo가 TS 경로 별칭으로 웹에서도 네이티브 파일을 읽던 문제를 `customConditions`로 바꿨어요. 웹 정적 렌더링에 필요한 `Dimensions`와 UI SDK 스토어 스냅샷을 제공하고, Expo 웹 export를 CI에 추가했어요.
- Android Select 흐름은 기준 커밋에서도 차트 뒤에 실행할 때 Maestro가 다른 항목을 탭했어요. 별도 흐름에서 새 앱 상태로 실행하고, 영어가 선택됐는지와 목록이 닫혔는지 모두 검사해요.

## 검증 범위

- Playwright에서 기존 스냅샷 변경 없이 Next.js 시각·동작 테스트를 통과했어요. Expo 웹에서 카탈로그 검색과 Button 예제로의 이동을, 데스크톱 프런트엔드에서 편집기 로드와 입력을 확인했어요.
- Android `unikit` 에뮬레이터에서 Expo의 Maestro 흐름과 모바일 문서 입력·저장·다시 열기를 확인했어요. iOS는 Expo와 모바일의 번들 export까지만 검증했으며 기기에서 실행하지 않았어요. 데스크톱의 Tauri 파일 대화상자와 Expo Go도 검증 범위에 포함하지 않았어요.

## 릴리스 앱에서 OTA로 브리지 교체

기존 앱과 다른 Android 패키지 ID(`kr.ll3.rsdotaprobe`)로 Expo 쇼케이스 복사본을 빌드했어요. 기존 브리지를 내장하고 `expo-updates@58.0.23`, 고정 `runtimeVersion=rsd-probe-1`, 수동 확인 정책을 넣은 x86_64 릴리스 APK예요. 시험 서버는 호스트의 루프백에만 열고 `adb reverse`로 연결했어요. 운영 앱 설정은 바꾸지 않았어요.

1. 설치 직후 `Updates.isEmbeddedLaunch`가 참이고 화면에 `BASE embedded`가 표시됐어요.
2. 현재 RSD 소스를 `expo export --platform android`로 번들링했어요. 서버에서 Android·런타임 버전을 확인하고 매니페스트와 실제 Hermes 번들을 제공했어요. 앱에서 `checkForUpdateAsync` → `fetchUpdateAsync` → `reloadAsync` 후 `RSDV 0ebfd5a4-3bdd-41be-8d30-03e467f510eb`가 표시됐어요.
3. `adb reverse`를 제거하고 앱을 강제 종료한 뒤 다시 실행해도 같은 ID가 표시됐어요. APK의 최초 설치 시각과 마지막 업데이트 시각은 같았어요. 이후 같은 APK에서 아래의 홈·스크롤·대량 마운트 경로도 실행했어요.

이는 **호환되는 Android 바이너리에 JS 변경을 전달할 수 있다**는 증거예요. 현재 배포 앱에 업데이트 수신기가 생긴다는 뜻은 아니에요. iOS 수신, EAS 운영 채널, 서명, 장애 시 롤백은 시험하지 않았어요. HTTP 허용은 루프백 전용 시험 APK에서만 사용했어요.

## 브리지 전후 속도 (네이티브 직접 경로 적용 전)

기준은 `58e9b59`의 프리미티브, 비교 대상은 현재 RSD 프리미티브예요. 나머지 앱 코드·React·RN·uniwind와 계측을 맞췄어요. Android에서는 양쪽 모두 **같은 APK에 내려받은 OTA 번들**로 실행했어요. 매회 업데이트 ID를 확인하고 측정 전에 프로세스를 강제 종료했어요. 첫 한 쌍을 제외하고 A/B 순으로 번갈아 실행했으며, 다운로드·업데이트 적용 시간은 시작 시간에 넣지 않았어요. 아래는 중앙값(최소–최대)이에요.

| 경로 | 기존 | RSD |
| --- | ---: | ---: |
| Android 프로세스 시작 → 홈 첫 카테고리 카드 `onLayout` | 295 ms (283–329) | 306.5 ms (254–322) |
| Android 40행 목록 스와이프, 실행별 프레임 시간 p95 | 10 ms (10–10) | 10 ms (10–11) |
| Android 비가상화 3,000노드, 첫 렌더 → `useEffect` | 176 ms (172–187) | 314 ms (312–369) |
| Expo 웹 카탈로그 첫 콘텐츠 페인트, 모바일 조건 모사 | 236 ms (224–240) | 236 ms (224–244) |
| 같은 웹 탐색 시작 → Button 검색으로 다른 항목이 사라진 시점 확인 | 1,998 ms (1,967–2,010) | 2,001 ms (1,994–2,013) |

- **Android:** API 35 에뮬레이터, SwiftShader, 120 Hz, 각 6회. 스와이프 전후 화면 내 첫 행이 바뀌어야 성공으로 셌어요. `dumpsys gfxinfo`의 지연 프레임은 기존 647개 중 3개, RSD 645개 중 6개였어요. 이 표본으로 실기기의 120 fps를 보장할 수는 없어요. 홈 `onLayout`도 픽셀이 표시되는 순간과는 달라요.
- **대량 마운트:** 500행 × (`Pressable` 1 + `View` 2 + `Text` 3)을 한 번에 만들었어요. 중앙값이 138 ms 늘었어요. 별도 계측 실행에서 RSD `useStyleProps` 진입 3,000회, 측정 구간 내 `AccessibilityInfo.isReduceMotionEnabled()` 호출 3,001회를 셌어요. 이 숫자가 특정 훅 하나의 시간 기여율을 뜻하지는 않아요.
- **웹:** Expo 정적 export, Chromium 155, 390px 뷰포트, CPU 4배 저속화·다운로드 10 Mbps·지연 40 ms·gzip·매회 새 브라우저 컨텍스트, 각 5회. 카탈로그 검색 결과와 Button 데모 이동까지 검증했어요. 카탈로그가 읽은 JS는 압축 후 1,192,934 → 1,196,475 B였어요. 별도의 제한 없는 로컬 Chromium에서도 각 8회 검색·이동했고 첫 콘텐츠 페인트 중앙값은 양쪽 44 ms였어요. Safari·실제 모바일망·Next.js 경로의 성능 수치로 일반화하지 않아요.

[시행별 측정값](evidence/115-rsd-ota-perf.csv).

## 후속: 네이티브 `View`·`Text`의 중복 스타일 계산 제거

웹은 그대로 두고, 네이티브 `View`·`Text`에서는 RSD 렌더 프롭을 거치지 않고 RN 호스트에 스타일·ref·접근성 속성을 전달해요. 정적 `View`와 `MotionView`가 공통 속성을 사용하고, `Text`의 숨김 상태는 구버전 RN에서도 iOS의 `accessibilityElementsHidden`과 Android의 `importantForAccessibility`로 전달해요. `Pressable`·입력·이미지의 RSD 경로는 유지해요. uniwind는 이미 테마·상태·RTL·변수별로 클래스 해석 결과를 캐시하므로 브리지에 두 번째 캐시는 두지 않았어요. 네이티브 레이아웃 엔진이나 ABI 변경은 없어요.

**이번 비교의 기준은 RN 원본이 아니라 위 실험의 최적화 전 RSD판**이에요. 같은 Android 릴리스 APK에서 두 OTA 번들을 교대로 실행하고, 워밍업 한 쌍을 제외했어요. 최종 코드 각 6회의 중앙값(최소–최대)은 다음과 같아요.

| 경로 | RSD 래퍼 | `View`·`Text` 직접 렌더 |
| --- | ---: | ---: |
| 비가상화 3,000노드, 첫 렌더 → 이펙트 | 322.5 ms (317–491) | 207 ms (196–220) |
| 같은 화면, 프로세스 시작 → 이펙트 | 570.5 ms (528–817) | 467.5 ms (395–544) |
| 프로세스 시작 → 실제 홈 첫 카드 레이아웃 | 331.5 ms (315–424) | 314.5 ms (296–465) |
| 40행 목록 스크롤, 실행별 프레임 시간 p95 | 10 ms (10–38) | 10 ms (10–15) |

별도 계측에서 합성 트리의 RSD `useStyleProps` 호출은 3,000회에서 `Pressable` 500개에 해당하는 500회로 줄었어요. 최종 측정 중 일부는 호스트의 타입 검사·번들 빌드와 겹쳤고, 변동이 큰 시행도 제외하지 않았어요. 대량 마운트에서는 양쪽 범위가 겹치지 않았지만, 홈·스크롤의 개선을 입증한 결과는 아니에요. [최종 시행별 측정값](evidence/115-rsd-native-direct.csv).

아코디언 항목 변경, 설정 대화상자 열기·닫기, Button 데모를 두 번들에서 실행했어요. 해당 세 화면의 UIAutomator 노드 순서와 선택한 속성(경계·텍스트·역할을 나타내는 클래스·포커스·클릭 가능 여부 등)이 같았어요. 별도 Android 확인 화면에서는 `aria-hidden`을 참 → 거짓 → 참으로 바꾸며 `Text`와 `View` 자손이 `uiautomator dump --compressed` 접근성 트리에서 숨음 → 나타남 → 숨음으로 전환되는지 확인했어요. iOS는 번들 export만 했고 VoiceOver는 시험하지 않았어요.
