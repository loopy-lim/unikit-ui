"use client";
/**
 * 쇼케이스 문서 셸 — 헤더·목차(md+ 사이드바 / 모바일 드로어)·Preview 스테이지.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { memo, useEffect, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import {
  Button,
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  cn,
  useUnikitTheme,
} from "@unikit-bridge/ui";
import { Text, View } from "@unikit-bridge/ui/primitives";

import { SiteBrand } from "../site/brand";
import { ThemeCustomizer } from "../site/site-theme";
import { catalogByCategory } from "./catalog";
import { CommandSearchTrigger } from "./command-search";

import {
  CATALOG_GROUPS,
  DocsMain,
  DocsHeader,
  DocsMobileNav,
  DocsNavGroups,
  DocsSidebar,
} from "./docs-nav";

export function DocsProviders({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function DocsShell({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <View className="site-docs-canvas">
      <DocsHeader>
        <DocsMobileNav open={navOpen} onOpenChange={setNavOpen} />
      </DocsHeader>
      <View className="mx-auto flex w-full max-w-7xl flex-col px-4 sm:px-6 md:flex-row lg:px-8">
        <DocsSidebar />
        <DocsMain>{children}</DocsMain>
      </View>
    </View>
  );
}

export function PreviewFrame({
  children,
  align = "center",
}: {
  children: ReactNode;
  align?: "center" | "start";
}) {
  return (
    <View
      className={
        align === "start"
          ? "site-preview-stage flex min-h-44 items-start justify-start rounded-xl border border-border p-6 sm:p-8"
          : "site-preview-stage flex min-h-44 items-center justify-center rounded-xl border border-border p-6 sm:p-8"
      }
    >
      <View
        className={
          align === "start"
            ? "flex w-full max-w-xl flex-col items-stretch"
            : "flex w-full max-w-xl flex-col items-center"
        }
      >
        {children}
      </View>
    </View>
  );
}

/** shadcn Examples / Seed 변형 섹션 — 제목 + Preview */
export function ExampleBlock({
  title,
  description,
  children,
  align = "center",
}: {
  title: string;
  description?: string;
  children: ReactNode;
  align?: "center" | "start";
}) {
  return (
    <View className="space-y-3">
      <View className="space-y-1">
        <Text className="font-sans text-lg font-semibold tracking-tight text-foreground">
          {title}
        </Text>
        {description ? (
          <Text className="font-sans text-sm leading-6 text-muted-foreground">
            {description}
          </Text>
        ) : null}
      </View>
      <PreviewFrame align={align}>{children}</PreviewFrame>
    </View>
  );
}

export function CodeBlock({
  code,
  label = "Usage",
}: {
  code: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
      setFailed(true);
      window.setTimeout(() => setFailed(false), 1500);
    }
  }

  return (
    <View className="relative overflow-hidden rounded-xl border border-border bg-background">
      <View className="flex flex-row items-center justify-between border-b border-border/80 px-4 py-2">
        <Text className="font-sans text-xs font-medium text-muted-foreground">{label}</Text>
        <Button variant="ghost" size="sm" onPress={copy}>
          {failed ? "복사 실패" : copied ? "복사됨" : "복사"}
        </Button>
      </View>
      <pre className="site-mono overflow-x-auto bg-muted/30 p-4 sm:p-5 text-[13px] leading-6 text-foreground">
        <code>{code}</code>
      </pre>
    </View>
  );
}

type PackageManager = "bun" | "npm" | "pnpm";

export function InstallSnippet({
  name,
  install = "registry",
}: {
  name: string;
  /** "npm" — 레지스트리 복사가 아닌 패키지 설치로 얻는 진입점(editor). */
  install?: "registry" | "npm";
}) {
  const [pm, setPm] = useState<PackageManager>("bun");
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const runner =
    pm === "bun" ? "bunx --bun" : pm === "pnpm" ? "pnpm dlx" : "npx";
  // npm 전용 진입점 — 엔진 번들(WebView용 단일 HTML)은 소스 복사로 배포할 수
  // 없어 패키지 설치로만 얻는다. 웹용 peer(@tiptap/*)를 함께 적는다.
  const cmd =
    install === "npm"
      ? `${pm === "bun" ? "bun add" : pm === "pnpm" ? "pnpm add" : "npm install"} @unikit-bridge/ui @tiptap/react @tiptap/starter-kit @tiptap/markdown @tiptap/extensions @tiptap/pm`
      : `${runner} shadcn@latest add https://ui.ll3.kr/r/${name}.json -y`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(cmd);
      setFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
      setFailed(true);
      window.setTimeout(() => setFailed(false), 1500);
    }
  }

  return (
    <section id="installation" className="scroll-mt-24 space-y-3">
      <Text className="font-sans text-base font-semibold tracking-tight text-foreground">
        Installation
      </Text>
      <View className="relative overflow-hidden rounded-xl border border-border bg-background">
        <View className="flex flex-row items-center justify-between border-b border-border/80 px-3 py-2">
          <View className="flex flex-row items-center gap-1">
            {(["bun", "npm", "pnpm"] as const).map((item) => {
              const active = pm === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPm(item)}
                  className={
                    active
                      ? "site-focusable rounded-md bg-muted px-2.5 py-1 font-sans text-xs font-medium text-foreground"
                      : "site-focusable rounded-md px-2.5 py-1 font-sans text-xs text-muted-foreground transition-colors hover:text-foreground"
                  }
                >
                  {item}
                </button>
              );
            })}
          </View>
          <Button variant="ghost" size="sm" onPress={copy}>
            {failed ? "복사 실패" : copied ? "복사됨" : "복사"}
          </Button>
        </View>
        <pre className="site-mono overflow-x-auto bg-muted/30 p-4 sm:p-5 text-[13px] leading-6 text-foreground">
          <code>{cmd}</code>
        </pre>
      </View>
      {install === "npm" ? (
        <Text className="font-sans text-xs leading-5 text-muted-foreground">
          React Native에서는 선택 peer react-native-webview를 추가로 설치해요. 사용은
          `import &#123; MarkdownEditor &#125; from "@unikit-bridge/ui/editor"`.
        </Text>
      ) : null}
    </section>
  );
}

/** Seed식 미리보기 카드 — 탭이 카드 안에 있음 */
export function DemoPanel({
  tab,
  onChange,
  preview,
  code,
  align = "center",
}: {
  tab: "preview" | "code";
  onChange: (next: "preview" | "code") => void;
  preview: ReactNode;
  code: string;
  align?: "center" | "start";
}) {
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <View className="overflow-hidden rounded-xl border border-border bg-background">
      <View className="flex flex-row items-center justify-between gap-2 border-b border-border bg-muted/20 px-3 py-2">
        <View className="flex flex-row gap-1">
          {(
            [
              ["preview", "미리보기"],
              ["code", "코드"],
            ] as const
          ).map(([id, label]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                className={
                  active
                    ? "site-focusable rounded-md bg-background px-3 py-1.5 font-sans text-xs font-medium text-foreground"
                    : "site-focusable rounded-md px-3 py-1.5 font-sans text-xs text-muted-foreground transition-colors hover:text-foreground"
                }
              >
                {label}
              </button>
            );
          })}
        </View>
        <Button variant="ghost" size="sm" onPress={copyCode}>
          {copied ? "복사됨" : "코드 복사"}
        </Button>
      </View>
      {tab === "preview" ? (
        <View
          className={
            align === "start"
              ? "site-preview-stage flex min-h-44 items-start justify-start p-6 sm:p-8"
              : "site-preview-stage flex min-h-44 items-center justify-center p-6 sm:p-8"
          }
        >
          <View
            className={
              align === "start"
                ? "flex w-full max-w-xl flex-col items-stretch"
                : "flex w-full max-w-xl flex-col items-center"
            }
          >
            {preview}
          </View>
        </View>
      ) : (
        <pre className="site-mono overflow-x-auto bg-muted/30 p-4 sm:p-5 text-[13px] leading-6 text-foreground">
          <code>{code}</code>
        </pre>
      )}
    </View>
  );
}

export function DocsTabs({
  tab,
  onChange,
}: {
  tab: "preview" | "code";
  onChange: (next: "preview" | "code") => void;
}) {
  return (
    <View className="flex flex-row gap-6 border-b border-border">
      {(
        [
          ["preview", "Preview"],
          ["code", "Code"],
        ] as const
      ).map(([id, label]) => {
        const active = tab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={
              active
                ? "site-focusable -mb-px border-b-2 border-foreground pb-2.5 font-sans text-sm font-medium text-foreground"
                : "site-focusable -mb-px border-b-2 border-transparent pb-2.5 font-sans text-sm text-muted-foreground transition-colors hover:text-foreground"
            }
          >
            {label}
          </button>
        );
      })}
    </View>
  );
}

