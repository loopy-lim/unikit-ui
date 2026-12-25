# AGENTS.md — 코딩 에이전트 기여 지침

UniKit UI 저장소에서 작업하는 코딩 에이전트(Claude Code 등)를 위한 지침이에요. 사람 기여자는 [README.md](README.md)와 [docs/components.md](docs/components.md)를, AI 도구용 라이브러리 요약은 [llms.txt](llms.txt)를 보세요.

## 저장소 구조

```text
unikit-ui/  (bun 워크스페이스: apps/*, packages/*, packages/unikit/editor-web-view)
├── apps/expo/                  # Expo 데모 앱(쇼케이스·블록, uniwind 엔진)
├── apps/web/                   # Next.js 데모 앱(랜딩 /, /components, /blocks, 레지스트리 /r/)
├── apps/desktop/               # Tauri 2 도그푸딩 앱(UniKit Markdown — tiptap 위지윅, tauri fs·dialog)
├── apps/mobile/                # Expo RN 도그푸딩 앱(UniKit Markdown — MarkdownEditor 진입점 소비, expo-file-system)
├── packages/unikit/            # @unikit-bridge/ui — 본체
│   ├── src/bridge/             # 브리지 — web.tsx(default 조건)·native.tsx(react-native 조건)·types.ts(공통 계약)
│   ├── src/components/         # 컴포넌트 62종(배럴 진입 대상 61종 + chart; shadcn 이식 61 + 자작 editor-toolbar)
│   ├── src/chart/              # 차트 렌더러(web.tsx·native.tsx·types.ts) — @unikit-bridge/ui/chart 진입점
│   ├── src/editor/             # 마크다운 에디터 엔진(web.tsx·native.tsx·types.ts·colors.ts·recovery.ts 복구 정책·stream.ts·flush-editor-input.ts) — @unikit-bridge/ui/editor 진입점(npm 전용, 배럴·registry 미등록)
│   ├── src/motion/             # Reanimated 4 모션 드라이버·CSS 모션 시트 컴파일 런타임 — @unikit-bridge/ui/motion 진입점(npm 전용)
│   ├── src/behaviors/          # 행동 훅 재노출(index.ts) + ui-sdk 계열 5종(ui-sdk·ui-sdk-dom·ui-sdk-renderer·ui-sdk-agent·ui-sdk-catalog + 가상 DOM 모듈) — @unikit-bridge/ui/behaviors* 진입점(npm 전용, 배럴·registry 미등록)
│   ├── src/a2ui/               # A2UI v1.0 렌더러 — @unikit-bridge/ui/a2ui, /a2ui/catalog-basic, /a2ui/demo, /a2ui/optional (npm 전용, 배럴·registry 미등록). 헤드리스 @a2ui/web_core 사용
│   ├── src/lib/overlay.tsx     # 통합 오버레이 훅(포털·백드롭·포커스 관리·앵커 위치 계산)
│   ├── src/lib/utils.ts        # cn(clsx + tailwind-merge)
│   ├── src/theme/              # tokens.ts(디자인 토큰 25종 단일 출처)·presets.ts·Provider(런타임 프리셋 전환)
│   ├── src/index.ts            # npm 배럴(chart·editor는 제외)
│   ├── tools/motion-css.cjs    # unikit-motion-css CLI(모션 CSS 사전 컴파일러)
│   ├── registry/ui/            # 소비자 복사용 소스 트리 — 본문은 src와 동일, import만 @/lib/utils 기준
│   ├── registry/lib/           # 소비자 복사용 라이브러리 사본(utils·overlay·menu-nav) — src/lib와 본문 동일
│   ├── registry.json           # shadcn 규격 레지스트리(71 아이템 = UI 62 + lib 3(utils·overlay·menu-nav) + theme 4 + style 2(animations·editor-prose))
│   ├── editor-web-view/        # 네이티브 WebView용 tiptap 단일 HTML 번들(vite-plugin-singlefile — 루트 bun run --filter @unikit-bridge/ui build:editor가 dist/index.html을 src/editor/editor-html.ts로 인라인)
│   ├── scripts/                # generate:design·audit:design·check:consumer·sync-editor-html·probe:ui-sdk
│   └── docs/                   # tokens.md(생성물, 직접 편집 금지)·motion-css.md
├── packages/a2ui/              # @unikit-bridge/a2ui — 비공개 공용 A2UI 화면 계약(React Web·NSH 공유)
├── experiments/                # 실험·검증 워크스페이스(nsh-settings·long-list·motion-css·starlight·ui-sdk-*)
├── patches/                    # bun 패치(expo-modules-jsi@58.0.22.patch — Xcode 26.0 빌드 대응)
├── shadcn-ref/                 # shadcn 원본 참조(이식 원본 — 수정 금지)
└── docs/                       # install.md·components.md·parity.md·roadmap-components.md·ui-sdk-catalog.md·expo-go.md·sdd/
```

- **브리지 분기 원칙**: 플랫폼 분기는 컴포넌트 코드가 아니라 패키지 exports 조건(`react-native` → native.tsx, `default` → web.tsx)이 담당해요. 컴포넌트·문서에서 `.web.tsx`·`Platform.select`를 쓰지 않아요.
- **두 트리 동기화**: `src/components/`와 `registry/ui/`는 본문이 같고 import 문만 달라요(`cn` 출처). 한쪽만 고치면 audit·소비 재현 검증에서 드러나요 — 항상 같이 고치고 `registry.json` 등록도 갱신해요.

## 검증 명령 (작업 후 반드시 실행)

```bash
bun install                        # 최초 1회 (패키지 매니저는 bun만 — pnpm 금지)
bun run typecheck                  # 워크스페이스 전체 tsc --noEmit (루트에서)
bun run test                       # 단위·계약 테스트 일괄 실행(packages/unikit·packages/a2ui·experiments/nsh-settings)
bun run audit:design               # 디자인 일관성 검사 12종(임의값 클래스·registry files 실재·WCAG 대비·네 앱 CSS 매핑·브리지 flex 방향·주석 금지·소스 500줄 상한 등)
bun run generate:design            # 토큰 변경 시에만: globals.css·registry theme·tokens.md 재생성
bun run test:visual                # 시각 회귀 + 렌더링 DOM 감사 — 컴포넌트 페이지 63종 스크린샷 비교와 넘침·클리핑·저대비·무너진 아이콘 감사를 CI와 동일한 Playwright 컨테이너에서 실행(도커·빌드 포함). 의도한 화면 변경은 cd apps/web && bun run test:visual:update로 베이스라인 재생성
```

- MCP 서버 `@unikit-bridge/mcp`: 이 저장소가 아닌 제품군 포털 저장소(`../unikit`의 `packages/mcp`)에 살아요(scriptca·rustra까지 아우르는 제품군 서버). 이 저장소의 llms.txt·registry.json·컴포넌트 소스를 고치면 포털에서 `bun run sync:data`로 동봉 데이터(src/data.ts 생성물)를 재생성해야 해요.

- 도그푸딩 앱(UniKit Markdown): 웹 UI 확인은 `cd apps/desktop && bun x vite preview` 후 브라우저. 데스크톱 패키징은 `cd apps/desktop && bun run tauri build`(Rust 필요).
- 에디터 번들 재생성: `packages/unikit`의 `bun run build:editor`(editor-web-view 빌드 → dist/index.html을 src/editor/editor-html.ts로 인라인 — 생성물이므로 직접 편집 금지). apps/mobile의 `build:editor`는 이 명령의 alias예요.
- 모바일 에뮬레이터 실행: `cd packages/unikit && bun run build:editor` 후 `cd apps/mobile`의 `cd android && ./gradlew assembleDebug -PreactNativeArchitectures=x86_64` → `adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk` → Metro `bun x expo start --dev-client` + `adb -s emulator-5554 reverse tcp:8081 tcp:8081`. 주의: 폰 등 여러 기기가 붙어 있으면 `expo run:android`의 ANDROID_SERIAL 지정이 gradle 설치를 못 막아 실제 기기에 설치될 수 있다(2026-11-14 학습) — 빌드와 설치를 분리해 실행한다. WebView(에디터) 영역 증거는 `adb -s emulator-5554 exec-out screencap -p`(정지)·`adb -s emulator-5554 shell screenrecord --time-limit N`(초당 프레임 — 첫 페인트·깜빡임 판정)로 찍는다 — 둘 다 WebView 서피스를 담는다(2026-11-30 검증, docs/sdd/102-implementation-evidence.md §3; `agent-device screenshot`은 담지 않았다). gradle은 `ANDROID_HOME`(또는 `apps/mobile/android/local.properties`의 `sdk.dir`)이 없으면 «SDK location not found»로 실패한다 — 환경변수로 준다.
- 120Hz 성능 측정: `emulator -avd unikit -vsync-rate 120` + `adb shell settings put system min_refresh_rate 120`·`peak_refresh_rate 120`(게스트 vsync 8.33ms — 끝나면 `settings delete`), `-gpu host`는 이 머신에서 두 번 죽으니 `swiftshader_indirect`로. 화면은 `apps/expo/app/perf.tsx`(딥링크 `unikitexpo://perf`, JS 멈춤 토글)·원리 검증 `perf-probe.tsx`. 측정은 `dumpsys gfxinfo reset` → `input swipe` → `dumpsys gfxinfo`(총 프레임) + `screenrecord` 타임스탬프(250ms 이상 정지). 기준 비교는 `git worktree add <path> HEAD`의 Metro를 같은 포트(8081)에서 번갈아 띄운다(dev client는 마지막 URL을 기억해 포트를 바꿔도 8081로 돌아온다). 절차·한계: docs/sdd/113-implementation-evidence.md §3(2026-12-01).

- iOS 빌드(Xcode 26.0): `patches/expo-modules-jsi@58.0.22.patch`가 `bun install`마다 적용돼요. `expo-modules-jsi`의 pod이 SwiftPM(`Package.swift`의 `swiftLanguageModes: [.v6]`)으로 xcframework를 빌드하는데, Xcode 26.0의 지역 격리 검사가 `JavaScriptObject.swift`의 `assumeIsolated` 클로저를 데이터 경쟁으로 판정해 빌드가 실패해요(Xcode 26.6 러너에서 돌린 CI는 패치 전 `apps/expo` 빌드가 통과했어요). 해석 버전이 바뀌면 bun은 경고 없이 패치를 건너뛰어요. 그때 `bun patch expo-modules-jsi` → `bun patch --commit 'node_modules/expo-modules-jsi'`로 패치를 다시 만들거나 업스트림 수정을 확인한 뒤 `patchedDependencies`에서 지워요. 근거는 docs/sdd/102-implementation-evidence.md §9.
- `audit:design`은 위반 1건이면 exit 1로 실패해요. 검사 (j)가 `packages/unikit`의 `src`·`editor-web-view/src`·`registry`·`test`에 있는 ts/tsx와 `editor-web-view/vite.config.ts`의 주석 0건을 강제해요. 생성물 `editor-html.ts`는 제외해요.
- 릴리스: 소비자 눈에 보이는 변경은 `packages/unikit/CHANGELOG.md`에 쌓아요(Keep a Changelog·한국어). 게시는 packages/unikit/package.json 버전 올리고 + CHANGELOG `[미게시]` 섹션을 버전·날짜로 확정해 커밋 → GitHub Release 태그(vX.Y.Z) 게시(publish.yml 참조).
- 웹 데모 빌드 확인: `cd apps/web && bun run build`(prebuild가 `public/r/*.json` 정적 생성 + `output: "export"`). 레지스트리 확인: `bun x next dev -p 3000` 후 `/r/registry.json`. Cloudflare Pages 배포는 `apps/web/DEPLOY.md`.

## 컴포넌트 이식 규칙 9조 (shadcn → UniKit UI, docs/sdd/42-design-plan.md §3)

shadcn 컴포넌트를 이식·수정할 때 지키는 공통 규칙이에요. 원본은 `shadcn-ref/ui/{이름}.tsx`:

1. **원본의 export 명을 유지**해요. (API 호환이 최우선 — `forwardRef` 노출도 유지, 61종 전부 적용)
2. **변형(cva)을 유지**해요 — variant·size 구성과 값은 그대로.
3. **토큰 클래스를 유지**해요 — 원본의 색·간격 토큰 클래스(bg-background 등)를 바꾸지 않아요.
4. **radix·외부 엔진을 제거**하고 열림·선택 상태는 React state + context로 직접 관리해요.
5. **`data-[state=…]`·`group`/`peer` 셀렉터는 조건부 클래스 전개**로 치환해요(네이티브에 data 속성·셀렉터가 없어요).
6. **전경색은 내부 Text에 이중 지정**해요 — 배경·테두리는 컨테이너(View/Pressable), 글자색은 내부 Text. RN에서는 컨테이너 글자색이 자식으로 상속되지 않아요.
7. **웹 전용 효과는 `web:` 접두 클래스**로만 넣어요(호버 등). 단, 루프 애니메이션(회전·펄스)은 `web:animate-*` 클래스와 함께 브리지 `LoopRotate`/`LoopPulse` 프리미티브로 감싸 네이티브에서도 RN Animated(UI 스레드)로 구동해요.
8. **children에 문자열을 권장하는 곳은 [docs/components.md](docs/components.md) 표에 병기**해요(내부 Text 래핑이 있는 경우 — 신규 이식·변경 시 표에 반영, 표 미기재 항목은 소스 구조가 근거).
9. **포팅 판단(원본 대비 차이·이유·미지원 로드맵)은 커밋 메시지·[docs/sdd](docs/sdd)·[docs/roadmap-components.md](docs/roadmap-components.md)에 기록**해요 — 소스에는 주석을 남기지 않아요.

보조 규칙(같은 맥락에서 확립):

- **임의값 클래스 금지** — `w-[340px]`·`max-w-[calc(...)]` 등 `[...]` 값은 audit (c) 실패. 동적 값은 `style` prop(동적 style 계약)으로.
- **주석 금지** — 위 검사 (j) 대상 파일과 `editor-web-view/index.html`에는 주석을 쓰지 않아요. 코드의 의미는 이름·타입·구조로 표현하고, 설계 근거는 docs/sdd와 커밋 메시지로 남겨요.
- **`dark:` 변형 금지** — 다크 모드는 토큰 값 전환으로만(사이클 40 이식분부터 전면 제거 관행).
- **아이콘은 lucide（브리지 경유）** — 컴포넌트는 `@unikit-bridge/ui/primitives`의 `*Icon`만 써요. 웹은 `lucide-react`, 네이티브는 `lucide-react-native`를 브리지가 감싸요. 컴포넌트·registry에서 lucide를 직접 import하지 않아요.
- **새 의존·peer는 최소화** — registry `dependencies`는 실제 import하는 것만, 선택 연동은 `peerDependencies`(form→react-hook-form, chart→react-native-svg, 아이콘→lucide-react / lucide-react-native).

## 컴포넌트 추가 절차 (요약)

1. `src/components/<이름>.tsx` 작성(브리지 프리미티브 + className + cva + cn) → `src/index.ts` export 추가.
2. `registry/ui/<이름>.tsx`에 복사(import만 `@/lib/utils` 기준으로 치환).
3. `registry.json`에 등록(name·type·registryDependencies·dependencies·files) — `scripts/audit-design.ts`의 대상 목록도 갱신.
4. 토큰 건드렸으면 `bun run generate:design` → `bun run typecheck` + `bun run audit:design`.

기여 요약은 [README.md](README.md) «기여» 절, 소비자 설치는 [docs/install.md](docs/install.md)를 보세요.

## 금지 사항

- **pnpm(및 bun 외 패키지 매니저) 사용 금지** — 이 저장소는 bun 워크스페이스예요.
- **임의 커밋·푸시 금지** — 커밋은 사용자가 요청할 때만. 커밋 메시지는 한국어 Conventional Commits, attribution(Co-Authored-By 등) 금지.
- **생성물 직접 편집 금지** — `apps/web/app/globals.css` 토큰 블록·`registry.json` theme 항목·`packages/unikit/docs/tokens.md`은 `generate:design`의 산출물이에요.
- **`shadcn-ref/` 수정 금지** — 이식 판단의 기준 원본이에요.
- **지어낸 수치·구성 금지** — 컴포넌트 수·이름·의존성은 `ls`·`registry.json`·소스로 확인한 사실만 문서·보고에 써요.

## 문서 지침

- 문서는 한국어가 기본이에요. 예외: 루트 [README.md](README.md)(영어 우선, 한국어는 [README.ko.md](README.ko.md))·[packages/unikit/README.md](packages/unikit/README.md)(영어)·[docs/install.en.md](docs/install.en.md). 한국어 문체는 해요체 설명체를 따라요.
- 기존 문서를 고칠 때는 내용을 지우지 말고 병합해요(보존 원칙). 수치·날짜는 저장소에서 재검증 후 기입해요.
- 컴포넌트 수·상태 표기의 기준: `src/components`(62종)·`registry/ui`(62종)·`registry.json`(71 아이템 = UI 62 + lib 3(utils·overlay·menu-nav) + theme 4 + style 2(animations·editor-prose)). 미지원 기능은 [docs/roadmap-components.md](docs/roadmap-components.md)(구 머리 주석 "로드맵"의 집성)과 docs/sdd가 근거예요(2026-11-28 주석 소거 이전 커밋 히스토리에 원본 기록이 남아 있어요).
- 사람용 설치·소비 상세는 [docs/install.md](docs/install.md), 루트 [README.md](README.md)(영)·[README.ko.md](README.ko.md)(한)는 빠른 시작·요약만 담아요.
