# UniKit UI 문서

[웹 문서 · 인터랙티브 데모](https://ui.ll3.kr/docs) · [컴포넌트 62종 카탈로그](https://ui.ll3.kr/components) · [한국어 README](../README.ko.md) · [English README](../README.md) · [AI 도구용 요약 (`llms.txt`)](../llms.txt)

`@unikit-bridge/ui`는 React(웹)와 React Native에서 같은 컴포넌트 API와 25종 디자인 토큰을 공유하는 UI 라이브러리예요. 이 페이지는 사람 기여자와 소비자가 **지금 하려는 작업**에서 바로 알맞은 문서와 다음 행동으로 이동할 수 있도록 정리한 진입 안내예요.

> English readers: start with [README.md](../README.md) and [install.en.md](install.en.md).

## 지금 하려는 작업으로 바로 가기

| 지금 하려는 작업 | 먼저 볼 문서 | 다음 행동 |
|---|---|---|
| 새 프로젝트나 기존 앱에 설치하기 | [install.md](install.md) ([English](install.en.md)) | npm 설치 또는 shadcn CLI 복사 중 하나를 고르고 스타일·토큰까지 연결해요 |
| 원하는 컴포넌트 Props·변형 확인하기 | [components.md](components.md) · [웹 카탈로그](https://ui.ll3.kr/components) | 62종 컴포넌트의 Props, 변형, 접근성, `Text` 이중 지정 규칙을 확인해요 |
| shadcn/ui와 다른 점·지원 범위 확인하기 | [parity.md](parity.md) | `new-york-v4` 기준본 61종 대비 대체 동작, 미지원·미검증 범위를 먼저 점검해요 |
| 디자인 토큰·프리셋·간격 규칙 맞추기 | [spacing.md](spacing.md) · [tokens.md](../packages/unikit/docs/tokens.md) | 25종 의미 토큰, 런타임 프리셋 4종(`zinc`·`blue`·`emerald`·`amber`), 4/8px 간격을 확인해요 |
| 스마트폰(Expo Go)에서 실물 확인하기 | [expo-go.md](expo-go.md) | Metro 서버를 띄워 터치 감촉, 다크 모드 전환, SafeArea를 실기기에서 점검해요 |
| CSS 모션·UI SDK·A2UI 확장 기능 쓰기 | [motion-css.md](../packages/unikit/docs/motion-css.md) · [ui-sdk-catalog.md](ui-sdk-catalog.md) · [packages/a2ui/README.md](../packages/a2ui/README.md) | Reanimated 4 CSS 모션, `@ui-sdk/core` 연동, 공용 A2UI v1.0 화면 예제를 살펴봐요 |
| 이식 이력과 남은 과제 확인하기 | [roadmap-components.md](roadmap-components.md) | 컴포넌트별 이식 판단 근거와 미지원 로드맵을 확인해요 |
| 저장소에 기여하거나 검증 실행하기 | [AGENTS.md](../AGENTS.md) | `src/`·`registry/` 두 트리 동기화 규칙과 `typecheck`·`audit:design`·`test:visual`을 실행해요 |

## 도입 경로 한눈에 비교

| 기준 | 방법 1 — npm 패키지 설치 | 방법 2 — shadcn CLI 소스 복사 |
|---|---|---|
| 추천 상황 | 빠르게 도입하고 차트·에디터·모션·A2UI까지 쓰고 싶을 때 | 컴포넌트 소스를 내 저장소(`components/unikit/`)에 두고 직접 수정할 때 |
| 시작 명령 | `bun add @unikit-bridge/ui class-variance-authority clsx tailwind-merge` | `bunx shadcn@latest add https://ui.ll3.kr/r/button.json -y` |
| 필수 후속 설정 | 아이콘 peer + 웹 Tailwind v4(`web:`·`@source`) 또는 Expo `uniwind` + 25종 토큰 | `next.config.ts` `transpilePackages` + 전역 CSS 2줄 + `theme.json` |
| 주의 | `react-hook-form`이 없다면 `@unikit-bridge/ui/core` 진입점을 써요 | `@unikit-bridge/ui/editor`는 번들 산출물이라 npm 전용이에요 |
| 상세 안내 | [install.md § 방법 1](install.md#방법-1--npm-패키지로-설치) | [install.md § 방법 2](install.md#방법-2--shadcn-cli로-소스-복사) |

## 저장소 기준 범위

- **컴포넌트 62종**: `shadcn/ui new-york-v4` 기준본 61종 + 자체 `EditorToolbar` (웹 쇼케이스 카탈로그는 npm 전용 `Editor` 포함 63항목)
- **레지스트리 71 아이템**: UI 62 + lib 3(`utils`·`overlay`·`menu-nav`) + theme 4 + style 2(`animations`·`editor-prose`) — <https://ui.ll3.kr/r/registry.json>
- **디자인 토큰 25종**: 시맨틱 색 19 + 차트 색 5 + `--radius` (라이트·다크, WCAG 대비 자동 감사)

## UniKit 제품군과 UniKit Engine 구분

UniKit UI는 같은 UniKit 제품군에 속하지만, 데스크톱 런타임인 **UniKit Engine**과는 **독립된 별도 제품**이에요.

- **UniKit UI (`@unikit-bridge/ui`, 이 저장소)**: React(웹)와 React Native(iOS·Android) 앱을 위한 UI 컴포넌트·디자인 토큰 라이브러리예요.
- **UniKit Engine (독립 제품)**: 기존 bare React Native 앱을 macOS와 Linux에서 WebView 없이 실행해요.
  - 제품 소개: <https://unikit.ll3.kr/engine>
  - Engine 문서: <https://unikit.ll3.kr/docs?topic=engine>
  - UniKit 포털: <https://unikit.ll3.kr/>

> 웹·모바일 검증 결과는 Engine에 적용되지 않아요. 데스크톱에서 쓸 컴포넌트와 네이티브 모듈은 앱에서 직접 확인하세요.

## 전체 문서 색인

### 사람용 가이드
- [install.md](install.md) / [install.en.md](install.en.md) — 소비자 설치(npm·shadcn CLI·스타일·프리셋)
- [components.md](components.md) — 컴포넌트 62종 Props·변형·접근성
- [parity.md](parity.md) — shadcn 기준본 대비 호환 범위·대체 동작·검증 방법
- [spacing.md](spacing.md) — 4px/8px 스페이싱과 레이아웃 기준선
- [expo-go.md](expo-go.md) — 스마트폰 Expo Go 실물 확인 가이드

### 심화 · 참고 · 이력
- [packages/unikit/README.md](../packages/unikit/README.md) — npm 패키지 문서(영어)
- [packages/unikit/docs/tokens.md](../packages/unikit/docs/tokens.md) — 25종 토큰 카탈로그(자동 생성)
- [packages/unikit/docs/motion-css.md](../packages/unikit/docs/motion-css.md) — Reanimated 4 CSS 모션 작성법
- [ui-sdk-catalog.md](ui-sdk-catalog.md) — `@ui-sdk/core` 53종 프리미티브 매핑 카탈로그
- [roadmap-components.md](roadmap-components.md) — 이식 이력·미지원 로드맵
- [sdd/](sdd/) — 개발 과정 설계·검증 기록
