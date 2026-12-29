# shadcn과 UniKit의 호환 범위

[문서 홈](README.md) · [설치 가이드](install.md) · [컴포넌트 사용법](components.md) · [Expo Go 실물 확인](expo-go.md)

비교 기준은 저장소에 보존한 [`new-york-v4` 소스](../shadcn-ref/ui)예요. 체크섬은 [계약 파일](../fixtures/parity/contract.json)에 고정해요. 최신 shadcn 카탈로그 전체나 Base UI 등 다른 구현을 지원한다는 뜻은 아니에요. 기준본 61종의 값 export 이름을 공개 패키지와 레지스트리 양쪽에서 전수 검사해요. npm과 레지스트리 복사는 별개의 배포 경로예요.

## 무엇을 같게 만들어요?

UniKit이 가져오는 디자인 언어는 한 가지 색 팔레트가 아니에요. 버튼·입력·카드·팝업이 서로 다른 역할을 보이고, 사용자가 선택·초점·오류·비활성 상태를 구별할 수 있게 하는 규칙이에요. DOM 구조나 모션을 그대로 복사하는 것보다 이를 지키는 것을 우선해요.

| 디자인 축 | 공통으로 지킬 것 | 플랫폼에서 달라도 되는 것 | 이번 확인과 남은 점 |
|---|---|---|---|
| 색·대비 | `background`/`foreground`, `card`/`card-foreground`, `popover`/`popover-foreground`, `primary`/`primary-foreground`처럼 표면과 글자 토큰을 짝으로 써요. 오류·선택은 색에만 의존하지 않아요. | 라이트·다크 토큰을 적용하는 엔진과 시스템 상태 표시줄은 달라요. | 원본은 다크 Select 트리거에 옅은 `input` 표면을 쓰는데 UniKit은 투명이었어요. 웹·RN 모두 같은 의미 토큰을 쓰도록 고쳤고, `UnikitThemeProvider`의 `defaultPreset`·`setPreset()`으로 웹·RN 양쪽 프리셋 전환과 네 앱 대비 감사를 통합했어요. |
| 타이포그래피 | 제목, 컨트롤 이름, 보조 설명 순으로 위계를 유지해요. 레이블과 값이 좁은 화면에서 읽혀야 해요. | 웹 글꼴과 iOS·Android 시스템 글꼴은 자폭·기준선·줄바꿈이 달라요. RN에서는 컨테이너 글자색이 자식 Text에 상속된다고 가정하지 않아요. | 설정 예제의 제목, 설명, 값 위계를 비교했어요. Playwright는 320px 및 글자 확대에서 넘침을 검사해요. 폰의 접근성 최대 글자 크기까지 전수 검사한 것은 아니에요. |
| 간격·형태·표면 | 밀도는 간격·높이·반경으로 표현해요. 같은 역할은 같은 토큰을 쓰고 겹친 카드 테두리나 그림자로 위계를 대신하지 않아요. | px와 dp는 같은 물리 픽셀이 아니에요. 그림자, 리스트 관성, 상태 표시줄과 홈 인디케이터는 OS에 맞춰요. | 설정 화면은 같은 `max-w-lg`·간격·반경을 사용해요. 원본과 UniKit Slider의 끝점 여백은 다르고, 양쪽에 별도 이미지를 두어요. Sonner의 OS 인셋은 앱이 `Toaster.insets`로 전달해요. |
| 초점·터치·상태 | 현재 상태를 텍스트·기호·접근성 값으로 표현해요. 클릭·탭·키보드로 같은 결과에 도달해야 해요. 단일 아이콘만 누르는 컨트롤은 이름을 제공해요. | 키보드 focus ring을 터치에 항상 표시할 필요는 없어요. 화면 속 컨트롤이 작아도 터치 영역은 충분해야 해요. Android 48dp, iOS 44pt를 목표로 하고 부모의 클리핑·인접 영역 충돌도 확인해요. | 웹 Button 링크와 제출, Select 선택·리셋, Slider 확정, Dialog 이름·설명·초점 복귀를 실행해요. Android는 320dp 기본 크기와 390dp 글자 크기 125%에서 설정 시나리오의 탭·스와이프를 실행했어요. 웹 우클릭은 원본과 달리 Slider 값을 변경하지 않아요. VoiceOver·TalkBack의 읽기 순서와 초점 복귀는 별도 기기 검사 대상이에요. |
| 동작·모션 | 열림·닫힘과 확정·취소를 구별해요. 모션을 줄여도 상태와 다음 조작이 보여야 해요. | CSS 전이와 RN Animated 프레임은 달라도 돼요. hover→탭, 우클릭→길게 누르기 같은 대체 방식을 사용해요. | HoverCard 터치 예제를 Expo에 넣었어요. Select `item-aligned`는 원본처럼 팝업을 트리거에 겹치지 않고 선택 행을 목록 안에서 중앙으로 가져와요. 스크롤 버튼은 한 페이지씩 이동하며 hover 반복은 지원하지 않아요. |
| 반응형·방향 | 320 너비에서도 읽을 수 있고, 시트·툴팁이 안전 영역 또는 필요한 조작을 덮지 않아야 해요. 방향성이 있는 아이콘만 RTL로 뒤집어요. | 데스크톱의 고정 사이드바를 좁은 화면에서는 시트로 바꿀 수 있어요. | Expo의 RTL Calendar 예제로 이전·다음 화살표를 확인했고, 320dp에서 날짜 열이 겹치던 네이티브 폭을 고쳤어요. Android 쇼케이스에서 Resizable 손잡이를 드래그해도 패널이 움직이지 않아 터치 실습을 노출하지 않았어요. 앱 전체 RTL, 가로 회전, IME, 노치 실기기 조합은 미검증이에요. |

## 컴포넌트 계열별로 확인할 항목

아래 표의 `대체`는 같은 사용자 목적을 다른 동작이나 API로 제공한다는 뜻이에요. `미지원`은 호환성을 약속하지 않는다는 뜻이고, `미검증`은 판정할 실행 증거가 아직 없다는 뜻이에요. 이름이 있다는 이유만으로 어느 칸도 자동으로 `동등`이 되지 않아요.

| 계열 | 지켜야 할 디자인 | 지원 범위와 확인할 상태 |
|---|---|---|
| Button, ButtonGroup, Badge, Card, Alert, Empty, Avatar, Skeleton, Progress, Spinner, Separator, AspectRatio, Item, Kbd | 기본/보조/위험 액션의 서열, 빈 상태의 다음 행동, 로딩 중 레이아웃 유지 | Button 단일 자식 합성 및 웹 제출은 검증했어요. 기타 variants·크기·슬롯의 시각/상호작용 조합은 미검증이에요. |
| Input, Textarea, Label, Field, Form, InputGroup, InputOTP, Checkbox, RadioGroup, Switch, Toggle, ToggleGroup, Slider, NativeSelect | 입력 레이블, 도움말·오류 연결, 선택·혼합·비활성 상태, 일관된 터치 영역 | Slider 변경과 확정은 검증했어요. 웹 파일 입력과 HTML `FormData`는 RN에서 그대로 지원하지 않아요. RN 폼은 값과 제출 핸들러를 사용하고 `NativeSelect`는 목록으로 대체해요. OTP 자동 채움·IME·스크린리더는 미검증이에요. |
| Dialog, AlertDialog, Drawer, Sheet, Popover, HoverCard, Tooltip, DropdownMenu, ContextMenu, NavigationMenu, Menubar, Select, Combobox, Command | 포털 계층, 배경/전경, 선택·취소/복귀, 스크롤과 앵커 공간 확보, 조작 가능 상태 | 설정 예제의 Dialog·Select 핵심 흐름은 검사해요. Dialog·AlertDialog·Drawer는 단독 Content의 기본 포털과 별도로 `Portal > Overlay + Content` 조합도 제공해요. 포털 대상 변경·강제 마운트와 같은 DOM 옵션은 지원하지 않아요. iOS 하드웨어 키보드 탐색은 미지원 영역이 있고, 다단 오버레이와 스크린리더 초점은 미검증이에요. |
| Accordion, Collapsible, Tabs, Breadcrumb, Pagination, ScrollArea, Resizable, Sidebar, Carousel, Direction, Table | 현재 위치·선택, 읽기 순서, 좁은 폭에서의 분리와 탐색, 드래그 대체 | Sidebar 액션은 웹 hover/키보드 초점에서 보이고 터치는 항상 보여요. Carousel은 ScrollView/scroll-snap으로 대체하며 Embla의 `opts`·`plugins`는 미지원이에요. 데스크톱의 호버·쿠키·컨테이너 쿼리 동작을 그대로 보장하지 않아요. |
| Calendar, Chart, Sonner | 날짜 상태, 범주·수치·단위, 토스트 레벨과 비모달 피드백 | Calendar는 같은 날짜 버튼을 `CalendarDayButton`으로 내보내요. DayPicker의 전체 확장 API, Recharts JSX·`ChartStyle`의 CSS 생성 동작, 원본 Sonner의 전체 옵션은 보장하지 않아요. 차트는 `@unikit-bridge/ui/chart`에서 선언형 API와 저수준 도형을 모두 제공해요. |
| Attachment, Bubble, Marker, Message, MessageScroller | 작성자·상태·메시지 순서와 스크롤 위치, 긴 문장·복수 첨부 처리 | 대화 패턴의 이름과 역할은 대응해요. 확대·긴 첨부명·읽기 순서는 대표 흐름 밖에서 미검증이에요. 별도 Editor 엔진과 EditorToolbar는 이 비교의 upstream 항목이 아니에요. |

`Toggle`의 `variant="line"`은 UniKit 확장이에요. 원본 `default`·`outline`과 크기 기본값은 유지하고 분류를 선택할 때 배경 대신 밑줄을 표시해요. `ToggleGroup`도 같은 변형을 받아요.

## 검증 방법

- `bun scripts/check-parity.ts`는 기준 스냅샷, 카탈로그, 공개 값 export, 업스트림이 노출한 `cva` variant 및 기본값의 기록되지 않은 차이를 차단해요. TS prop 전체, ref의 호스트 타입, 모든 `cva` 클래스 문자열 또는 CSS 계산 결과를 비교하지는 않아요.
- `bun scripts/verify-parity-consumers.ts`는 워크스페이스 링크가 없는 임시 소비자에 패키지 tarball을 설치하고, 로컬 생성 레지스트리에 실제 `shadcn add`를 실행해요. npm과 복사본의 Button·Chart 예제 타입 및 렌더를 확인해요. `react-native` 조건은 해석을 검증하고, 기기 실행은 별도 워크플로가 맡아요.
- 웹 `/parity/overlays`와 Expo `unikitexpo:///parity-overlays`에서는 세 모달의 명시적 Portal·Overlay 조합을 실행해요. 웹은 단일 모달 트리와 스크롤 잠금·초점 복귀를 검사해요. Android 에뮬레이터와 iPhone 17 시뮬레이터(iOS 26.2)에서는 Dialog·Drawer가 배경 탭으로 닫히고 AlertDialog는 열린 채 유지되는지 확인한 뒤, 달력에서 15일을 선택했어요.
- 웹 `/parity/reference`는 고정 shadcn 원본을, 웹 `/parity`와 Expo `unikitexpo:///parity`는 공유 UniKit 예제를 실행해요. 웹은 320px 라이트·다크를 각각 [스냅샷](../apps/web/tests/parity.spec.ts-snapshots)으로 보존해요. 웹과 RN의 픽셀을 직접 비교하지 않아요. Android와 iOS 워크플로는 [같은 Maestro 흐름](../.maestro/z-parity.yaml)을 실행하고 결과와 화면을 저장해요. iOS 설정 화면은 가장자리에서 뒤로 갈 수 있고 화면 안쪽의 가로 드래그는 슬라이더가 받아요. iPhone 17 시뮬레이터에서 목록 간격 선택, 볼륨 30→100 변경과 확정 1회, 다이얼로그 닫기, 테마 전환을 확인했어요. 네이티브 스크린샷 자동 diff, 스크린리더 검사, 전체 변형 재생은 아직 검사에 없어요.

iOS CI는 Expo 빌드 전에 [`ios-test-home.tsx`](../fixtures/parity/ios-test-home.tsx)를 테스트 체크아웃의 `apps/expo/app/index.tsx`에 복사해요. Maestro는 이 화면의 링크를 탭해 설정·오버레이·캘린더에 들어가므로 iOS의 외부 앱 열기 확인창에 의존하지 않아요. 로컬 iOS 재현도 별도 체크아웃에서 같은 파일을 복사한 뒤 앱을 빌드·설치하고, `maestro --device "$SIM_UDID" test .maestro/z-parity.yaml .maestro/z-parity-overlays.yaml`을 실행해요. Android는 기존 딥링크로 진입하고 두 플랫폼의 화면·조작 단언은 같아요.

브라우저에서 원본 JSX를 수정 없이 쓰는 호환성이 필요하면 shadcn 설치본을 사용하는 게 안전해요. UniKit은 공통 API로 조립하고 문서에서 정한 네이티브 상호작용을 쓰는 경로예요. 공통 브리지에서 해결할 수 있는 접근성·입력·안전 영역 차이부터 줄이고, 외부 엔진 API까지 같은 것처럼 내보내지 않아요.
