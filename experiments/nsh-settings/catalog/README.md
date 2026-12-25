# NSH 네이티브 컴포넌트 카탈로그

`Catalog.tsx`의 named export `Catalog`를 높이가 정해진 부모에 그려요. 자체 스크롤과 장별 뒤로가기를 제공하고, 바깥 앱의 내비게이션이나 테마를 바꾸지 않아요. 부모가 `mount` 전에 `applyTheme()`으로 UniKit의 light/dark CSS 변수를 등록해요. `App.tsx`는 이 폴더 단독 검증용 진입점이에요. 런타임은 NSH 0.8.1이고 React, RN, WebView, 웹 빌드는 사용하지 않아요.

`bun add @unikit-bridge/ui@^0.8.0`으로 설치하고 `@unikit-bridge/ui/nsh`에서 가져와요. 기본 상호작용은 `nsh/base`가 담당하고 [패키지의 NSH 모듈](../../../packages/unikit/nsh)에서 `Checkbox`와 `Slider`에 이름과 토큰 스타일을 붙여요. `EditorToolbar`는 전달받은 네이티브 편집 세션의 상태·실행 가능 여부를 읽어요. 카탈로그는 공개 진입점을 사용하는 예제라서 패키지에 포함되지 않아요.

아래 이름은 PascalCase로 바꿔 가져와요(`input-otp` → `InputOTP`). `resizable`은 `ResizablePanelGroup`과 `ResizablePanel`, `sonner`는 `Toaster`와 자식에서 호출하는 `useToast()`를 써요. `Form`의 상태 관리는 `createForm`으로, `Chart`의 데이터는 `{ x, value, secondary? }[]`로 전달해요.

## 레지스트리 대응표

기준은 `packages/unikit/registry.json`의 `registry:ui`와 `packages/unikit/src/components/`의 항목이에요. 아래 62개 이름은 한 번씩만 적었어요. **대응**은 샘플에서 해당 컴포넌트의 핵심 역할을 구현했다는 뜻이지, 모든 export·스타일 변형·키보드 동작·플랫폼이 일치한다는 뜻은 아니에요. **부분**은 중요한 동작이나 통합 방식도 다르다는 뜻이에요. 이름 전체가 빠진 항목은 없어요.

| 장 | 대응 | 부분 |
| --- | --- | --- |
| Contact form | `button`, `input`, `label`, `field`, `input-group`, `textarea`, `alert` | `form` |
| Preferences | `checkbox`, `switch`, `radio-group`, `toggle`, `toggle-group`, `slider`, `progress`, `button-group` | — |
| Pickers | `select`, `combobox`, `calendar`, `input-otp` | `native-select` |
| Wayfinding | `breadcrumb`, `direction`, `tabs`, `pagination` | `sidebar`, `navigation-menu` |
| Layouts | `accordion`, `collapsible`, `carousel`, `aspect-ratio`, `resizable` | — |
| Conversation | `scroll-area`, `message`, `bubble`, `marker`, `item`, `avatar`, `badge`, `empty`, `separator` | `attachment`, `message-scroller` |
| Release data | `table`, `skeleton`, `spinner`, `kbd`, `card` | — |
| Overlays | `dialog`, `alert-dialog`, `sheet`, `drawer`, `popover`, `hover-card`, `tooltip` | — |
| Menus | `dropdown-menu`, `context-menu`, `command` | `menubar` |
| Notifications | — | `sonner` |
| Charts | — | `chart` |
| Editor | `editor-toolbar` | — |

### 데스크톱에서 보완한 9종

- `form`은 필드별 오류, 유효한 값만 제출하는 동작, 초기화를 제공해요. React Hook Form 어댑터는 없어요. `native-select`는 NSH `Select`의 그룹·비활성 항목·키보드 선택·초기화를 사용해요. Win32 `COMBOBOX`를 직접 호출하지는 않아요.
- `sidebar`는 넓은 창에서 고정 레일을 펼치거나 접고, 좁은 창에서는 측면 시트로 열어요. `navigation-menu`는 중첩 목적지를 선택하고 현재 경로를 보여줘요. `menubar`는 좌우 방향키로 최상위 메뉴를 이동하고 명령을 실행해요. 브라우저 라우팅과 운영체제 앱 메뉴 교체는 하지 않아요.
- `attachment`는 번들에 넣은 표지 이미지를 열고 로드 상태와 제거·재첨부를 보여줘요. 외부 파일 업로드나 PDF 파싱은 없어요. `message-scroller`는 끝에 머물 때 새 글을 따라가고, 이전 글을 읽는 중에는 위치를 유지하며 최신 글 가시성을 표시해요. React용 가시성 훅 대신 `onVisibilityChange`로 끝에 도달하거나 벗어날 때 알려줘요.
- `sonner`는 여러 알림, 개별 닫기, 타임아웃과 액션을 제공해요. 토스트는 장을 바꿔도 카탈로그 안에서 유지되지만, 앱 전체의 Sonner 호출 API와 호환되지는 않아요.
- `chart`는 NSH `Plot`의 선·막대로 두 시리즈를 표현해요. 축과 범례가 있고, 시리즈 표시와 날짜 범위를 바꿀 수 있어요. 드래그 브러시와 UniKit의 전체 차트 API는 제공하지 않아요.

`editor-toolbar`는 9개 서식과 undo/redo를 실제 `RichEditor`의 `StarterKit` 세션에 보내요. 편집기 브리지나 Markdown 앱 자체를 복제하지 않아요.

## 검증

```sh
bash scripts/check-nsh-consumer.sh          # 저장소 루트에서 패키지를 묶고 별도 앱으로 검증
cd experiments/nsh-settings/catalog
nsh check
nsh test
nsh test --target linux                  # GTK 디스플레이가 있는 Linux 환경
bun verify-inventory.mjs                 # 문서·src/components·registry 이름의 누락, 중복, 드리프트
```

`Catalog.test.tsx`는 모든 장의 진입/복귀와 입력 검증, 선택/범위 상태, 대화와 첨부, 탭·페이지·아코디언·캐러셀, 명령 검색·선택, 차트 전환, 실제 Markdown 변경/되돌리기, 시트와 알림을 검사해요. 이 통과 결과는 픽셀 회귀, 화면 읽기 도구, iOS/Android 실행, OTA 인증이나 배포 검증이 아니에요. `.nsh/`는 CLI가 만드는 선언·빌드 캐시라서 복사하지 않아요.
