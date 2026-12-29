"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Moon, Sun } from "lucide-react";
import {
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useUnikitTheme,
} from "@unikit-bridge/ui";
import { FamilyHeader } from "./family-header";
import { SiteBrand } from "./brand";
import {
  PRESET_META,
  ThemeCustomizer,
  useSiteTheme,
  type SiteThemePreset,
} from "./site-theme";
import {
  SiteFooter,
  UNIKIT_ENGINE_DOCS_URL,
  UNIKIT_ENGINE_URL,
  UNIKIT_GITHUB_URL,
} from "./site-footer";
import {
  DocsCode,
  DocsReferenceSections,
  SECTION_LINKS,
  addCmd,
  dlxCmd,
  type Pm,
} from "./docs-sections";
import { CommandSearchTrigger } from "../showcase/command-search";
import "./family.css";
import "./landing.css";
import "./docs-hub.css";

const CSS_SNIPPET = `@custom-variant dark (&:where(.dark, .dark *));
@custom-variant web (&:where(:root, :root *));
@source '../node_modules/@unikit-bridge/ui/src';`;

const NEXT_CONFIG_SNIPPET = `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@unikit-bridge/ui"],
};

export default nextConfig;`;

export function DocsHub() {
  const { colorScheme, toggleColorScheme } = useUnikitTheme();
  const { preset, setPreset } = useSiteTheme();
  const [pm, setPm] = useState<Pm>("bun");

  const usageSnippet = `"use client";

import { UnikitThemeProvider, Button, Card, CardContent } from "@unikit-bridge/ui/core";

export default function Home() {
  return (
    <UnikitThemeProvider defaultColorScheme="light" defaultPreset="${preset}">
      <Card>
        <CardContent className="gap-2">
          <Button variant="default">기본 버튼</Button>
          <Button variant="outline" size="sm">외곽선 버튼</Button>
        </CardContent>
      </Card>
    </UnikitThemeProvider>
  );
}`;

  return (
    <div className="docs-hub">
      <FamilyHeader
        brand={<SiteBrand />}
        links={[
          { href: "/docs", label: "문서", active: true },
          { href: "/components", label: "컴포넌트" },
          { href: "/blocks", label: "화면 블록" },
          { href: "/a2ui", label: "A2UI" },
          { href: UNIKIT_ENGINE_URL, label: "Engine", external: true },
        ]}
        github={UNIKIT_GITHUB_URL}
        mobileTools={<ThemeCustomizer />}
      >
        <CommandSearchTrigger />
        <div className="desktop-tool">
          <ThemeCustomizer />
        </div>
        <Button
          variant="ghost"
          size="icon"
          onPress={toggleColorScheme}
          accessibilityLabel="색 테마 전환"
          className="site-focusable"
        >
          {colorScheme === "light" ? (
            <Moon size={17} aria-hidden />
          ) : (
            <Sun size={17} aria-hidden />
          )}
        </Button>
      </FamilyHeader>

      <main id="main-content" tabIndex={-1} className="ui-container">
        <nav
          aria-label="문서 빠른 이동"
          className="docs-mobile-jump site-scrollbar-none"
        >
          {SECTION_LINKS.map((item) => (
            <a key={item.href} href={item.href} className="site-focusable">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="docs-layout">
          <aside className="docs-aside" aria-label="문서 목차">
            <div className="docs-aside-group">
              <p className="docs-aside-title">작업별 문서</p>
              <ul className="docs-aside-list">
                {SECTION_LINKS.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="site-focusable">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="docs-aside-group">
              <p className="docs-aside-title">라이브 탐색</p>
              <ul className="docs-aside-list">
                <li>
                  <Link href="/components" className="site-focusable">
                    컴포넌트 62종
                  </Link>
                </li>
                <li>
                  <Link href="/blocks" className="site-focusable">
                    화면 블록 3종
                  </Link>
                </li>
                <li>
                  <Link href="/a2ui" className="site-focusable">
                    A2UI 렌더러
                  </Link>
                </li>
                <li>
                  <a
                    href="/r/registry.json"
                    target="_blank"
                    rel="noreferrer"
                    className="site-focusable"
                  >
                    <span>registry.json</span>
                    <ArrowUpRight size={13} aria-hidden />
                  </a>
                </li>
              </ul>
            </div>
            <div className="docs-aside-group">
              <p className="docs-aside-title">UniKit 제품군</p>
              <ul className="docs-aside-list">
                <li>
                  <a
                    href={UNIKIT_ENGINE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="site-focusable"
                  >
                    <span>UniKit Engine</span>
                    <ArrowUpRight size={13} aria-hidden />
                  </a>
                </li>
                <li>
                  <a
                    href={UNIKIT_ENGINE_DOCS_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="site-focusable"
                  >
                    <span>Engine 문서</span>
                    <ArrowUpRight size={13} aria-hidden />
                  </a>
                </li>
              </ul>
            </div>
          </aside>

          <div className="docs-content">
            <section id="start" className="docs-hero-header">
              <p className="ui-band-kicker site-mono">DOCUMENTATION</p>
              <h1>UniKit UI 시작과 설치 가이드</h1>
              <p>
                React(웹)와 React Native에서 같은 import와 25종 디자인 토큰을 쓰는
                방법을 작업 순서대로 정리했어요. 아래에서 현재 상황에 맞는 경로를
                고르세요.
              </p>

              <div className="task-grid">
                <div className="task-cell">
                  <span className="task-index site-mono">경로 01</span>
                  <h3>npm으로 바로 설치하기</h3>
                  <p>
                    62종 컴포넌트·차트·에디터·모션·A2UI를 한 번에 쓰려면 패키지로
                    설치하는 편이 가장 빨라요.
                  </p>
                  <div className="task-actions">
                    <a href="#install" className="task-action site-focusable">
                      npm 설치 명령 <ArrowRight size={14} aria-hidden />
                    </a>
                  </div>
                </div>
                <div className="task-cell">
                  <span className="task-index site-mono">경로 02</span>
                  <h3>shadcn CLI로 소스 소유하기</h3>
                  <p>
                    컴포넌트 코드를 내 프로젝트 <code>components/unikit/</code>에 복사해
                    직접 고치고 싶을 때 선택해요.
                  </p>
                  <div className="task-actions">
                    <a href="#install" className="task-action site-focusable">
                      CLI 복사 절차 <ArrowRight size={14} aria-hidden />
                    </a>
                  </div>
                </div>
                <div className="task-cell">
                  <span className="task-index site-mono">경로 03</span>
                  <h3>컴포넌트 API·미리보기 찾기</h3>
                  <p>
                    카테고리별 라이브 미리보기와 코드, 레지스트리 JSON을 확인하고 바로
                    복사할 수 있어요.
                  </p>
                  <div className="task-actions">
                    <Link href="/components" className="task-action site-focusable">
                      컴포넌트 62종 <ArrowRight size={14} aria-hidden />
                    </Link>
                    <Link href="/blocks" className="task-action site-focusable">
                      화면 블록 <ArrowRight size={14} aria-hidden />
                    </Link>
                  </div>
                </div>
                <div className="task-cell">
                  <span className="task-index site-mono">경로 04</span>
                  <h3>호환 범위·플랫폼 차이 확인</h3>
                  <p>
                    shadcn new-york-v4 기준본 61종과의 차이, 대체 동작, Expo Go 실물
                    검증 절차를 확인해요.
                  </p>
                  <div className="task-actions">
                    <a href="#parity" className="task-action site-focusable">
                      호환·검증 기준 <ArrowRight size={14} aria-hidden />
                    </a>
                  </div>
                </div>
              </div>
            </section>

            <section id="install">
              <div className="docs-pm-bar">
                <div>
                  <h2 className="docs-section-title">설치 방법 선택</h2>
                  <p className="docs-section-lead" style={{ marginBottom: 0 }}>
                    React 19(웹) · React Native 0.81+(네이티브) 기준이에요. 패키지 매니저를
                    고르면 아래 명령이 함께 바뀌어요.
                  </p>
                </div>
                <div className="docs-pm-group" role="group" aria-label="패키지 매니저">
                  {(["bun", "npm", "pnpm"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={pm === item}
                      onClick={() => setPm(item)}
                      className="docs-pm-btn site-mono site-focusable"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <Tabs defaultValue="npm">
                <TabsList>
                  <TabsTrigger value="npm">방법 1 · npm 설치</TabsTrigger>
                  <TabsTrigger value="shadcn">방법 2 · shadcn CLI 복사</TabsTrigger>
                </TabsList>
                <TabsContent value="npm">
                  <div className="docs-stack">
                    <DocsCode
                      label="필수 패키지 설치"
                      code={addCmd(
                        pm,
                        "@unikit-bridge/ui class-variance-authority clsx tailwind-merge",
                      )}
                    />
                    <DocsCode
                      label="아이콘 peer (플랫폼에 맞는 한쪽)"
                      code={`# 웹\n${addCmd(pm, "lucide-react")}\n\n# React Native (Expo 등)\n${addCmd(pm, "lucide-react-native")}`}
                    />
                    <DocsCode
                      label="25종 디자인 토큰 주입"
                      code={dlxCmd(
                        pm,
                        "shadcn@latest add https://ui.ll3.kr/r/theme.json -y",
                      )}
                    />
                  </div>
                </TabsContent>
                <TabsContent value="shadcn">
                  <div className="docs-stack">
                    <DocsCode
                      label="1단계 · Next.js + shadcn 초기화"
                      code={`${dlxCmd(pm, 'create-next-app@latest my-unikit-app --ts --tailwind --app --import-alias "@/*" --yes')}\ncd my-unikit-app\n${dlxCmd(pm, "shadcn@latest init -b base -p nova -y")}`}
                    />
                    <DocsCode
                      label="2단계 · 컴포넌트 소스 복사 (components/unikit/)"
                      code={dlxCmd(
                        pm,
                        "shadcn@latest add https://ui.ll3.kr/r/button.json https://ui.ll3.kr/r/card.json https://ui.ll3.kr/r/theme.json -y",
                      )}
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </section>

            <section id="setup">
              <h2 className="docs-section-title">스타일·토큰·프리셋 설정</h2>
              <p className="docs-section-lead">
                컴포넌트 브리지가 플랫폼별 프리미티브로 렌더링되도록 앱 스타일 엔진을
                연결해요. 이 단계를 빠뜨리는 것이 빌드 실패의 가장 흔한 원인이에요.
              </p>

              <div className="docs-two-col">
                <div className="docs-box">
                  <h3>웹 (Next.js · Tailwind CSS v4)</h3>
                  <p>
                    <code>app/globals.css</code>에 <code>web:</code> 변형과 패키지 소스
                    스캔 경로를 넣고, <code>next.config.ts</code>에서 패키지를
                    트랜스파일해요.
                  </p>
                  <DocsCode label="app/globals.css" code={CSS_SNIPPET} />
                  <DocsCode label="next.config.ts" code={NEXT_CONFIG_SNIPPET} />
                </div>

                <div className="docs-box">
                  <h3>네이티브 (Expo · uniwind)</h3>
                  <p>
                    <code>uniwind</code>, <code>react-native</code>,{" "}
                    <code>react-strict-dom@0.0.55</code>를 설치하고 Metro(
                    <code>withUniwindConfig</code>)와 전역 CSS(<code>cssEntryFile</code>)를
                    연결해요. 실제 구성은 저장소의 <code>apps/expo/metro.config.js</code>와{" "}
                    <code>apps/expo/global.css</code>에 있어요.
                  </p>
                  <DocsCode
                    label="Expo 필수 의존"
                    code={addCmd(pm, "uniwind react-native react-strict-dom@0.0.55")}
                  />
                  <h3>런타임 컬러 프리셋 체험</h3>
                  <p>버튼을 눌러 지금 이 문서 화면에 프리셋을 바로 적용해 보세요.</p>
                  <div className="docs-preset-row">
                    {(Object.keys(PRESET_META) as SiteThemePreset[]).map((key) => {
                      const meta = PRESET_META[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={preset === key}
                          onClick={() => setPreset(key)}
                          className="docs-preset-btn site-focusable"
                        >
                          <span
                            aria-hidden
                            className="docs-preset-dot"
                            style={{ backgroundColor: `hsl(${meta.swatchHsl})` }}
                          />
                          <span>{meta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: "1.25rem" }}>
                <DocsCode label="최소 사용 예제 (app/page.tsx)" code={usageSnippet} />
              </div>
            </section>

            <DocsReferenceSections />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
