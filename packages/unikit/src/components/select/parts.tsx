import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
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
  ChevronUpIcon,
  measureInWindow,
  Pressable,
  ScrollView,
  Text,
  View,
  useColorScheme,
  type BridgeKeyEvent,
  type BridgePressableRef,
  type BridgeTextRef,
  type BridgeScrollViewRef,
  type BridgeViewRef,
  type PressableProps,
  type TextProps,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";
import { cva } from "class-variance-authority";

import { PopoverContent, PopoverTrigger } from "../popover";
import type { OverlayAlign, OverlayPlacement } from "../../lib/overlay";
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
  textOfChildren,
  useSelectContext,
  wrapTextChildren,
} from "./shared";

export function collectItemLabels(
  children: ReactNode,
  labels: Record<string, string>,
): void {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const props = child.props as { value?: string; children?: ReactNode };
    if (child.type === SelectItem) {
      if (typeof props.value === "string") {
        const label = textOfChildren(props.children);

        labels[props.value] = label ?? props.value;
      }
      return;
    }
    if (child.type === SelectContent || child.type === SelectGroup) {
      collectItemLabels(props.children, labels);
    }
  });
}

export const selectTriggerVariants = cva(
  "flex-row items-center justify-between gap-2 native:self-start web:w-fit rounded-md border border-input bg-transparent px-3 py-2 web:whitespace-nowrap web:shadow-xs web:transition-all web:outline-none web:focus-visible:border-ring web:focus-visible:ring-3 web:focus-visible:ring-ring/50 web:aria-invalid:border-destructive web:aria-invalid:ring-destructive/20",
  {
    variants: {
      size: {
        default: "h-9",
        sm: "h-8",
      },
    },
    defaultVariants: {
      size: "default",
    },
  },
);

export type SelectTriggerProps = PressableProps & {
  size?: "sm" | "default";
};

export const SelectTrigger = forwardRef<BridgePressableRef, SelectTriggerProps>(
  ({ className, size = "default", children, disabled, onKeyDown, hitSlop, ...props }, ref) => {
    const select = useSelectContext("SelectTrigger");
    const scheme = useColorScheme();

    const isDisabled = disabled || select.disabled;
    const handleKeyDown = (event: BridgeKeyEvent) => {
      if (!isDisabled && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
        event.preventDefault();
        if (!select.open) select.setOpen(true);
      }
      onKeyDown?.(event);
    };
    return (
      <PopoverTrigger
        ref={ref}
        accessibilityRole="combobox"
        disabled={isDisabled}
        onKeyDown={handleKeyDown}
        hitSlop={hitSlop ?? (size === "sm" ? 8 : 6)}
        className={cn(
          selectTriggerVariants({ size }),
          scheme === "dark" && "bg-input/30",
          isDisabled && "web:cursor-not-allowed opacity-50",
          className,
        )}
        {...props}
      >
        {wrapTextChildren(children, "font-sans text-sm text-foreground")}
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground opacity-50 web:select-none" />
      </PopoverTrigger>
    );
  },
);
SelectTrigger.displayName = "SelectTrigger";

export type SelectValueProps = TextProps & {
  placeholder?: ReactNode;
};

export const SelectValue = forwardRef<BridgeTextRef, SelectValueProps>(
  ({ className, placeholder, children, ...props }, ref) => {
    const select = useSelectContext("SelectValue");
    const hasValue = select.value !== "";
    return (

      <Text
        ref={ref}
        className={cn(
          "font-sans text-sm text-foreground web:line-clamp-1",
          !hasValue && "text-muted-foreground",
          className,
        )}
        {...props}
      >
        {hasValue ? (children ?? select.labelOf(select.value)) : placeholder}
      </Text>
    );
  },
);
SelectValue.displayName = "SelectValue";

export type SelectContentProps = ViewProps & {

  position?: "item-aligned" | "popper";

  side?: OverlayPlacement;

  align?: OverlayAlign;

  sideOffset?: number;
};

const SelectScrollContext = createContext<{
  step(direction: number): void;
  canScrollUp: boolean;
  canScrollDown: boolean;
  centerItem?: (node: BridgePressableRef) => void;
} | null>(null);

function SelectViewport({ children, itemAligned }: { children?: ReactNode; itemAligned: boolean }) {
  const scroll = useRef<BridgeScrollViewRef>(null);
  const viewport = useRef<BridgeViewRef>(null);
  const offset = useRef(0);
  const pageHeight = useRef(0);
  const listHeight = useRef(0);
  const [scrollState, setScrollState] = useState(0);
  const updateScrollState = () => {
    const canScroll = pageHeight.current > 0 && listHeight.current > pageHeight.current + 1;
    setScrollState(canScroll
      ? (offset.current > 1 ? 1 : 0) | (offset.current < listHeight.current - pageHeight.current - 1 ? 2 : 0)
      : 0);
  };
  const centerItem = useCallback((item: BridgePressableRef) => {
    const frame = viewport.current;
    if (!frame) return;
    measureInWindow(frame, (_x, top, _w, height) => {
      measureInWindow(item, (_itemX, itemTop, _itemW, itemHeight) => {
        if (viewport.current !== frame || height <= 0 || itemHeight <= 0) return;
        const y = offset.current + itemTop - top + (itemHeight - height) / 2;
        scroll.current?.scrollTo({ y: Math.max(0, y), animated: false });
      });
    });
  }, []);
  const commands = useMemo(() => ({
    step(direction: number) {
      scroll.current?.scrollTo({
        y: Math.max(0, offset.current + direction * pageHeight.current),
        animated: true,
      });
    },
    canScrollUp: (scrollState & 1) !== 0,
    canScrollDown: (scrollState & 2) !== 0,
    centerItem: itemAligned ? centerItem : undefined,
  }), [centerItem, itemAligned, scrollState]);
  const up: ReactNode[] = [];
  const down: ReactNode[] = [];
  const options = Children.toArray(children).filter((child) => {
    if (!isValidElement(child)) return true;
    if (child.type === SelectScrollUpButton) up.push(child);
    else if (child.type === SelectScrollDownButton) down.push(child);
    else return true;
    return false;
  });
  return (
    <SelectScrollContext.Provider value={commands}>
      {up.length ? up : scrollState !== 0 ? <SelectScrollUpButton /> : null}
      <View ref={viewport} onLayout={({ height }) => { pageHeight.current = height; updateScrollState(); }}>
        <ScrollView
          ref={scroll}
          className="max-h-96"
          contentContainerClassName="p-1"
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={(_width, height) => { listHeight.current = height; updateScrollState(); }}
          onScroll={({ contentOffset, contentSize, layoutMeasurement }) => {
            offset.current = contentOffset.y;
            listHeight.current = contentSize.height;
            pageHeight.current = layoutMeasurement.height;
            updateScrollState();
          }}
        >
          {options}
        </ScrollView>
      </View>
      {down.length ? down : scrollState !== 0 ? <SelectScrollDownButton /> : null}
    </SelectScrollContext.Provider>
  );
}

export const SelectContent = forwardRef<BridgeViewRef, SelectContentProps>(
  (
    {
      className,
      children,
      position = "popper",
      side,
      align,
      sideOffset,
      nativeID,
      onKeyDown,
      ...props
    },
    ref,
  ) => {

    const nav = useMenuNav();
    return (
      <PopoverContent
        ref={ref}
        side={side}
        align={align}
        sideOffset={sideOffset}

        accessibilityRole="listbox"
        nativeID={nativeID}
        focusable
        onKeyDown={composeMenuNavKeyDown(nav, onKeyDown)}

        className={cn("w-auto min-w-32 p-0 web:shadow-md", className)}
        {...props}
      >
        <MenuNavContext.Provider value={nav}>
          <SelectViewport itemAligned={position === "item-aligned"}>{children}</SelectViewport>
        </MenuNavContext.Provider>
      </PopoverContent>
    );
  },
);
SelectContent.displayName = "SelectContent";

export type SelectGroupProps = ViewProps;

export const SelectGroup = forwardRef<BridgeViewRef, SelectGroupProps>(
  ({ ...props }, ref) => <View ref={ref} {...props} />,
);
SelectGroup.displayName = "SelectGroup";

export type SelectLabelProps = ViewProps;

export const SelectLabel = forwardRef<BridgeViewRef, SelectLabelProps>(
  ({ className, children, ...props }, ref) => (
    <View ref={ref} className={cn("px-2 py-1.5", className)} {...props}>

      <Text className="font-sans text-xs text-muted-foreground">
        {children}
      </Text>
    </View>
  ),
);
SelectLabel.displayName = "SelectLabel";

export type SelectItemProps = Omit<
  PressableProps,
  "onPress" | "aria-selected"
> & {
  value: string;

  onSelect?: () => void;
};

export const SelectItem = forwardRef<BridgePressableRef, SelectItemProps>(
  (
    { className, value, disabled, onSelect, children, onFocus, onHoverIn, onLayout, ...props },
    ref,
  ) => {
    const select = useSelectContext("SelectItem");
    const selected = select.value === value;
    const centerItem = useContext(SelectScrollContext)?.centerItem;
    const label = textOfChildren(children);

    useEffect(() => {
      if (label !== undefined) select.registerLabel(value, label);
    }, [select, value, label]);

    const nav = useMenuNavContext();
    const handleSelect = () => {
      if (disabled) return;
      select.setValue(value);
      onSelect?.();
    };
    const { id, attach, nodeRef } = useMenuItemRef(ref, undefined, handleSelect);
    return (
      <Pressable
        ref={attach}
        accessibilityRole="option"
        aria-selected={selected}
        onLayout={selected && centerItem ? (layout) => {
          onLayout?.(layout);
          if (nodeRef.current) centerItem(nodeRef.current);
        } : onLayout}
        disabled={disabled}
        focusable={!disabled}

        onHoverIn={composeMenuItemHoverIn(nav, id, nodeRef, onHoverIn)}
        onFocus={composeMenuItemFocus(nav, id, onFocus)}
        onPress={handleSelect}
        className={cn(
          "relative flex-row w-full items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 active:bg-accent web:cursor-default web:select-none web:outline-none web:hover:bg-accent web:focus-visible:bg-accent",
          disabled && "web:pointer-events-none opacity-50",
          className,
        )}
        {...props}
      >
        {
                                       }
        <View
          aria-hidden
          className="absolute right-2 size-3.5 items-center justify-center web:pointer-events-none"
        >
          {selected ? (
            <CheckIcon className="size-4 text-foreground active:text-accent-foreground web:hover:text-accent-foreground web:focus-visible:text-accent-foreground" />
          ) : null}
        </View>
        {wrapTextChildren(
          children,
          "flex-1 font-sans text-sm text-popover-foreground active:text-accent-foreground web:hover:text-accent-foreground web:focus-visible:text-accent-foreground",
        )}
      </Pressable>
    );
  },
);
SelectItem.displayName = "SelectItem";

export type SelectSeparatorProps = ViewProps;

export const SelectSeparator = forwardRef<BridgeViewRef, SelectSeparatorProps>(
  ({ className, ...props }, ref) => (
    <View
      ref={ref}
      accessibilityRole="separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  ),
);
SelectSeparator.displayName = "SelectSeparator";

export type SelectScrollButtonProps = ViewProps;

function makeSelectScrollButton(direction: -1 | 1) {
  const Icon = direction === -1 ? ChevronUpIcon : ChevronDownIcon;
  return forwardRef<BridgeViewRef, SelectScrollButtonProps>(({ className, ...props }, ref) => {
    const commands = useContext(SelectScrollContext);
    return (
      <Pressable
        ref={ref}
        accessibilityRole="button"
        accessibilityLabel={direction === -1 ? "Scroll up" : "Scroll down"}
        disabled={!(direction === -1 ? commands?.canScrollUp : commands?.canScrollDown)}
        onPress={() => commands?.step(direction)}
        className={cn("flex-row items-center justify-center py-1 web:focus-visible:ring-2 web:focus-visible:ring-ring", className)}
        {...props}
      >
        <Icon className="size-4 text-muted-foreground" />
      </Pressable>
    );
  });
}

export const SelectScrollUpButton = makeSelectScrollButton(-1);
SelectScrollUpButton.displayName = "SelectScrollUpButton";

export const SelectScrollDownButton = makeSelectScrollButton(1);
SelectScrollDownButton.displayName = "SelectScrollDownButton";
