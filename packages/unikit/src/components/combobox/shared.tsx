import {
  Children,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  Pressable,
  Text,
  View,
  XIcon,
  type BridgePressableRef,
  type BridgeScrollViewRef,
  type BridgeTextRef,
  type BridgeTextInputRef,
  type BridgeViewRef,
  type PressableProps,
  type TextProps,
  type TextInputProps,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  type CommandGroupProps,
  type CommandListProps,
} from "../command";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import type { OverlayAlign, OverlayPlacement } from "../../lib/overlay";
import { cn } from "../../lib/utils";
export function wrapTextChildren(children: ReactNode, textClassName: string) {
  return Children.map(children, (child) =>
    typeof child === "string" || typeof child === "number" ? (
      <Text className={textClassName}>{child}</Text>
    ) : (
      child
    ),
  );
}

export function textValueOf(nodes: ReactNode): string {
  return Children.toArray(nodes)
    .filter((child): child is string => typeof child === "string")
    .join(" ")
    .trim();
}

export const TRIGGER_RESET_CLASSES = "web:outline-none";

export type ComboboxContextValue = {
  multiple: boolean;

  value: string | null;

  values: string[];

  commitItem: (value: string) => void;

  removeValue: (value: string) => void;

  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;

  registerItem: (value: string, label: string) => void;

  labels: Map<string, string>;

  anchorWidth: number | null;
  setAnchorWidth: (width: number) => void;
};

export const ComboboxContext = createContext<ComboboxContextValue | null>(null);

export function useComboboxContext(component: string): ComboboxContextValue {
  const ctx = useContext(ComboboxContext);
  if (!ctx) {
    throw new Error(`<${component}>는 <Combobox> 안에서 사용해야 합니다.`);
  }
  return ctx;
}
