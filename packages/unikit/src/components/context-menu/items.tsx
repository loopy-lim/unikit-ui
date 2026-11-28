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
  ContextMenuRadioGroupContext,
  ITEM_CLASSES,
  ITEM_HIGHLIGHT_CLASSES,
  ITEM_TEXT_CLASSES,
  INDICATED_ITEM_CLASSES,
  INDICATOR_SLOT_CLASSES,
  useContextMenuContext,
  wrapTextChildren,
} from "./shared";

export type ContextMenuGroupProps = ViewProps;

export const ContextMenuGroup = forwardRef<BridgeViewRef, ContextMenuGroupProps>(
  ({ ...props }, ref) => <View ref={ref} {...props} />,
);
ContextMenuGroup.displayName = "ContextMenuGroup";

export type ContextMenuItemProps = Omit<PressableProps, "onPress"> & {
  inset?: boolean;
  variant?: "default" | "destructive";

  onSelect?: () => void;
  children?: ReactNode;
};

export const ContextMenuItem = forwardRef<BridgePressableRef, ContextMenuItemProps>(
  (
    {
      className,
      inset,
      variant = "default",
      disabled,
      onSelect,
      children,
      onFocus,
      onHoverIn,
      ...props
    },
    ref,
  ) => {
    const menu = useContextMenuContext("ContextMenuItem");
    const destructive = variant === "destructive";

    const nav = useMenuNavContext();
    const handleSelect = () => {
      if (disabled) return;
      onSelect?.();
      menu.setOpen(false);
    };
    const { id, attach, nodeRef } = useMenuItemRef(ref, undefined, handleSelect);
    return (
      <Pressable
        ref={attach}
        accessibilityRole="menuitem"
        disabled={disabled}
        focusable={!disabled}

        onHoverIn={composeMenuItemHoverIn(nav, id, nodeRef, onHoverIn)}
        onFocus={composeMenuItemFocus(nav, id, onFocus)}
        onPress={handleSelect}
        className={cn(
          ITEM_CLASSES,
          destructive
            ? "active:bg-destructive/10 web:hover:bg-destructive/10 web:focus-visible:bg-destructive/10"
            : ITEM_HIGHLIGHT_CLASSES,
          inset && "pl-8",
          disabled && "web:pointer-events-none opacity-50",
          className,
        )}
        {...props}
      >
        {wrapTextChildren(
          children,

          cn(
            ITEM_TEXT_CLASSES,
            destructive &&
              "text-destructive active:text-destructive web:hover:text-destructive web:focus-visible:text-destructive",
          ),
        )}
      </Pressable>
    );
  },
);
ContextMenuItem.displayName = "ContextMenuItem";

export type ContextMenuCheckboxItemProps = Omit<
  PressableProps,
  "onPress" | "aria-checked"
> & {

  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onSelect?: () => void;
  children?: ReactNode;
};

export const ContextMenuCheckboxItem = forwardRef<
  BridgePressableRef,
  ContextMenuCheckboxItemProps
>(
  (
    {
      className,
      checked,
      defaultChecked = false,
      onCheckedChange,
      onSelect,
      disabled,
      children,
      onFocus,
      onHoverIn,
      ...props
    },
    ref,
  ) => {
    const menu = useContextMenuContext("ContextMenuCheckboxItem");

    const [uncontrolled, setUncontrolled] = useState(defaultChecked);
    const isChecked = checked !== undefined ? checked : uncontrolled;

    const nav = useMenuNavContext();
    const handleSelect = () => {
      if (disabled) return;
      const next = !isChecked;
      if (checked === undefined) setUncontrolled(next);
      onCheckedChange?.(next);
      onSelect?.();
      menu.setOpen(false);
    };
    const { id, attach, nodeRef } = useMenuItemRef(ref, undefined, handleSelect);
    return (
      <Pressable
        ref={attach}
        accessibilityRole="menuitem"
        aria-checked={isChecked}
        disabled={disabled}
        focusable={!disabled}

        onHoverIn={composeMenuItemHoverIn(nav, id, nodeRef, onHoverIn)}
        onFocus={composeMenuItemFocus(nav, id, onFocus)}
        onPress={handleSelect}
        className={cn(
          INDICATED_ITEM_CLASSES,
          disabled && "web:pointer-events-none opacity-50",
          className,
        )}
        {...props}
      >

        <View aria-hidden className={INDICATOR_SLOT_CLASSES}>
          {isChecked ? (
            <CheckIcon className="size-4 text-foreground" />
          ) : null}
        </View>
        {wrapTextChildren(children, ITEM_TEXT_CLASSES)}
      </Pressable>
    );
  },
);
ContextMenuCheckboxItem.displayName = "ContextMenuCheckboxItem";

export type ContextMenuRadioGroupProps = ViewProps & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

export const ContextMenuRadioGroup = forwardRef<
  BridgeViewRef,
  ContextMenuRadioGroupProps
>(({ value, defaultValue = "", onValueChange, children, ...props }, ref) => {

  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const selected = value !== undefined ? value : uncontrolled;
  const onItemSelect = useCallback(
    (itemValue: string) => {
      if (value === undefined) setUncontrolled(itemValue);
      onValueChange?.(itemValue);
    },
    [value, onValueChange],
  );
  const contextValue = useMemo(
    () => ({ value: selected, onItemSelect }),
    [selected, onItemSelect],
  );
  return (
    <ContextMenuRadioGroupContext.Provider value={contextValue}>
      <View ref={ref} {...props}>
        {children}
      </View>
    </ContextMenuRadioGroupContext.Provider>
  );
});
ContextMenuRadioGroup.displayName = "ContextMenuRadioGroup";

export type ContextMenuRadioItemProps = Omit<
  PressableProps,
  "onPress" | "aria-checked"
> & {

  value: string;
  onSelect?: () => void;
  children?: ReactNode;
};

export const ContextMenuRadioItem = forwardRef<
  BridgePressableRef,
  ContextMenuRadioItemProps
>(
  (
    { className, value, onSelect, disabled, children, onFocus, onHoverIn, ...props },
    ref,
  ) => {
    const menu = useContextMenuContext("ContextMenuRadioItem");
    const group = useContext(ContextMenuRadioGroupContext);
    const isChecked = group.value === value;

    const nav = useMenuNavContext();
    const handleSelect = () => {
      if (disabled) return;
      group.onItemSelect(value);
      onSelect?.();
      menu.setOpen(false);
    };
    const { id, attach, nodeRef } = useMenuItemRef(ref, undefined, handleSelect);
    return (
      <Pressable
        ref={attach}
        accessibilityRole="menuitem"
        aria-checked={isChecked}
        disabled={disabled}
        focusable={!disabled}

        onHoverIn={composeMenuItemHoverIn(nav, id, nodeRef, onHoverIn)}
        onFocus={composeMenuItemFocus(nav, id, onFocus)}
        onPress={handleSelect}
        className={cn(
          INDICATED_ITEM_CLASSES,
          disabled && "web:pointer-events-none opacity-50",
          className,
        )}
        {...props}
      >
        {
                                                                   }
        <View aria-hidden className={INDICATOR_SLOT_CLASSES}>
          {isChecked ? (
            <View className="size-2 rounded-full bg-foreground" />
          ) : null}
        </View>
        {wrapTextChildren(children, ITEM_TEXT_CLASSES)}
      </Pressable>
    );
  },
);
ContextMenuRadioItem.displayName = "ContextMenuRadioItem";

export type ContextMenuLabelProps = ViewProps & {
  inset?: boolean;
};

export const ContextMenuLabel = forwardRef<BridgeViewRef, ContextMenuLabelProps>(
  ({ className, inset, children, ...props }, ref) => (
    <View
      ref={ref}
      className={cn("px-2 py-1.5", inset && "pl-8", className)}
      {...props}
    >

      {wrapTextChildren(
        children,
        "font-sans text-sm font-medium text-foreground",
      )}
    </View>
  ),
);
ContextMenuLabel.displayName = "ContextMenuLabel";

export type ContextMenuSeparatorProps = ViewProps;

export const ContextMenuSeparator = forwardRef<
  BridgeViewRef,
  ContextMenuSeparatorProps
>(({ className, ...props }, ref) => (
  <View
    ref={ref}
    accessibilityRole="separator"
    className={cn("-mx-1 my-1 h-px bg-border", className)}
    {...props}
  />
));
ContextMenuSeparator.displayName = "ContextMenuSeparator";

export type ContextMenuShortcutProps = TextProps;

export const ContextMenuShortcut = forwardRef<
  BridgeTextRef,
  ContextMenuShortcutProps
>(({ className, ...props }, ref) => (

  <Text
    ref={ref}
    className={cn(
      "ml-auto font-sans text-xs tracking-widest text-muted-foreground",
      className,
    )}
    {...props}
  />
));
ContextMenuShortcut.displayName = "ContextMenuShortcut";
