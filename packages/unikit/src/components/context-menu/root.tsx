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
import { cn } from "../../lib/utils";import {
  CARD_CLASSES,
  composeRefs,
  ContextMenuContext,
  type ContextMenuContextValue,
  TRIGGER_RESET_CLASSES,
  useContextMenuContext,
  wrapTextChildren,
} from "./shared";

export type ContextMenuProps = ViewProps & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export const ContextMenu = forwardRef<BridgeViewRef, ContextMenuProps>(
  (
    { open, defaultOpen = false, onOpenChange, className, children, ...props },
    ref,
  ) => {

    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const isOpen = open !== undefined ? open : internalOpen;
    const stateRef = useRef({ open, isOpen, onOpenChange });
    stateRef.current = { open, isOpen, onOpenChange };
    const setOpen = useCallback((next: boolean) => {
      const state = stateRef.current;
      if (state.open === undefined) setInternalOpen(next);
      if (next !== state.isOpen) state.onOpenChange?.(next);
    }, []);
    const triggerRef = useRef<BridgePressableRef | null>(null);
    const baseId = useId();
    const contextValue = useMemo<ContextMenuContextValue>(
      () => ({ open: isOpen, setOpen, triggerRef, baseId }),
      [isOpen, setOpen, baseId],
    );
    return (
      <ContextMenuContext.Provider value={contextValue}>

        <View ref={ref} className={className} {...props}>
          {children}
        </View>
      </ContextMenuContext.Provider>
    );
  },
);
ContextMenu.displayName = "ContextMenu";

export type ContextMenuPortalProps = { children?: ReactNode };

export function ContextMenuPortal({ children }: ContextMenuPortalProps) {
  return <>{children}</>;
}

export type ContextMenuTriggerProps = PressableProps;

export const ContextMenuTrigger = forwardRef<
  BridgePressableRef,
  ContextMenuTriggerProps
>(({ className, children, ...props }, ref) => {
  const menu = useContextMenuContext("ContextMenuTrigger");
  return (
    <Pressable
      ref={composeRefs(ref, menu.triggerRef)}
      accessibilityRole="button"
      aria-expanded={menu.open}
      aria-controls={`${menu.baseId}-context-menu-content`}

      onContextMenu={() => menu.setOpen(!menu.open)}
      className={cn(TRIGGER_RESET_CLASSES, className)}
      {...props}
    >
      {wrapTextChildren(children, "font-sans text-sm text-foreground")}
    </Pressable>
  );
});
ContextMenuTrigger.displayName = "ContextMenuTrigger";

export type ContextMenuContentProps = ViewProps & {

  side?: OverlayPlacement;

  align?: OverlayAlign;

  sideOffset?: number;
};

export const ContextMenuContent = forwardRef<BridgeViewRef, ContextMenuContentProps>(
  (
    {
      className,
      side = "bottom",
      align = "start",
      sideOffset = 4,
      children,
      onKeyDown,
      ...props
    },
    ref,
  ) => {
    const menu = useContextMenuContext("ContextMenuContent");

    const nav = useMenuNav();
    return (
      <AnchoredOverlay
        visible={menu.open}
        onClose={() => menu.setOpen(false)}
        anchorRef={menu.triggerRef}

        triggerRef={menu.triggerRef}
        placement={side}
        align={align}
        offset={sideOffset}
        className="z-50"
        accessibilityRole="menu"
      >
        <MenuNavContext.Provider value={nav}>
          <View
            ref={ref}
            nativeID={`${menu.baseId}-context-menu-content`}
            focusable
            onKeyDown={composeMenuNavKeyDown(nav, onKeyDown)}
            className={cn(CARD_CLASSES, className)}
            {...props}
          >
            {children}
          </View>
        </MenuNavContext.Provider>
      </AnchoredOverlay>
    );
  },
);
ContextMenuContent.displayName = "ContextMenuContent";
