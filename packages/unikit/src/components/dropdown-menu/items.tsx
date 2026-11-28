import {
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
import {
  DropdownMenuRadioGroupContext,
  ITEM_CLASSES,
  ITEM_HIGHLIGHT_CLASSES,
  ITEM_TEXT_CLASSES,
  INDICATED_ITEM_CLASSES,
  INDICATOR_SLOT_CLASSES,
  useDropdownMenuContext,
  wrapTextChildren,
} from "./shared";

export type DropdownMenuGroupProps = ViewProps;

export const DropdownMenuGroup = forwardRef<BridgeViewRef, DropdownMenuGroupProps>(
  ({ ...props }, ref) => <View ref={ref} {...props} />,
);
DropdownMenuGroup.displayName = "DropdownMenuGroup";

export type DropdownMenuItemProps = Omit<PressableProps, "onPress"> & {
  inset?: boolean;
  variant?: "default" | "destructive";

  onSelect?: () => void;
  children?: ReactNode;
};

export const DropdownMenuItem = forwardRef<BridgePressableRef, DropdownMenuItemProps>(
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
    const menu = useDropdownMenuContext("DropdownMenuItem");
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
DropdownMenuItem.displayName = "DropdownMenuItem";

export type DropdownMenuCheckboxItemProps = Omit<
  PressableProps,
  "onPress" | "aria-checked"
> & {

  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onSelect?: () => void;
  children?: ReactNode;
};

export const DropdownMenuCheckboxItem = forwardRef<
  BridgePressableRef,
  DropdownMenuCheckboxItemProps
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
    const menu = useDropdownMenuContext("DropdownMenuCheckboxItem");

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
DropdownMenuCheckboxItem.displayName = "DropdownMenuCheckboxItem";

export type DropdownMenuRadioGroupProps = ViewProps & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

export const DropdownMenuRadioGroup = forwardRef<
  BridgeViewRef,
  DropdownMenuRadioGroupProps
>(
  (
    { value, defaultValue = "", onValueChange, children, ...props },
    ref,
  ) => {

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
      <DropdownMenuRadioGroupContext.Provider value={contextValue}>
        <View ref={ref} {...props}>
          {children}
        </View>
      </DropdownMenuRadioGroupContext.Provider>
    );
  },
);
DropdownMenuRadioGroup.displayName = "DropdownMenuRadioGroup";

export type DropdownMenuRadioItemProps = Omit<
  PressableProps,
  "onPress" | "aria-checked"
> & {

  value: string;
  onSelect?: () => void;
  children?: ReactNode;
};

export const DropdownMenuRadioItem = forwardRef<
  BridgePressableRef,
  DropdownMenuRadioItemProps
>(
  (
    { className, value, onSelect, disabled, children, onFocus, onHoverIn, ...props },
    ref,
  ) => {
    const menu = useDropdownMenuContext("DropdownMenuRadioItem");
    const group = useContext(DropdownMenuRadioGroupContext);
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
DropdownMenuRadioItem.displayName = "DropdownMenuRadioItem";

export type DropdownMenuLabelProps = ViewProps & {
  inset?: boolean;
};

export const DropdownMenuLabel = forwardRef<BridgeViewRef, DropdownMenuLabelProps>(
  ({ className, inset, children, ...props }, ref) => (
    <View
      ref={ref}
      className={cn("px-2 py-1.5", inset && "pl-8", className)}
      {...props}
    >
      {wrapTextChildren(
        children,
        "font-sans text-sm font-medium text-popover-foreground",
      )}
    </View>
  ),
);
DropdownMenuLabel.displayName = "DropdownMenuLabel";

export type DropdownMenuSeparatorProps = ViewProps;

export const DropdownMenuSeparator = forwardRef<
  BridgeViewRef,
  DropdownMenuSeparatorProps
>(({ className, ...props }, ref) => (
  <View
    ref={ref}
    accessibilityRole="separator"
    className={cn("-mx-1 my-1 h-px bg-border", className)}
    {...props}
  />
));
DropdownMenuSeparator.displayName = "DropdownMenuSeparator";

export type DropdownMenuShortcutProps = TextProps;

export const DropdownMenuShortcut = forwardRef<
  BridgeTextRef,
  DropdownMenuShortcutProps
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
DropdownMenuShortcut.displayName = "DropdownMenuShortcut";
