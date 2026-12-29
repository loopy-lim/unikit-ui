"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { Blocks, Component, Moon, Palette, Sun } from "lucide-react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@unikit-bridge/ui";
import { Text, View } from "@unikit-bridge/ui/primitives";

import { CATEGORY_LABEL, catalog } from "./catalog";
import { PRESET_META, useSiteTheme, type SiteThemePreset } from "../site/site-theme";

const BLOCK_ITEMS = [
  { href: "/docs", label: "문서 · 설치 가이드", keywords: ["docs", "install", "guide", "setup", "문서", "설치"] },
  { href: "/docs#setup", label: "스타일 · 25종 토큰 설정", keywords: ["css", "theme", "tokens", "tailwind", "uniwind", "토큰"] },
  { href: "/docs#parity", label: "호환 범위와 검증 기준", keywords: ["parity", "shadcn", "compatibility", "호환"] },
  { href: "/components", label: "전체 컴포넌트 목록", keywords: ["components", "catalog"] },
  { href: "/blocks", label: "Blocks 목록", keywords: ["blocks", "templates"] },
  { href: "/blocks/assistant", label: "AI 어시스턴트 블록", keywords: ["assistant", "chat", "ai"] },
  { href: "/blocks/login", label: "로그인 블록", keywords: ["login", "auth"] },
  { href: "/blocks/dashboard", label: "대시보드 블록", keywords: ["dashboard", "chart", "sidebar"] },
  { href: "/a2ui", label: "A2UI 렌더러 데모", keywords: ["a2ui", "agent", "renderer"] },
] as const;

export default function CommandSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="UniKit UI 빠른 탐색" className="max-w-lg">
      <SearchItems onOpenChange={onOpenChange} />
    </CommandDialog>
  );
}

function SearchItems({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const { colorScheme, setColorScheme, setPreset } = useSiteTheme();

  const navigate = useCallback(
    (href: string) => {
      onOpenChange(false);
      router.push(href);
    },
    [onOpenChange, router],
  );

  return (
    <Command className="h-auto">
        <CommandInput
          autoFocus
          placeholder="컴포넌트, 블록, 테마 검색..."
        />
        <CommandList className="max-h-80">
          <CommandEmpty>일치하는 결과가 없어요.</CommandEmpty>
          <CommandGroup heading="페이지 · 블록">
            {BLOCK_ITEMS.map((entry) => (
              <CommandItem
                key={entry.href}
                value={entry.label}
                keywords={[...entry.keywords]}
                onSelect={() => navigate(entry.href)}
              >
                <Blocks className="size-4 text-muted-foreground" />
                <Text className="flex-1 font-sans text-sm text-popover-foreground">
                  {entry.label}
                </Text>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading={`컴포넌트 (${catalog.length})`}>
            {catalog.map((item) => (
              <CommandItem
                key={item.name}
                value={`${item.title} ${item.name}`}
                keywords={[
                  item.name,
                  item.description,
                  CATEGORY_LABEL[item.category],
                ]}
                onSelect={() => navigate(`/components/${item.name}`)}
              >
                <Component className="size-4 text-muted-foreground" />
                <View className="min-w-0 flex-1 flex-row items-center gap-2">
                  <Text className="font-sans text-sm font-medium text-popover-foreground">
                    {item.title}
                  </Text>
                  <Text className="truncate font-sans text-xs text-muted-foreground">
                    {item.description}
                  </Text>
                </View>
                <CommandShortcut>{CATEGORY_LABEL[item.category]}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="테마">
            <CommandItem
              value="라이트 모드 전환 Light"
              onSelect={() => {
                setColorScheme("light");
                onOpenChange(false);
              }}
            >
              <Sun className="size-4 text-muted-foreground" />
              <Text className="flex-1 font-sans text-sm text-popover-foreground">
                라이트 모드
              </Text>
              {colorScheme === "light" ? (
                <CommandShortcut>사용 중</CommandShortcut>
              ) : null}
            </CommandItem>
            <CommandItem
              value="다크 모드 전환 Dark"
              onSelect={() => {
                setColorScheme("dark");
                onOpenChange(false);
              }}
            >
              <Moon className="size-4 text-muted-foreground" />
              <Text className="flex-1 font-sans text-sm text-popover-foreground">
                다크 모드
              </Text>
              {colorScheme === "dark" ? (
                <CommandShortcut>사용 중</CommandShortcut>
              ) : null}
            </CommandItem>
            {(Object.keys(PRESET_META) as SiteThemePreset[]).map((key) => (
              <CommandItem
                key={key}
                value={`프리셋 테마 ${PRESET_META[key].label}`}
                keywords={["theme", "preset", key]}
                onSelect={() => {
                  setPreset(key);
                  onOpenChange(false);
                }}
              >
                <Palette className="size-4 text-muted-foreground" />
                <Text className="flex-1 font-sans text-sm text-popover-foreground">
                  {PRESET_META[key].label} 프리셋 적용
                </Text>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
    </Command>
  );
}
