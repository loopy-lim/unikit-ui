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
  type ForwardedRef,
  type ReactNode,
} from "react";
import {
  CheckIcon,
  ChevronRightIcon,
  Pressable,
  Text,
  View,
  type BridgeKeyEvent,
  type BridgePressableRef,
  type BridgeTextRef,
  type BridgeViewRef,
  type PressableProps,
  type TextProps,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";

import {
  AnchoredOverlay,
  type OverlayAlign,
  type OverlayPlacement,
} from "../../lib/overlay";
import {
  composeMenuItemFocus,
  composeMenuItemHoverIn,
  composeMenuNavKeyDown,
  MenuNavContext,
  useMenuItemRef,
  useMenuNav,
  useMenuNavContext,
} from "../../lib/menu-nav";
import { cn } from "../../lib/utils";
type PressableRefObject = { current: BridgePressableRef | null };

export function composeRefs(
  ...refs: Array<ForwardedRef<BridgePressableRef> | PressableRefObject>
) {
  return (node: BridgePressableRef | null) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") ref(node);
      else ref.current = node;
    }
  };
}

export function wrapTextChildren(children: ReactNode, textClassName: string) {
  return Children.map(children, (child) =>
    typeof child === "string" || typeof child === "number" ? (
      <Text className={textClassName}>{child}</Text>
    ) : (
      child
    ),
  );
}

export type ContextMenuContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;

  triggerRef: PressableRefObject;

  baseId: string;
};

export const ContextMenuContext = createContext<ContextMenuContextValue | null>(null);

export function useContextMenuContext(component: string): ContextMenuContextValue {
  const ctx = useContext(ContextMenuContext);
  if (!ctx) {
    throw new Error(`<${component}>는 <ContextMenu> 안에서 사용해야 합니다.`);
  }
  return ctx;
}

export type ContextMenuSubContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;

  openViaPointer: () => void;

  scheduleOpen: (source?: "pointer" | "keyboard") => void;

  scheduleClose: () => void;

  cancelClose: () => void;

  entry: "pointer" | "keyboard" | null;
  triggerRef: PressableRefObject;
  baseId: string;
};

export const ContextMenuSubContext = createContext<ContextMenuSubContextValue | null>(
  null,
);

export function useContextMenuSubContext(
  component: string,
): ContextMenuSubContextValue {
  const ctx = useContext(ContextMenuSubContext);
  if (!ctx) {
    throw new Error(`<${component}>는 <ContextMenuSub> 안에서 사용해야 합니다.`);
  }
  return ctx;
}

type ContextMenuRadioGroupContextValue = {
  value: string;
  onItemSelect: (value: string) => void;
};

export const ContextMenuRadioGroupContext =
  createContext<ContextMenuRadioGroupContextValue>({
    value: "",
    onItemSelect: () => {},
  });

export const CARD_CLASSES =
  "pointer-events-auto z-50 min-w-32 rounded-md border border-border bg-popover p-1 text-popover-foreground unikit-popover-in web:max-h-96 web:overflow-x-hidden web:overflow-y-auto web:shadow-md";

export const ITEM_CLASSES =
  "relative flex-row items-center gap-2 rounded-sm px-2 py-1.5 web:cursor-default web:select-none web:outline-none";

export const ITEM_HIGHLIGHT_CLASSES =
  "active:bg-accent active:text-accent-foreground web:hover:bg-accent web:hover:text-accent-foreground web:focus-visible:bg-accent web:focus-visible:text-accent-foreground";

export const INDICATED_ITEM_CLASSES =
  "relative flex-row items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 active:bg-accent active:text-accent-foreground web:cursor-default web:select-none web:outline-none web:hover:bg-accent web:hover:text-accent-foreground web:focus-visible:bg-accent web:focus-visible:text-accent-foreground";

export const ITEM_TEXT_CLASSES =
  "flex-1 font-sans text-sm text-popover-foreground active:text-accent-foreground web:hover:text-accent-foreground web:focus-visible:text-accent-foreground";

export const INDICATOR_SLOT_CLASSES =
  "absolute left-2 size-3.5 items-center justify-center web:pointer-events-none";

export const TRIGGER_RESET_CLASSES = "web:outline-none";
