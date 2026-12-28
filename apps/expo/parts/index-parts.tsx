// UniKit UI Expo 쇼케이스 — 카탈로그 재구성(2026-11-10): 세로로 쭉 나열하던
// 단일 페이지를 RNR(react-native-reusables 쇼케이스) 관행인 "검색 가능한
// 목록 → 컴포넌트별 상세 화면" 구조로 바꿨다. 데모 본문은
// components/showcase/*-sections.tsx의 CatalogEntry로 옮겼고, 이 화면은
// 목록(카테고리 그룹 + 검색)만 담는다.
//
// - 컴포넌트 import는 오직 @unikit-bridge/ui, 프리미티브는
//   @unikit-bridge/ui/primitives(AC-1 단일 import 원칙 — react-native 직접
//   import 폐지, 이 화면 소스가 웹/Tauri 번들에서도 그대로 해석된다).
//   SafeArea/Toaster는 _layout이 담당.
// - 헤더 카피는 기존(02-design §1.2·§5)을 그대로 유지한다(문구 수정 금지).
import {
  memo,
  useCallback,
  useDeferredValue,
  useMemo,
  useState,
} from "react";
import { Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronRight, Search, SearchX } from "lucide-react-native";
import {
  Badge,
  Button,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Input,
  cn,
} from "@unikit-bridge/ui";
import { Image, Pressable, SectionList, Text, View } from "@unikit-bridge/ui/primitives";

import {
  CATALOG,
  CATEGORIES,
  type CatalogEntry,
} from "../components/showcase/catalog";
import { ThemeToggleButton } from "../components/theme-toggle";
import { useIconColors } from "../lib/token-colors";

export const brandMark = require("../assets/images/icon.png");

export type IndexedCatalogEntry = {
  entry: CatalogEntry;
  searchText: string;
};

export const INDEXED_CATALOG: IndexedCatalogEntry[] = CATALOG.map((entry) => ({
  entry,
  searchText: `${entry.title} ${entry.subtitle} ${entry.category}`.toLowerCase(),
}));

export const SAFE_AREA_STYLE = { flex: 1 } as const;
export const BRAND_IMAGE_STYLE = { width: 44, height: 44, borderRadius: 10 } as const;

/**
 * 카탈로그 항목 — 미니멀 인셋 리스트 행.
 * 바깥 테두리·모서리는 섹션 래퍼가 한 겹으로 그린다. 행마다 border-x를 주면
 * 행 이음새에서 세로선이 2px 끊겨 점선처럼 보이므로(에뮬 실측) 구분선만 담당한다.
 */
export const CatalogRow = memo(function CatalogRow({
  entry,
  showDivider,
  chevronColor,
}: {
  entry: CatalogEntry;
  showDivider: boolean;
  chevronColor: string;
}) {
  return (
    <Link href={`/component/${entry.slug}`} asChild>
      <Pressable
        className={cn(
          "flex-row items-center justify-between bg-card px-4 py-3 active:bg-muted/50 active:opacity-85",
          // /40은 라이트에서 대비가 너무 낮아 선이 끊긴 것처럼 보인다.
          showDivider && "border-b border-border/70",
        )}
        accessibilityLabel={`${entry.title} ${entry.subtitle} 데모 열기`}
      >
        <View className="flex-1 flex-row items-center gap-2 pr-2">
          <Text className="font-sans text-sm font-semibold tracking-tight text-foreground">
            {entry.title}
          </Text>
          <Text className="font-sans text-xs text-muted-foreground">
            {entry.subtitle}
          </Text>
        </View>
        <ChevronRight size={15} color={chevronColor} />
      </Pressable>
    </Link>
  );
});

/** 카테고리 묶음 — 단일 카드 테두리로 세로선을 연속 유지 */
export const CatalogSectionCard = memo(function CatalogSectionCard({
  entries,
  chevronColor,
}: {
  entries: readonly CatalogEntry[];
  chevronColor: string;
}) {
  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-card">
      {entries.map((entry, index) => (
        <CatalogRow
          key={entry.slug}
          entry={entry}
          showDivider={index < entries.length - 1}
          chevronColor={chevronColor}
        />
      ))}
    </View>
  );
});

export const CatalogListHeader = memo(function CatalogListHeader({
  query,
  onChangeQuery,
  mutedColor,
}: {
  query: string;
  onChangeQuery: (text: string) => void;
  mutedColor: string;
}) {
  return (
    <View className="pb-2">
      <View className="mb-5 flex-row items-center justify-between pt-4">
        <View className="min-w-0 flex-1 flex-row items-center gap-3 pr-2">
          <Image
            source={brandMark}
            accessibilityLabel="UniKit UI"
            className="size-11 rounded-[22%]"
            style={BRAND_IMAGE_STYLE}
          />
          <View className="min-w-0 flex-1">
            <Text className="font-sans text-2xl font-bold tracking-tight text-foreground">
              UniKit UI
            </Text>
            <Text className="mt-1 font-sans text-xs text-muted-foreground">
              React와 React Native에서 같은 컴포넌트, 같은 모습
            </Text>
          </View>
        </View>
        <ThemeToggleButton />
      </View>
      <View className="relative justify-center">
        <View className="absolute left-3.5 z-10 pointer-events-none">
          <Search size={15} color={mutedColor} />
        </View>
        <Input
          className="pl-9 h-10 rounded-xl bg-muted/40 border-border/40 text-sm"
          placeholder="컴포넌트 검색 (예: 버튼, dialog)"
          value={query}
          onChangeText={onChangeQuery}
          accessibilityLabel="컴포넌트 검색"
        />
      </View>
      {/** 데모 앱 진입 — 실제 앱 화면처럼 쓰는 구성(사이클 73) */}
      <Link href="/demo" asChild>
        <Pressable
          className="mt-4 flex-row items-center gap-3 rounded-2xl border border-border/60 bg-card p-4 active:bg-muted/50 active:opacity-85"
          accessibilityLabel="데모 앱 UniKit UI 도우미 열기"
        >
          <View className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
            <Text className="font-sans text-lg text-foreground">✦</Text>
          </View>
          <View className="min-w-0 flex-1 gap-0.5">
            <View className="flex-row items-center gap-2">
              <Text className="font-sans text-sm font-semibold tracking-tight text-foreground">
                데모 앱 — UniKit UI 도우미
              </Text>
              <Badge variant="outline" className="px-1.5 py-0 text-xs">
                새
              </Badge>
            </View>
            <Text
              className="font-sans text-xs text-muted-foreground"
              numberOfLines={1}
            >
              컴포넌트를 실제 앱 화면처럼 조합한 AI 어시스턴트 데모
            </Text>
          </View>
          <ChevronRight size={15} color={mutedColor} />
        </Pressable>
      </Link>
      <Link href="/a2ui" asChild>
        <Pressable
          accessibilityLabel="A2UI 프로필 설정 열기"
          className="mt-3 min-h-11 flex-row items-center justify-between rounded-2xl border border-border/60 bg-card px-4 py-3 active:bg-muted/50"
        >
          <Text className="font-sans text-sm font-semibold text-foreground">A2UI — 프로필 설정</Text>
          <ChevronRight size={15} color={mutedColor} />
        </Pressable>
      </Link>
    </View>
  );
});
