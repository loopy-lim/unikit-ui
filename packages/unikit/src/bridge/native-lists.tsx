import {
  Children,
  forwardRef,
  isValidElement,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import {
  KeyboardAvoidingView as RNKeyboardAvoidingView,
  Modal as RNModal,
  Pressable as RNPressable,
  ScrollView as RNScrollView,
  SectionList as RNSectionList,
  StyleSheet,
  Text as RNText,
  View as RNView,
  type ScrollViewInstance,
} from "react-native";

import { cn } from "../lib/utils";
import { Pressable } from "./native-primitives";
import { toNativeRole } from "./native-roles";
import { resolveNativeStyle } from "./native-style";
import type {
  BridgeScrollEvent,
  BridgeScrollViewRef,
  BridgeSelectRef,
  KeyboardAvoidingViewComponent,
  ScrollViewProps,
  SectionListComponent,
  SelectOptGroupProps,
  SelectOptionProps,
  SelectProps,
} from "./types";

type ScrollEventPayload = {
  nativeEvent: {
    contentOffset: { x: number; y: number };
    contentSize: { width: number; height: number };
    layoutMeasurement: { width: number; height: number };
  };
};

const toBridgeScrollEvent = (event: ScrollEventPayload): BridgeScrollEvent => {
  const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
  return {
    contentOffset: { x: contentOffset.x, y: contentOffset.y },
    contentSize: { width: contentSize.width, height: contentSize.height },
    layoutMeasurement: {
      width: layoutMeasurement.width,
      height: layoutMeasurement.height,
    },
  };
};

const ScrollView = forwardRef<BridgeScrollViewRef, ScrollViewProps>(
  (
    {
      className,
      style,
      children,
      nativeID,
      testID,
      accessibilityRole,
      accessibilityLabel,
      contentContainerClassName,
      horizontal,
      pagingEnabled,
      onScroll,

      onLayout,
      onKeyDown: _onKeyDown,
      onHoverIn: _onHoverIn,
      onHoverOut: _onHoverOut,
      onContentSizeChange: _onContentSizeChange,
      showsVerticalScrollIndicator: _showsVertical,
      showsHorizontalScrollIndicator: _showsHorizontal,
      ...rest
    },
    ref,
  ) => {
    const onScrollRef = useRef(onScroll);
    onScrollRef.current = onScroll;
    const scrollProps: Record<string, unknown> = {
      onScroll: onScroll
        ? (event: ScrollEventPayload) => onScrollRef.current?.(toBridgeScrollEvent(event))
        : undefined,
    };
    return (
      <RNScrollView
        ref={ref as unknown as Ref<ScrollViewInstance>}
        nativeID={nativeID}
        testID={testID}
        accessibilityRole={toNativeRole(accessibilityRole)}
        accessibilityLabel={accessibilityLabel}
        horizontal={horizontal}
        pagingEnabled={pagingEnabled}
        onContentSizeChange={_onContentSizeChange}
        showsVerticalScrollIndicator={_showsVertical}
        showsHorizontalScrollIndicator={_showsHorizontal}
        {...scrollProps}
        onLayout={
          onLayout
            ? (event) =>
                onLayout({
                  width: event.nativeEvent.layout.width,
                  height: event.nativeEvent.layout.height,
                })
            : undefined
        }
        scrollEventThrottle={16}
        className={className}
        style={resolveNativeStyle(style).resolvedStyle}
        {...rest}
      >
        <RNView className={contentContainerClassName}>{children}</RNView>
      </RNScrollView>
    );
  },
);
ScrollView.displayName = "ScrollView";

const SectionList = RNSectionList as unknown as SectionListComponent;
const KeyboardAvoidingView =
  RNKeyboardAvoidingView as unknown as KeyboardAvoidingViewComponent;

const SelectOptGroup = (_props: SelectOptGroupProps) => null;

const SELECT_LIST_STYLE = { maxHeight: 288 } as const;

type NativeSelectListEntry =
  | { kind: "group"; key: string; label: string }
  | { kind: "option"; key: string; props: SelectOptionProps };

function collectSelectEntries(
  children: ReactNode,
  inheritedDisabled = false,
  keyPrefix = "",
): NativeSelectListEntry[] {
  const result: NativeSelectListEntry[] = [];
  Children.toArray(children).forEach((child, idx) => {
    if (!isValidElement(child)) return;
    const rawKey = child.key != null ? String(child.key) : `${keyPrefix}${idx}`;
    if (child.type === SelectOptGroup) {
      const groupProps = child.props as SelectOptGroupProps;
      result.push({
        kind: "group",
        key: `group-${rawKey}`,
        label: groupProps.label,
      });
      result.push(
        ...collectSelectEntries(
          groupProps.children,
          inheritedDisabled || Boolean(groupProps.disabled),
          `${rawKey}-`,
        ),
      );
      return;
    }
    const optProps = child.props as SelectOptionProps;
    if (typeof optProps.value === "string") {
      result.push({
        kind: "option",
        key: child.key != null ? String(child.key) : optProps.value,
        props: {
          ...optProps,
          disabled: Boolean(optProps.disabled) || inheritedDisabled,
        },
      });
    }
  });
  return result;
}

const Select = forwardRef<BridgeSelectRef, SelectProps>(function Select({
  className,
  value,
  defaultValue,
  onValueChange,
  children,
  disabled,
  accessibilityLabel,
  nativeID,
  testID,

  name: _name,
  required: _required,
  tabIndex: _tabIndex,
  ariaHidden: _ariaHidden,
}: SelectProps, _ref) {

  const [open, setOpen] = useState(false);

  const [uncontrolled, setUncontrolled] = useState<string | undefined>(defaultValue);
  const entries = collectSelectEntries(children);
  const optionEntries = entries.filter(
    (entry): entry is Extract<NativeSelectListEntry, { kind: "option" }> =>
      entry.kind === "option",
  );
  const current = value ?? uncontrolled;
  const currentLabel = optionEntries.find(
    (entry) => entry.props.value === current,
  )?.props.children;
  const commit = (next: string) => {
    if (value === undefined) setUncontrolled(next);
    onValueChange?.(next);
    setOpen(false);
  };
  return (
    <>
      <Pressable
        accessibilityRole="combobox"
        accessibilityLabel={accessibilityLabel}
        aria-expanded={open}
        aria-disabled={disabled}
        disabled={disabled}
        nativeID={nativeID}
        testID={testID}
        className={className}
        onPress={() => setOpen(true)}
      >
        <RNText className="text-sm text-foreground" numberOfLines={1}>
          {currentLabel ?? ""}
        </RNText>
      </Pressable>
      <RNModal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <RNView className="flex-1 justify-center px-4">
          <RNPressable
            accessibilityRole="button"
            accessibilityLabel="닫기"
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
          />
          <RNView className="w-full max-w-sm self-center rounded-lg border border-border bg-popover py-1">
            <RNScrollView style={SELECT_LIST_STYLE}>
              {entries.map((entry) =>
                entry.kind === "group" ? (
                  <RNText
                    key={entry.key}
                    className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground"
                  >
                    {entry.label}
                  </RNText>
                ) : (
                  <RNPressable
                    key={entry.key}
                    disabled={entry.props.disabled}
                    accessibilityRole={toNativeRole("option")}
                    accessibilityState={{ selected: entry.props.value === current }}
                    onPress={() => commit(entry.props.value)}
                    className={cn(
                      "rounded-md px-3 py-2",
                      entry.props.value === current && "bg-accent",
                      entry.props.disabled && "opacity-50",
                    )}
                  >
                    <RNText className="text-sm text-popover-foreground" numberOfLines={1}>
                      {entry.props.children}
                    </RNText>
                  </RNPressable>
                ),
              )}
            </RNScrollView>
          </RNView>
        </RNView>
      </RNModal>
    </>
  );
});

const SelectOption = (_props: SelectOptionProps) => null;

export {
  ScrollView,
  SectionList,
  KeyboardAvoidingView,
  Select,
  SelectOptGroup,
  SelectOption,
};
