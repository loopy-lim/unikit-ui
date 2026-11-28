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
  CircleIcon,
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

type DropdownMenuContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;

  triggerRef: PressableRefObject;

  baseId: string;
};

export const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(null);

export function useDropdownMenuContext(component: string): DropdownMenuContextValue {
  const ctx = useContext(DropdownMenuContext);
  if (!ctx) {
    throw new Error(`<${component}>는 <DropdownMenu> 안에서 사용해야 합니다.`);
  }
  return ctx;
}

type DropdownMenuSubContextValue = {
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

export const DropdownMenuSubContext = createContext<DropdownMenuSubContextValue | null>(
  null,
);

export function useDropdownMenuSubContext(
  component: string,
): DropdownMenuSubContextValue {
  const ctx = useContext(DropdownMenuSubContext);
  if (!ctx) {
    throw new Error(`<${component}>는 <DropdownMenuSub> 안에서 사용해야 합니다.`);
  }
  return ctx;
}

type DropdownMenuRadioGroupContextValue = {
  value: string;
  onItemSelect: (value: string) => void;
};

export const DropdownMenuRadioGroupContext =
  createContext<DropdownMenuRadioGroupContextValue>({
    value: "",
    onItemSelect: () => {},
  });

export const CARD_CLASSES =
  "pointer-events-auto z-50 min-w-32 rounded-md border border-border bg-popover p-1 text-popover-foreground web:max-h-96 web:overflow-x-hidden web:overflow-y-auto web:shadow-md unikit-popover-in";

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
