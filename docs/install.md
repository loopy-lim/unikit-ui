# 내 프로젝트에 UniKit UI 추가하기

[문서 홈](README.md) · **한국어** · [English](install.en.md) · [컴포넌트 사용법](components.md) · [호환 범위](parity.md) · [웹 문서](https://ui.ll3.kr/docs)

두 가지 방법이 있어요. **방법 1(npm 설치)**이 가장 간단하고, **방법 2(소스 복사)**는 shadcn/ui 방식대로 컴포넌트 코드를 가져와 자유롭게 고치는 방법이에요. 어느 쪽이든 디자인 토큰 설정은 같아요.

컴포넌트별 Props·변형은 [components.md](components.md), npm 패키지 개요(영어)는 [packages/unikit/README.md](../packages/unikit/README.md)를 보세요.

## 지원 범위

- **선언(peerDependencies)** — React `^19` · RN `>=0.81` · uniwind `>=1.13` · lucide `^1.71`, 선택 — react-strict-dom `0.0.55`(네이티브에서 사용) · react-hook-form `^7` · react-native-svg `>=15` · @tiptap/* `^3` · react-native-webview `^14` · reanimated `>=4`(미설치 시 RN Animated) · @ui-sdk/core `0.1.0-beta.6`
- **CI 검증 조합** — React 19.3 · RN 0.88.1(Expo SDK 58 · Hermes · 안드로이드 에뮬레이터 E2E + iOS Simulator) · Tailwind v4 · Chromium 스크린샷 회귀 63종(Safari·Firefox는 수동, 실기기는 [expo-go.md](expo-go.md))
- **0.x 고지** — 마이너 업데이트가 하위 호환을 깰 수 있어요: [CHANGELOG](../packages/unikit/CHANGELOG.md)

## 방법 1 — npm 패키지로 설치

```bash
bun add @unikit-bridge/ui class-variance-authority clsx tailwind-merge
```

`react-hook-form`을 설치하지 않은 앱은 `@unikit-bridge/ui/core`에서 가져와요. `Form`은 `bun add react-hook-form` 후 `@unikit-bridge/ui/form`에서 가져와요. 기존 루트 진입점은 호환성을 위해 둘 다 불러와요.

아이콘 peer도 플랫폼에 맞게 추가해요(브리지가 감싸므로 컴포넌트 코드는 그대로예요):

```bash
# 웹
bun add lucide-react
# 네이티브(Expo 등)
bun add lucide-react-native
```

마크다운 에디터 엔진(`@unikit-bridge/ui/editor` 진입점의 `MarkdownEditor`)을 쓸 때만 플랫폼별 엔진 peer를 추가해요(전부 선택 의존 — [components.md](components.md) «에디터 엔진» 절 참고):

```bash
# 웹
bun add @tiptap/react @tiptap/starter-kit @tiptap/markdown @tiptap/extensions @tiptap/pm
# 네이티브(Expo 등)
bun add react-native-webview
```

그다음 내 앱의 스타일링 엔진 쪽을 준비해요.

- **웹(Next.js 등)** — Tailwind CSS v4가 설정된 프로젝트면 돼요(create-next-app 기본). 전역 CSS(예: `app/globals.css`)에 아래를 추가하고:

  ```css
  @custom-variant dark (&:where(.dark, .dark *));
  @custom-variant web (&:where(:root, :root *));   /* UniKit UI의 web: 접두 클래스 활성화 */
  @source '../node_modules/@unikit-bridge/ui/src'; /* 패키지 내부의 클래스 문자열 스캔 */
  ```

  토큰 값 25종(시맨틱 색 19 + 차트 색 5 + radius, `:root`/`.dark` 블록)은 아래 방법 2의 **토큰 받기** 절과 같은 방식(`theme` 항목 add 한 줄)으로 받아요. Next.js라면 `next.config.ts`에 패키지 컴파일 설정 한 줄도 필요해요(방법 2 3단계 (a)와 동일).

  웹의 React Strict DOM 프리미티브는 패키지에서 미리 컴파일해요. 소비자 앱에 StyleX나 Babel 플러그인을 설정하지 않아도 되고, `className`은 앱의 Tailwind가 해석해요.

- **네이티브(Expo)** — `bun add uniwind react-native react-strict-dom@0.0.55` 후 Metro 설정(`withUniwindConfig`)과 전역 CSS(`cssEntryFile`)를 등록해요. `View`와 `Text`는 React Native 호스트로 직접 렌더하고 `Pressable`·`TextInput`·`Image`는 React Strict DOM 어댑터를 써요. `className`은 모두 uniwind가 해석해요. 실제 설정은 `apps/expo/metro.config.js`·`apps/expo/global.css`를 참고하세요.

사용 예:

```tsx
"use client";

import { UnikitThemeProvider, Button, Card, CardContent } from "@unikit-bridge/ui/core";

export default function Home() {
  return (
    <UnikitThemeProvider defaultColorScheme="light">
      <Card>
        <CardContent className="gap-2">
          <Button variant="default">기본 버튼</Button>
          <Button variant="outline" size="sm">외곽선 버튼</Button>
        </CardContent>
      </Card>
    </UnikitThemeProvider>
  );
}
```

**런타임 색 프리셋** — 앱 루트의 `UnikitThemeProvider`에 `defaultPreset="blue"`를 주거나 하위 컴포넌트에서 `useUnikitTheme().setPreset("emerald")`를 호출해요. 웹·RN 모두 `zinc`(기본)·`blue`·`emerald`·`amber`를 지원하며 Expo 아이콘·차트와 네이티브 에디터에도 적용돼요. `zinc`로 돌아가면 앱의 CSS가 다시 적용돼요. `tokens`는 현재 라이브러리 프리셋의 값이며 앱이 CSS로 별도 지정한 값까지 읽지는 않아요. 프리셋 저장은 앱이 담당하고 반경·간격·글자 크기는 바꾸지 않아요.

> **게시분 참고** — npm `@unikit-bridge/ui` 0.7.0(2026-12-08)은 62종(`@unikit-bridge/ui/chart` 선언형 API·프리미티브 포함), 런타임 색 프리셋, React Strict DOM 0.0.55 브리지(React 19 필수), `@unikit-bridge/ui/motion`·`unikit-motion-css`, 에디터 엔진 `@unikit-bridge/ui/editor`(`synchronize()`·블록 Markdown 재사용 포함), 행동 훅 `@unikit-bridge/ui/behaviors`와 아래 UI SDK 진입점을 모두 담아요. 컴포넌트 소스를 직접 소유·수정하고 싶을 때는 아래 방법 2(레지스트리 복사)를 쓰세요 — 에디터 진입점은 엔진 HTML 번들이 빌드 산출물이라 npm 설치로만 제공돼요.

**npm 전용 서브진입점(UI SDK 연동)** — 배럴·레지스트리에 등록되지 않은 진입점이 여섯 가지 더 있어요(Vercel UI SDK `@ui-sdk/core` 연동 — [docs/ui-sdk-catalog.md](ui-sdk-catalog.md)·docs/sdd/100 참조).

- `@unikit-bridge/ui/behaviors/ui-sdk` — DOM 없이 성립하는 순수 헬퍼만 선택 재수출해요(타입어헤드·텍스트 매칭·트리 데이터 엔진) + 브리지 키 이벤트를 ui-sdk 모양으로 바꾸는 `toSdkKeyEvent`.
- `@unikit-bridge/ui/behaviors/ui-sdk-dom` — position()(팝업 배치 엔진)이 요구하는 DOM 표면을 RN 측정값으로 채우는 어댑터예요(`FakeElement`·`installDomStubs` 등). 네이티브 전용이에요(react-native import). 주의: `installDomStubs`는 `document`·`MutationObserver`·`getComputedStyle`을 프로세스 전역(globalThis)에 패치하는 부작용이 있어요 — 영향이 앱 전역에 퍼지므로 실험·스파이크 범위에서 쓰세요.
- `@unikit-bridge/ui/behaviors/ui-sdk-renderer` — `@ui-sdk/core` 프리미티브 팩토리를 RN 뷰로 구동하는 파트 렌더러 코어(`useSdkPrimitive`·`useSdkPart`·`useSdkSnapshot`)예요. 바인딩된 슬롯은 가상 `body`의 자식으로 자동 연결돼요(`setSdkElementFormMode`·`setSdkElementAgentMode`는 0.7.0에서 제거).
- `@unikit-bridge/ui/behaviors/ui-sdk-agent` — `@ui-sdk/core`의 `createAgent`·`agentTools`를 최소 가상 DOM 위에서 구동하는 에이전트 브리지(`createSdkAgent`·`installSdkAgentDom`)예요.
- `@unikit-bridge/ui/behaviors/ui-sdk-catalog` — `@ui-sdk/core` 53종 프리미티브의 커널 패밀리 의존·UniKit 62종 대응·RN 검증 근거 카탈로그 단일 출처예요.
- `@unikit-bridge/ui/overlay-position` — 제품 오버레이(popover·dropdown·tooltip·select 등 앵커 팝업 전 계열)의 배치를 position() 엔진으로 교체하는 `installUiSdkOverlayPosition()`이에요. 앱 부트에서 1회 호출하면 이후 오버레이의 배치·플립·스크롤 추종이 ui-sdk 코어로 돌아요(미호출 시 기존 내장 배치 그대로 — 웹은 실제 DOM 구동, 네이티브는 ui-sdk-dom 어댑터 경유. package exports 조건이 웹/RN을 갈라요).

`@ui-sdk/core`는 선택 peer(peerDependenciesMeta optional)라 이 진입점을 import하지 않는 소비자는 의존을 추가하지 않아도 돼요. 쓰려면 `bun add @ui-sdk/core@0.1.0-beta.6`을 함께 설치하세요.

**선택: CSS에서 네이티브 모션 작성.** Reanimated 4를 설정한 앱에서는 `unikit-motion-css`로 모션 CSS를 컴파일한 뒤 `installReanimatedMotion(sheet)`에 등록해요. 기본 `View`에 `.motion-*` 클래스를 붙이면 웹에서는 원본 CSS, 네이티브에서는 Reanimated로 재생해요. [CSS 예제·설치·지원하는 속성](../packages/unikit/docs/motion-css.md)을 참고하세요.

## 방법 2 — shadcn CLI로 소스 복사

공개 레지스트리 기준 URL은 <https://ui.ll3.kr/r/> 예요(카탈로그: [registry.json](https://ui.ll3.kr/r/registry.json)). UniKit UI를 고치면서 로컬 서버를 쓸 때는 `http://localhost:3000/r/`로 바꾸면 돼요.

복사되는 것: 컴포넌트 소스 1개(`components/unikit/<이름>.tsx`)와 자동 설치되는 의존성이에요. 의존성은 컴포넌트마다 최소화되어 있어요 — 공통 `@unikit-bridge/ui`, 필요한 것만 추가(cva·clsx·tailwind-merge·tailwindcss — button은 5종 전부, dialog는 패키지뿐). `form`은 선택 의존 `react-hook-form`, `chart`는 `react-native-svg`를 peer로 안내해요. 복사본의 `cn` import는 내 프로젝트 경로(`@/lib/utils`)로, 브리지 프리미티브 import는 npm 패키지(`@unikit-bridge/ui/primitives`)로 해석돼요.

### 1단계 — Next.js 프로젝트 준비

새 프로젝트를 만들고 shadcn을 초기화해요. 프로젝트 이름은 예시로 `my-unikit-app`을 쓸게요:

```bash
bunx create-next-app@latest my-unikit-app --ts --tailwind --app --import-alias "@/*" --use-bun --yes --disable-git
cd my-unikit-app
bunx shadcn@latest init -b base -p nova -y
```

> shadcn CLI 4.23에서는 `-b base`(기본 색)와 `-p nova`(프리셋)를 함께 지정해야 대화형 질문 없이 진행돼요. 프리셋을 지정하지 않으면 선택을 기다리며 멈추니 주의하세요.

> create-next-app이 만드는 Tailwind CSS v4 환경을 그대로 써요 — 버전을 내리거나 별도 설정 파일을 만들 필요가 없어요.

### 2단계 — UniKit UI 레지스트리에서 컴포넌트 가져오기

소비자 프로젝트에서 컴포넌트를 추가해요. 하나씩:

```bash
bunx shadcn@latest add https://ui.ll3.kr/r/button.json -y
```

한 번에 여러 종:

```bash
bunx shadcn@latest add https://ui.ll3.kr/r/button.json https://ui.ll3.kr/r/card.json https://ui.ll3.kr/r/checkbox.json https://ui.ll3.kr/r/tabs.json https://ui.ll3.kr/r/avatar.json -y
```

등록된 아이템 71종(UI 62 + lib 3(utils·overlay·menu-nav) + theme 4 + style 2(animations·editor-prose)) 전체 목록은 <https://ui.ll3.kr/r/registry.json> 에서 확인할 수 있어요. `components/unikit/`에 소스가 복사되고 의존성이 자동으로 설치돼요.

> **로컬 레지스트리** — UniKit UI 저장소를 고치는 중이면 `cd apps/web && bun x next dev -p 3000` 후 URL만 `http://localhost:3000/r/...`로 바꿔요.

> **shadcn CLI 4.23 동작 참고** 세 가지:
> - `lib/utils.ts`는 CLI가 특수 취급해요. `add`가 `lib/utils.ts`를 "이미 존재한다"며 건너뛰는 출력이 나오는데, init이 만든 표준 cn(`export { cn } from "cn"`)이 그대로 쓰인다는 뜻이에요. UniKit UI 컴포넌트가 쓰는 `cn`과 기능이 같으니 그대로 두면 됩니다.
> - 복사되는 컴포넌트 소스에는 주석이 없어요(2026-11-28 전면 소거 — 원본부터 무주석이라 CLI 제거 여부와 무관해요).
> - 오버레이·메뉴 계열 컴포넌트(dialog·popover·select·dropdown-menu 등)는 lib 의존(`overlay`·`menu-nav`)을 가져요. 컴포넌트 하나를 `add`하면 이 lib 파일들이 자동으로 같이 `lib/`에 복사돼요.

### 3단계 — 소비자 프로젝트 필수 설정

복사만으로는 빌드가 실패해요. 복사 컴포넌트가 npm 패키지 `@unikit-bridge/ui`의 브리지를 쓰므로, 내 프로젝트에 맞는 설정 3가지를 추가해야 해요. **이 단계를 빠뜨리는 것이 빌드 실패의 가장 흔한 원인**이에요.

**(a) Next.js가 패키지를 컴파일하도록** — `@unikit-bridge/ui`는 TypeScript 소스로 배포돼서 Next가 직접 컴파일하게 해야 해요. `next.config.ts`를 통째로 다음으로 바꿔도 됩니다(원본: UniKit UI의 `apps/web/next.config.ts`):

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @unikit-bridge/ui는 TS 소스 배포 — Next가 직접 컴파일한다.
  transpilePackages: ["@unikit-bridge/ui"],
};

export default nextConfig;
```

(웹 번들에는 react-native가 아예 들어오지 않아요 — 브리지가 DOM으로 렌더링하므로 react-native 별칭·트랜스파일 설정은 더 이상 불필요해요.)

**(b) 전역 CSS 두 줄** — `app/globals.css`에 추가해요:

```css
@custom-variant dark (&:where(.dark, .dark *));  /* shadcn init이 이미 넣었으면 생략 */
@custom-variant web (&:where(:root, :root *));   /* UniKit UI의 web: 접두 클래스 활성화 */
@source '../node_modules/@unikit-bridge/ui/src'; /* 브리지 프리미티브 내부 클래스 스캔 */
```

- `web:` 변형 — UniKit UI 컴포넌트의 웹 전용 효과(그림자·전환 등)는 `web:shadow-*`처럼 접두가 붙어요. 이 줄이 있어야 웹에서 활성화돼요(네이티브는 uniwind가 같은 접두를 처리해요).
- `@source` — 복사한 파일이 아니라 **패키지 내부**(브리지 프리미티브의 기본 클래스)에 있는 클래스 문자열도 Tailwind가 생성하도록 스캔 대상에 넣는 줄이에요.

**(c) 토큰 받기** — 복사·붙여넣기 대신 레지스트리에서 **한 줄**로 받아요:

```bash
bunx shadcn@latest add https://ui.ll3.kr/r/theme.json -y
```

`app/globals.css`의 `:root`(라이트)와 `.dark`(다크) 블록에 UniKit UI 디자인 토큰 25종(시맨틱 색 19 + 차트 색 5 + radius)이 자동으로 주입돼요. 이때 CLI가 값을 `hsl(...)` 함수 형태로 감싸 넣기도 하는데, 값 자체는 UniKit UI 토큰과 동일해요. 토큰별 값이 궁금하면 [packages/unikit/docs/tokens.md](../packages/unikit/docs/tokens.md)를 보세요. `<html>` 등 조상 요소에 `dark` 클래스를 붙이면 전체 토큰이 다크 값으로 전환돼요.

오버레이 등장 애니메이션(웹)이 필요하면 같은 방식으로 `animations` 항목도 받을 수 있어요. `dialog`·`sheet`·`popover`·`drawer`·`alert-dialog`는 레지스트리 의존으로 자동 포함돼요:

```bash
bunx shadcn@latest add https://ui.ll3.kr/r/animations.json -y
```

**프리셋 테마 선택** — 기본(zinc) 대신 미리 준비된 색 조합을 쓰고 싶으면, 같은 방식으로 해당 항목을 add하면 돼요(주색과 중립 계열이 바뀌고, 나머지 구조·토큰 이름은 동일):

| 테마 | 인상 | 설치(한 줄) |
|---|---|---|
| `theme` (기본 zinc) | 무채색·차분 | `bunx shadcn@latest add https://ui.ll3.kr/r/theme.json -y` |
| `theme-blue` | 파란 주색 + slate 중립 | `bunx shadcn@latest add https://ui.ll3.kr/r/theme-blue.json -y` |
| `theme-emerald` | 초록 주색 + zinc 중립 | `bunx shadcn@latest add https://ui.ll3.kr/r/theme-emerald.json -y` |
| `theme-amber` | 주황 주색 + stone 중립 | `bunx shadcn@latest add https://ui.ll3.kr/r/theme-amber.json -y` |

**재적용·교체** — 이미 토큰을 받은 프로젝트에서:

- **다른 프리셋으로 바꾸기**: 위 표에서 원하는 항목을 한 번 더 add하면 돼요. 기존 25개 값이 **그 자리에서 교체**돼요(이전 프리셋 값이 남지 않고, 블록이 늘어나지도 않아요 — 실증됨).
- **같은 프리셋 재실행**: 값을 고친 뒤 다시 add하면 최신 값으로 갱신돼요. 변경이 없으면 파일이 그대로 유지돼요(멱등 — 실증됨).

각 프리셋의 핵심 대비비(WCAG ≥4.5:1 검증)는 [토큰 카탈로그](../packages/unikit/docs/tokens.md)의 프리셋 절에서 기계 검증돼요.

### 4단계 — 사용해 보기

페이지에서 복사한 컴포넌트를 가져다 써 보세요. import 경로만 내 프로젝트 경로(`@/components/unikit/...`)로 바꾸면 UniKit UI 데모 앱과 똑같이 동작해요:

```tsx
// app/page.tsx
"use client";

import { Button } from "@/components/unikit/button";
import { Badge } from "@/components/unikit/badge";

export default function Home() {
  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <Button variant="default" size="default">기본 버튼</Button>
      <Button variant="outline" size="sm" className="mt-4">외곽선 버튼</Button>
      <Badge variant="secondary" className="mt-4">보조 배지</Badge>
    </main>
  );
}
```

설정이 잘 됐는지 확인하려면:

```bash
bun x tsc --noEmit
bun run build
```

둘 다 오류 없이 끝나면 성공이에요. `"use client"` 지시문이 페이지에 필요해요(컴포넌트가 ref·상태를 다루는 클라이언트 컴포넌트라서요).

## 다음 행동

- 컴포넌트별 Props·변형·`Text` 이중 지정 규칙은 [components.md](components.md)와 [웹 카탈로그](https://ui.ll3.kr/components)에서 확인하세요.
- shadcn 기준본과의 차이·미지원 범위는 [parity.md](parity.md), 스마트폰 실물 확인은 [expo-go.md](expo-go.md)를 보세요.
- 전체 문서 진입표는 [docs/README.md](README.md)에 모여 있어요.

### UniKit 제품군 · UniKit Engine 안내

기존 bare React Native 앱을 macOS·Linux에서 WebView 없이 실행하는 데스크톱 런타임은 별도의 독립 제품인 **UniKit Engine**([소개](https://unikit.ll3.kr/engine) · [문서](https://unikit.ll3.kr/docs?topic=engine))에서 다뤄요. UniKit UI 컴포넌트의 Engine 환경 호환성은 이 가이드에서 단정하거나 보장하지 않으므로 Engine 문서에서 별도로 확인하세요.
