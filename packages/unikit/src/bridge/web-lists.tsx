import {
  Fragment,
  forwardRef,
  isValidElement,
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentType,
  type ReactNode,
  type UIEvent as ReactUIEvent,
} from "react";

import { cn } from "../lib/utils";
import { View } from "./web-primitives";
import { resolveWebStyle } from "./web-primitives";
import type {
  BridgeScrollEvent,
  BridgeScrollViewRef,
  BridgeSelectRef,
  KeyboardAvoidingViewProps,
  ScrollViewProps,
  SectionListComponent,
  SectionListNode,
  SelectOptGroupProps,
  SelectOptionProps,
  SelectProps,
} from "./types";

const ScrollView = forwardRef<BridgeScrollViewRef, ScrollViewProps>(
  (
    {
      className,
      style,
      children,
      nativeID,
      testID,
      accessibilityLabel,
      accessibilityRole,
      contentContainerClassName,
      horizontal,
      pagingEnabled,
      onScroll,
      keyboardShouldPersistTaps: _keyboardShouldPersistTaps,
      keyboardDismissMode: _keyboardDismissMode,
      onContentSizeChange,
      showsVerticalScrollIndicator: _showsVertical,
      showsHorizontalScrollIndicator: _showsHorizontal,
      ...rest
    },
    ref,
  ) => {
    const elRef = useRef<HTMLDivElement | null>(null);
    const reportSize = useRef(onContentSizeChange);
    reportSize.current = onContentSizeChange;
    const observeSize = onContentSizeChange !== undefined;
    useEffect(() => {
      const content = elRef.current?.firstElementChild;
      if (!observeSize || !content || typeof ResizeObserver !== "function") return;
      const report = () => reportSize.current?.(content.scrollWidth, content.scrollHeight);
      const observer = new ResizeObserver(report);
      observer.observe(content);
      return () => observer.disconnect();
    }, [observeSize]);
    useImperativeHandle(
      ref,
      () => ({
        scrollTo: ({ x = 0, y = 0, animated = true }: { x?: number; y?: number; animated?: boolean }) => {
          const el = elRef.current;
          if (!el) return;
          const behavior = animated ? "smooth" : "instant";
          if (horizontal) el.scrollTo({ left: x, behavior });
          else el.scrollTo({ top: y, behavior });
        },
      }),
      [horizontal],
    );
    return (
      <div
        ref={elRef}
        id={nativeID}
        data-testid={testID}
        role={accessibilityRole}
        aria-label={accessibilityLabel}
        className={cn(
          horizontal ? "overflow-x-auto overflow-y-hidden" : "overflow-y-auto overflow-x-hidden",
          pagingEnabled && (horizontal ? "snap-x snap-mandatory" : "snap-y snap-mandatory"),
          className,
        )}
        style={resolveWebStyle(style)}
        onScroll={
          onScroll
            ? (event: ReactUIEvent<HTMLDivElement>) => {
                const el = event.currentTarget;
                const payload: BridgeScrollEvent = {
                  contentOffset: { x: el.scrollLeft, y: el.scrollTop },
                  contentSize: { width: el.scrollWidth, height: el.scrollHeight },
                  layoutMeasurement: { width: el.clientWidth, height: el.clientHeight },
                };
                onScroll(payload);
              }
            : undefined
        }
        {...rest}
      >
        <div
          className={cn(
            "flex min-w-full",
            horizontal ? "flex-row" : "flex-col",
            contentContainerClassName,
          )}
        >
          {children}
        </div>
      </div>
    );
  },
);
ScrollView.displayName = "ScrollView";

const renderListNode = (node: SectionListNode | undefined): ReactNode => {
  if (!node) return null;
  if (isValidElement(node)) return node;
  const Comp = node as ComponentType;
  return <Comp />;
};

const SectionList: SectionListComponent = ({
  className,
  style,
  nativeID,
  testID,
  accessibilityLabel,
  accessibilityRole,
  contentContainerClassName,
  sections,
  renderItem,
  keyExtractor,
  renderSectionHeader,
  stickySectionHeadersEnabled = true,
  windowSize: _windowSize,
  ListHeaderComponent,
  ListEmptyComponent,
  ListFooterComponent,
  keyboardShouldPersistTaps: _keyboardShouldPersistTaps,
  keyboardDismissMode: _keyboardDismissMode,
  ...rest
}) => {
  const totalItems = sections.reduce((count, section) => count + section.data.length, 0);
  return (
    <div
      id={nativeID}
      data-testid={testID}
      role={accessibilityRole}
      aria-label={accessibilityLabel}
      className={cn("overflow-y-auto overflow-x-hidden", className)}
      style={style as React.CSSProperties}
      {...rest}
    >
      <div className={cn("flex min-w-full flex-col", contentContainerClassName)}>
        {renderListNode(ListHeaderComponent)}
        {totalItems === 0
          ? renderListNode(ListEmptyComponent)
          : sections.map((section, sectionIndex) => (
              <Fragment key={section.title ?? sectionIndex}>
                {renderSectionHeader ? (
                  <div
                    className={cn(
                      stickySectionHeadersEnabled && "sticky top-0 z-10",
                    )}
                  >
                    {renderSectionHeader({ section })}
                  </div>
                ) : null}
                {section.data.map((item, index) => (
                  <Fragment key={keyExtractor?.(item, index) ?? index}>
                    {renderItem({ item, index, section })}
                  </Fragment>
                ))}
              </Fragment>
            ))}
        {renderListNode(ListFooterComponent)}
      </div>
    </div>
  );
};

const KeyboardAvoidingView = ({
  behavior: _behavior,
  keyboardVerticalOffset: _keyboardVerticalOffset,
  ...rest
}: KeyboardAvoidingViewProps) => <View {...rest} />;

const Select = forwardRef<BridgeSelectRef, SelectProps>(
  (
    {
      className,
      value,
      defaultValue,
      onValueChange,
      children,
      disabled,
      accessibilityLabel,
      nativeID,
      testID,
      name,
      required,
      tabIndex,
      ariaHidden,
    },
    ref,
  ) => (
    <select
      ref={ref as React.Ref<HTMLSelectElement> | undefined}
      className={className}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      aria-label={accessibilityLabel}
      id={nativeID}
      data-testid={testID}
      name={name}
      required={required}
      tabIndex={tabIndex}
      aria-hidden={ariaHidden}
      onChange={(event) => onValueChange?.(event.target.value)}
    >
      {children}
    </select>
  ),
);

const SelectOption = ({ value, disabled, children }: SelectOptionProps) => (
  <option value={value} disabled={disabled}>
    {children}
  </option>
);

const SelectOptGroup = ({ label, disabled, children }: SelectOptGroupProps) => (
  <optgroup label={label} disabled={disabled}>
    {children}
  </optgroup>
);

export {
  ScrollView,
  SectionList,
  KeyboardAvoidingView,
  Select,
  SelectOption,
  SelectOptGroup,
};
