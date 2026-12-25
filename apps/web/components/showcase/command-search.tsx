"use client";

import { Search } from "lucide-react";
import { Kbd, KbdGroup } from "@unikit-bridge/ui";
import { useSiteTheme } from "../site/site-theme";

export function CommandSearchTrigger({ compact = false }: { compact?: boolean }) {
  const { setCommandOpen } = useSiteTheme();

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        aria-label="검색 열기 (단축키 Command+K)"
        className="site-focusable flex size-9 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <Search className="size-4" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setCommandOpen(true)}
      aria-label="문서 검색 열기 (단축키 Command+K)"
      className="site-focusable flex h-8 items-center gap-2 rounded-md border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      <Search className="size-3.5 shrink-0" />
      <span className="hidden sm:inline">컴포넌트 검색...</span>
      <KbdGroup className="hidden md:flex">
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
    </button>
  );
}
