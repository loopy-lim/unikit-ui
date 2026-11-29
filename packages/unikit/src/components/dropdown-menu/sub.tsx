import {
  Children,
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
import {
  CARD_CLASSES,
  ITEM_CLASSES,
  ITEM_HIGHLIGHT_CLASSES,
  ITEM_TEXT_CLASSES,
  INDICATED_ITEM_CLASSES,
  INDICATOR_SLOT_CLASSES,
  TRIGGER_RESET_CLASSES,
  DropdownMenuContext,
  useDropdownMenuContext,
  useDropdownMenuSubContext,
  DropdownMenuSubContext,
  wrapTextChildren,
  composeRefs,
} from "./shared";

export type DropdownMenuSubProps = {

  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
};

const SUB_OPEN_DELAY = 100;
const SUB_CLOSE_GRACE = 300;

export function DropdownMenuSub({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
}: DropdownMenuSubProps) {

  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = open ?? internalOpen;
  const stateRef = useRef({ open, isOpen, onOpenChange });
  stateRef.current = { open, isOpen, onOpenChange };
  const openRef = useRef(isOpen);
  openRef.current = isOpen;
  const triggerRef = useRef<BridgePressableRef | null>(null);
  const baseId = useId();

  const [entry, setEntry] = useState<"pointer" | "keyboard" | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearOpenTimer = useCallback(() => {
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);
  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);
  useEffect(
    () => () => {
      clearOpenTimer();
      clearCloseTimer();
    },
    [clearOpenTimer, clearCloseTimer],
  );

  useEffect(() => {
    clearOpenTimer();
    clearCloseTimer();
    if (!isOpen) setEntry(null);
  }, [isOpen, clearOpenTimer, clearCloseTimer]);

  const commitOpen = useCallback((next: boolean) => {
    const state = stateRef.current;
    if (state.open === undefined) setInternalOpen(next);
    if (next !== state.isOpen) state.onOpenChange?.(next);
  }, []);

  const setOpen = useCallback(
    (next: boolean) => {
      clearOpenTimer();
      clearCloseTimer();
      if (!next) setEntry(null);
      commitOpen(next);
    },
    [clearOpenTimer, clearCloseTimer, commitOpen],
  );
  const scheduleOpen = useCallback(
    (source?: "pointer" | "keyboard") => {
      clearCloseTimer();
      if (openRef.current) return;
      clearOpenTimer();
      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null;
        setEntry(source ?? "pointer");
        commitOpen(true);
      }, SUB_OPEN_DELAY);
    },
    [clearCloseTimer, clearOpenTimer, commitOpen],
  );

  const openViaPointer = useCallback(() => {
    clearOpenTimer();
    clearCloseTimer();
    setEntry("pointer");
    commitOpen(true);
  }, [clearOpenTimer, clearCloseTimer, commitOpen]);
  const scheduleClose = useCallback(() => {
    clearOpenTimer();
    if (!openRef.current) return;
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setEntry(null);
      commitOpen(false);
    }, SUB_CLOSE_GRACE);
  }, [clearOpenTimer, clearCloseTimer, commitOpen]);
  const cancelClose = clearCloseTimer;

  const contextValue = useMemo(
    () => ({
      open: isOpen,
      setOpen,
      openViaPointer,
      scheduleOpen,
      scheduleClose,
      cancelClose,
      entry,
      triggerRef,
      baseId,
    }),
    [
      isOpen,
      setOpen,
      openViaPointer,
      scheduleOpen,
      scheduleClose,
      cancelClose,
      entry,
      baseId,
    ],
  );
  return (
    <DropdownMenuSubContext.Provider value={contextValue}>
      {children}
    </DropdownMenuSubContext.Provider>
  );
}

export type DropdownMenuSubTriggerProps = Omit<PressableProps, "onPress"> & {
  inset?: boolean;
  children?: ReactNode;
};

export const DropdownMenuSubTrigger = forwardRef<
  BridgePressableRef,
  DropdownMenuSubTriggerProps
>(
  (
    { className, inset, disabled, children, onHoverIn, onHoverOut, onFocus, onKeyDown, ...props },
    ref,
  ) => {
    const sub = useDropdownMenuSubContext("DropdownMenuSubTrigger");

    const nav = useMenuNavContext();
    const composedRef = useMemo(
      () => composeRefs(ref, sub.triggerRef),
      [ref, sub.triggerRef],
    );

    const openViaKeyboard = useMemo(
      () => () => sub.scheduleOpen("keyboard"),
      [sub.scheduleOpen],
    );
    const { id, attach, nodeRef } = useMenuItemRef(composedRef, openViaKeyboard);
    return (
      <Pressable
        ref={attach}
        accessibilityRole="menuitem"
        aria-expanded={sub.open}
        aria-controls={`${sub.baseId}-dropdown-menu-sub-content`}
        disabled={disabled}
        focusable={!disabled}

        onHoverIn={composeMenuItemHoverIn(nav, id, nodeRef, () => {
          sub.scheduleOpen("pointer");
          onHoverIn?.();
        })}
        onHoverOut={() => {
          sub.scheduleClose();
          onHoverOut?.();
        }}
        onFocus={composeMenuItemFocus(nav, id, onFocus)}

        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" && sub.open) {
            event.preventDefault();
            event.stopPropagation?.();
            sub.setOpen(false);
          }
          onKeyDown?.(event);
        }}

        onPress={() => (sub.open ? sub.setOpen(false) : sub.openViaPointer())}
        className={cn(
          ITEM_CLASSES,
          ITEM_HIGHLIGHT_CLASSES,
          inset && "pl-8",

          sub.open && "bg-accent active:bg-accent",
          disabled && "web:pointer-events-none opacity-50",
          className,
        )}
        {...props}
      >
        {wrapTextChildren(
          children,
          cn(
            ITEM_TEXT_CLASSES,
            sub.open && "text-accent-foreground",
          ),
        )}
        <ChevronRightIcon
          className={cn(
            "ml-auto size-4",
            sub.open ? "text-accent-foreground" : "text-muted-foreground",
          )}
        />
      </Pressable>
    );
  },
);
DropdownMenuSubTrigger.displayName = "DropdownMenuSubTrigger";

export type DropdownMenuSubContentProps = ViewProps & {

  side?: OverlayPlacement;
  align?: OverlayAlign;
  sideOffset?: number;
};

export const DropdownMenuSubContent = forwardRef<
  BridgeViewRef,
  DropdownMenuSubContentProps
>(
  (
    {
      className,
      side = "right",
      align = "start",
      sideOffset = 4,
      children,
      onKeyDown,
      ...props
    },
    ref,
  ) => {
    const sub = useDropdownMenuSubContext("DropdownMenuSubContent");

    const nav = useMenuNav();
    const handleKeyDown = (event: BridgeKeyEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        event.stopPropagation?.();
        sub.setOpen(false);
        sub.triggerRef.current?.focus?.();
        return;
      }
      nav.handleKeyDown(event);
      onKeyDown?.(event);
    };
    return (

      <AnchoredOverlay
        visible={sub.open}
        onClose={() => sub.setOpen(false)}
        anchorRef={sub.triggerRef}

        triggerRef={sub.triggerRef}
        placement={side}
        align={align}
        offset={sideOffset}

        focusOnOpen={sub.entry !== "pointer"}
        className="z-50"
        accessibilityRole="menu"
      >
        <MenuNavContext.Provider value={nav}>
          <View
            ref={ref}
            nativeID={`${sub.baseId}-dropdown-menu-sub-content`}
            focusable
            onKeyDown={handleKeyDown}

            onHoverIn={() => sub.cancelClose()}
            onHoverOut={() => sub.scheduleClose()}

            className={cn(
              "pointer-events-auto z-50 min-w-32 overflow-hidden rounded-md border border-border bg-popover p-1 text-popover-foreground web:shadow-lg unikit-popover-in",
              className,
            )}
            {...props}
          >
            {children}
          </View>
        </MenuNavContext.Provider>
      </AnchoredOverlay>
    );
  },
);
DropdownMenuSubContent.displayName = "DropdownMenuSubContent";
