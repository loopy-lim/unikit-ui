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
  shouldFilter: boolean;

  items: CommandItemMeta[];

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

export function matchesFilter(
  filter: string,
  shouldFilter: boolean,
  value: string,
  keywords?: string[],
): boolean {
  if (!shouldFilter) return true;
  const tokens = filter.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = [value, ...(keywords ?? [])].join(" ").toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

export function textValueOf(nodes: ReactNode): string {
  return Children.toArray(nodes)
    .filter((child): child is string => typeof child === "string")
    .join(" ")
    .trim();
}
