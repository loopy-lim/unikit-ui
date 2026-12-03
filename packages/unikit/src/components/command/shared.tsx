import {
  Children,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Pressable,
  ScrollView,
  SearchIcon,
  Text,
  TextInput,
  View,
  type BridgeKeyEvent,
  type BridgePressableRef,
  type BridgeScrollViewRef,
  type BridgeTextRef,
  type BridgeTextInputRef,
  type BridgeViewRef,
  type PressableProps,
  type ScrollViewProps,
  type TextProps,
  type TextInputProps,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";

import { cn } from "../../lib/utils";
export type CommandItemMeta = {

  id: string;
  value: string;
  keywords?: string[];
  disabled: boolean;

  groupId?: string;
  onSelect?: (value: string) => void;
};

export type CommandContextValue = {
  filter: string;
  setFilter: (next: string) => void;
  tokens: string[];
  hasMatch: boolean;
  visibleGroups: Set<string>;

  registerItem: (meta: CommandItemMeta) => () => void;

  activeValue: string | null;
  select: (value: string | null) => void;

  handleKeyDown: (event: BridgeKeyEvent) => void;

  listId: string;

  version: number;
};

export const CommandContext = createContext<CommandContextValue | null>(null);

export function useCommandContext(component: string): CommandContextValue {
  const ctx = useContext(CommandContext);
  if (!ctx) {
    throw new Error(`<${component}>는 <Command> 안에서 사용해야 합니다.`);
  }
  return ctx;
}

export const CommandGroupContext = createContext<string | undefined>(undefined);

export const CommandDialogContext = createContext<{
  inDialog: boolean;
  showCloseButton: boolean;
} | null>(null);

export function filterTokens(filter: string, shouldFilter: boolean): string[] {
  return shouldFilter ? filter.toLowerCase().match(/\S+/g) ?? [] : [];
}

export function matchesFilter(
  tokens: string[],
  value: string,
  keywords?: string[],
): boolean {
  if (tokens.length === 0) return true;
  const haystack = [value, ...(keywords ?? [])].join(" ").toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

export function indexCommandItems(items: Iterable<CommandItemMeta>, tokens: string[]) {
  const visibleGroups = new Set<string>();
  const selectableItems: CommandItemMeta[] = [];
  const firstIndex = new Map<string, number>();
  let hasMatch = false;
  for (const item of items) {
    if (!matchesFilter(tokens, item.value, item.keywords)) continue;
    hasMatch = true;
    if (item.groupId !== undefined) visibleGroups.add(item.groupId);
    if (item.disabled) continue;
    if (!firstIndex.has(item.value)) firstIndex.set(item.value, selectableItems.length);
    selectableItems.push(item);
  }
  return { visibleGroups, selectableItems, firstIndex, hasMatch };
}

export function textValueOf(nodes: ReactNode): string {
  return Children.toArray(nodes)
    .filter((child): child is string => typeof child === "string")
    .join(" ")
    .trim();
}
