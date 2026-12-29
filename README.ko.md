<p align="center">
  <a href="https://ui.ll3.kr"><img src="branding/unikit-ui.svg" alt="UniKit UI — 웹과 React Native용 컴포넌트" width="100%" /></a>
</p>

[English](README.md) · **한국어** · [개발 문서](https://ui.ll3.kr/docs) · [컴포넌트](https://ui.ll3.kr/components)

> "HeroUI처럼 한개의 import로 react, react-native에서 두개 같이 보이게 만들고 싶어.
> 형태는 shad/cn 처럼 이루어지게 하면 좋을꺼 같아." — 이 프로젝트의 원 요청

`@unikit-bridge/ui`는 React(웹)와 React Native에서 API와 디자인 토큰을 공유해요. 저장소의 shadcn/ui `new-york-v4` 기준본 **61종**에 대응하고, 자체 **EditorToolbar**를 포함해 **62종**이에요. 원본의 모든 props나 화면이 1:1로 일치하지는 않아요. [호환 범위와 플랫폼별 검증](docs/parity.md)을 확인하세요.

| | |
|---|---|
| 한 벌 소스 | 컴포넌트는 브리지 프리미티브(`View`·`Text`·`Pressable`…) + `className`만 사용. 플랫폼 분기는 패키지 exports가 담당 |
| 디자인 토큰 공유 | 웹·네이티브에서 zinc 라이트·다크의 의미 토큰을 공유하고 플랫폼별 입력과 렌더링을 사용해요 |
| 두 가지 소비 | npm 설치, 또는 shadcn CLI로 소스 복사 |

안내·명령은 한글로 적었고, 루트에서 실행해 확인한 것만 적어요.

## 필요한 것

- [bun](https://bun.sh) 1.4.4 이상 (이 저장소는 bun 워크스페이스 — pnpm 금지)

## 빠른 시작

저장소 루트에서:

```bash
bun install
bun run typecheck
```

### 웹 데모 (Next.js)

```bash
cd apps/web && bun run dev -p 3000
```

| 경로 | 내용 |
|---|---|
| <http://localhost:3000/> | 소개 랜딩(실사용 예제 중심 첫 화면) |
| <http://localhost:3000/docs> | 문서 · 설치 가이드 허브 |
| <http://localhost:3000/components> | 컴포넌트 카탈로그 |
| <http://localhost:3000/components/button> | 컴포넌트 문서 예 |
| <http://localhost:3000/blocks> | 블록(조합 화면) |
| <http://localhost:3000/r/registry.json> | shadcn 레지스트리 |

데모·레지스트리: <https://ui.ll3.kr> — 재배포는 [apps/web/DEPLOY.md](apps/web/DEPLOY.md)

### Expo 데모

웹 번들로 비교하려면:

```bash
cd apps/expo && bun x expo export --platform web
cd ../..
bunx serve apps/expo/dist -l 8081
```

→ <http://localhost:8081> (`serve`는 **저장소 루트**에서 실행). 실물 기기는 [docs/expo-go.md](docs/expo-go.md).

## 내 프로젝트에서 쓰기

상세 절차·설정·테마 프리셋은 **[docs/install.md](docs/install.md)** 에 있어요.

**방법 1 — npm**

```bash
bun add @unikit-bridge/ui class-variance-authority clsx tailwind-merge
```

React 19가 필요해요. 웹은 Tailwind v4 + `@source`/`web:` 변형 + `lucide-react`를 쓰고, React Strict DOM은 미리 컴파일돼요. 네이티브는 `react-strict-dom@0.0.55` + uniwind + `lucide-react-native`를 설치해요. 토큰은 레지스트리 `theme` 항목으로 받거나 [packages/unikit/README.md](packages/unikit/README.md)를 따르세요.

```tsx
"use client";

import { UnikitThemeProvider, Button, Card, CardContent } from "@unikit-bridge/ui/core";

export default function Home() {
  return (
    <UnikitThemeProvider defaultColorScheme="light">
      <Card>
        <CardContent className="gap-2">
          <Button variant="default">기본 버튼</Button>
        </CardContent>
      </Card>
    </UnikitThemeProvider>
  );
}
```

> npm `@unikit-bridge/ui` 0.7.0은 **62종**(배럴 61종 + `@unikit-bridge/ui/chart` 선언형 API·프리미티브), 런타임 색 프리셋(`defaultPreset`·`useUnikitTheme().setPreset()`), `@unikit-bridge/ui/motion`·`unikit-motion-css`(Reanimated 4 CSS 모션), 에디터 엔진 진입점 `@unikit-bridge/ui/editor`(웹=tiptap 직접, 네이티브=동봉 WebView 번들), 행동 훅 진입점 `@unikit-bridge/ui/behaviors`를 담고 있어요. 컴포넌트 소스를 직접 소유·수정하고 싶을 때는 **방법 2(레지스트리 복사)**를 쓰세요 — 에디터 진입점은 엔진 HTML 번들이 빌드 산출물이라 npm 설치로만 제공돼요.

**A2UI 렌더러** — `@unikit-bridge/ui/a2ui`는 [A2UI](https://a2ui.org) v1.0 에이전트 메시지를 같은 62종 컴포넌트로 웹·React Native 양쪽에 렌더링해요. `createA2uiProcessor` + `createUnikitCatalog`가 헤드리스 `@a2ui/web_core` 파이프라인을 구동하고 `UnikitA2uiSurface`가 해석된 트리를 마운트해요. `@unikit-bridge/ui/a2ui/optional`은 `Chart`·`Form` 두 종을 옵트인해요(react-hook-form 끌어당김 — 기본 진입점은 무관). 데모: 웹 앱 `/a2ui`, Expo 앱 `/demo/a2ui`.

**방법 2 — 소스 복사 (요약)**

```bash
bunx shadcn@latest add https://ui.ll3.kr/r/button.json -y
```

`transpilePackages` · `web:`/`@source` · `theme.json` 설정은 [docs/install.md](docs/install.md). 레지스트리 아이템 71종 = UI 62 + lib 3(utils·overlay·menu-nav) + theme 4 + style 2(animations·editor-prose).

**AI 에이전트 — MCP 서버**

```bash
claude mcp add unikit-bridge -- npx -y @unikit-bridge/mcp
```

`@unikit-bridge/mcp`는 제품군 공용 서버예요(소스는 [unikit-bridge 포털 저장소](https://github.com/loopy-lim/unikit)의 `packages/mcp`에 있어요). UniKit UI 대상으로는 레지스트리 스냅샷(71아이템 전문 — 소스와 theme 토큰·style CSS 포함)과 이 저장소의 llms.txt를 패키지에 동봉해 실행 시 네트워크가 0이에요. 도구: `search_items` · `view_item` · `get_install_command` · `get_docs`.

## 기여 (저장소에 컴포넌트 추가)

소스는 **두 벌**이에요 — `packages/unikit/src/`(모노레포)와 `registry/`(소비자 복사). 본문은 같고 import만 달라야 해요.

1. `src/components/`에 작성 → `src/index.ts` export
2. `registry/ui/`에 복사(`cn` → `@/lib/utils`)
3. `registry.json` 등록

토큰을 바꿨으면:

```bash
bun run generate:design
bun run audit:design
```

이식 규칙·검증·금지 사항은 **[AGENTS.md](AGENTS.md)** 를 보세요.

## 저장소 구조

```text
unikit-ui/
├── apps/expo/           # Expo 데모(쇼케이스·블록, uniwind)
├── apps/web/            # Next.js 데모(랜딩·/components·/blocks·레지스트리 /r/)
├── packages/unikit/     # @unikit-bridge/ui (src + registry + registry.json)
├── packages/a2ui/       # @unikit-bridge/a2ui (비공개 공용 화면 계약)
├── docs/                # 사용법·설치·로드맵·SDD
├── shadcn-ref/          # 이식 원본(수정 금지)
└── AGENTS.md            # 에이전트·기여자 지침
```

두 데모 앱은 같은 import(`@unikit-bridge/ui`)로 같은 화면을 렌더해요.

## 문서

| 문서 | 내용 |
|---|---|
| [docs/README.md](docs/README.md) | 사람용 문서 진입표 · 작업별 안내 |
| [docs/install.md](docs/install.md) | 소비자 설치(npm·레지스트리 복사) 상세 |
| [README.md](README.md) / [docs/install.en.md](docs/install.en.md) | 영어 빠른 시작·설치 |
| [docs/components.md](docs/components.md) | 62종 Props·변형·접근성 |
| [docs/roadmap-components.md](docs/roadmap-components.md) | 이식 이력·미지원 로드맵·경쟁 현황 |
| [docs/expo-go.md](docs/expo-go.md) | 스마트폰 Expo Go 실물 확인 |
| [packages/unikit/README.md](packages/unikit/README.md) | npm 패키지 문서(영어) |
| [packages/a2ui/README.md](packages/a2ui/README.md) | 공용 A2UI 화면 계약과 내부 예제 |
| [packages/unikit/docs/tokens.md](packages/unikit/docs/tokens.md) | 토큰 카탈로그(자동 생성) |
| [llms.txt](llms.txt) | AI 도구용 요약 |
| [AGENTS.md](AGENTS.md) | 기여·검증·이식 규칙 |
| [docs/sdd/](docs/sdd/) | 개발 과정 문서 |

## 알려진 한계

- **실물 네이티브** — CI는 웹·번들 빌드까지. 기기 화면은 [docs/expo-go.md](docs/expo-go.md)로 확인하세요.
- **A2UI** — 미디어 컴포넌트(Video·AudioPlayer)는 자막·재생 제어 없이 콘텐츠 표시만, Chart는 line·bars 두 도형만, Calendar는 단일 날짜 ISO 선택만 노출해요. 함수형 prop은 직렬화가 안 돼 카탈로그 계약에서 값 바인딩+액션으로 치환했어요. 상세는 [docs/roadmap-components.md](docs/roadmap-components.md) «A2UI 렌더러» 절.
- **호환 범위와 미지원 기능** — [docs/parity.md](docs/parity.md)에서 대체 동작과 미검증 범위를, [docs/roadmap-components.md](docs/roadmap-components.md)에서 이식 이력을 확인할 수 있어요.
- **아이콘 peer** — 웹 `lucide-react`, 네이티브 `lucide-react-native`(브리지가 감쌈). 컴포넌트는 lucide를 직접 import하지 않아요.

## UniKit 제품군 · UniKit Engine

- **UniKit UI**(이 저장소)는 React(웹)와 React Native용 컴포넌트·디자인 토큰 라이브러리예요.
- **UniKit Engine**은 기존 bare React Native 앱을 macOS·Linux에서 WebView 없이 실행하는 **독립 제품(비웹뷰 데스크톱 런타임)**이에요 — [소개](https://unikit.ll3.kr/engine) · [문서](https://unikit.ll3.kr/docs?topic=engine) · [UniKit 포털](https://unikit.ll3.kr/).
- UniKit UI 컴포넌트가 UniKit Engine 환경에서 호환된다고 단정하거나 보장하지 않아요. 데스크톱 런타임 지원 범위는 Engine 문서에서 별도로 확인하세요.
