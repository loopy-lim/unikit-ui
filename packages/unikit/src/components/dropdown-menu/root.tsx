import {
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
import {
  CARD_CLASSES,
  DropdownMenuContext,
  TRIGGER_RESET_CLASSES,
  useDropdownMenuContext,
  wrapTextChildren,
  composeRefs,
} from "./shared";

export type DropdownMenuProps = ViewProps & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export const DropdownMenu = forwardRef<BridgeViewRef, DropdownMenuProps>(
  (
    { open, defaultOpen = false, onOpenChange, className, children, ...props },
    ref,
  ) => {

    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const isOpen = open !== undefined ? open : internalOpen;
    const isOpenRef = useRef(isOpen);
    isOpenRef.current = isOpen;
    const setOpen = useCallback(
      (next: boolean) => {
        if (open === undefined) setInternalOpen(next);
        if (next !== isOpenRef.current) onOpenChange?.(next);
      },
      [open, onOpenChange],
    );
    const triggerRef = useRef<BridgePressableRef | null>(null);
    const baseId = useId();
    const contextValue = useMemo(
      () => ({ open: isOpen, setOpen, triggerRef, baseId }),
      [isOpen, setOpen, baseId],
    );
    return (
      <DropdownMenuContext.Provider value={contextValue}>

        <View ref={ref} className={cn("native:self-start web:w-fit", className)} {...props}>
          {children}
        </View>
      </DropdownMenuContext.Provider>
    );
  },
);
DropdownMenu.displayName = "DropdownMenu";

export type DropdownMenuPortalProps = { children?: ReactNode };

export function DropdownMenuPortal({ children }: DropdownMenuPortalProps) {
  return <>{children}</>;
}

export type DropdownMenuTriggerProps = PressableProps;

export const DropdownMenuTrigger = forwardRef<
  BridgePressableRef,
  DropdownMenuTriggerProps
>(
  (
    { className, children, disabled, onPress, onKeyDown, ...props },
    ref,
  ) => {
    const menu = useDropdownMenuContext("DropdownMenuTrigger");
    const contentId = `${menu.baseId}-dropdown-menu-content`;

    const handleKeyDown = (event: BridgeKeyEvent) => {
      if (
        !disabled &&
        !menu.open &&
        (event.key === "ArrowDown" || event.key === "ArrowUp")
      ) {
        event.preventDefault();
        menu.setOpen(true);
      }
      onKeyDown?.(event);
    };
    return (
      <Pressable
        ref={composeRefs(ref, menu.triggerRef)}
        accessibilityRole="button"
        aria-expanded={menu.open}
        aria-controls={contentId}
        disabled={disabled}
        onKeyDown={handleKeyDown}
        onPress={() => {
          menu.setOpen(!menu.open);
          onPress?.();
        }}
        className={cn(TRIGGER_RESET_CLASSES, className)}
        {...props}
      >
        {wrapTextChildren(children, "font-sans text-sm text-foreground")}
      </Pressable>
    );
  },
);
DropdownMenuTrigger.displayName = "DropdownMenuTrigger";

export type DropdownMenuContentProps = ViewProps & {

  side?: OverlayPlacement;

  align?: OverlayAlign;

  sideOffset?: number;
};

export const DropdownMenuContent = forwardRef<
  BridgeViewRef,
  DropdownMenuContentProps
>(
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
    const menu = useDropdownMenuContext("DropdownMenuContent");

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
            nativeID={`${menu.baseId}-dropdown-menu-content`}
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
DropdownMenuContent.displayName = "DropdownMenuContent";
