import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  type ChangeEvent,
} from "react";

import { cn } from "../lib/utils";
import { extractUniversalTransform } from "./motion-registry";
import type {
  BridgeImageRef,
  BridgePressableRef,
  BridgeStyle,
  BridgeTextRef,
  BridgeTextInputRef,
  BridgeViewRef,
  ImageProps,
  PressableProps,
  TextProps,
  TextInputProps,
  ViewProps,
} from "./types";

export function resolveWebStyle(style?: BridgeStyle): React.CSSProperties | undefined {
  if (!style) return undefined;
  const extracted = extractUniversalTransform(style);
  if (!extracted.hasTransformShorthand) {
    return style as React.CSSProperties;
  }
  const parts: string[] = [];
  if (typeof style.transform === "string" && style.transform) {
    parts.push(style.transform);
  }
  if (extracted.translateX !== undefined) parts.push(`translateX(${extracted.translateX}px)`);
  if (extracted.translateY !== undefined) parts.push(`translateY(${extracted.translateY}px)`);
  if (extracted.scale !== undefined) parts.push(`scale(${extracted.scale})`);
  if (extracted.rotate !== undefined) parts.push(`rotate(${extracted.rotate})`);
  return {
    ...(extracted.restStyle as React.CSSProperties | undefined),
    transform: parts.join(" "),
  };
}

const VIEW_BASE_CLASS = "flex flex-col";
const PRESSABLE_BASE_CLASS = "flex flex-col text-left";
const SINGLE_LINE_STYLE: React.CSSProperties = {
  display: "block",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

const View = forwardRef<BridgeViewRef, ViewProps>(
  (
    {
      className,
      style,
      children,
      nativeID,
      testID,
      accessibilityLabel,
      accessibilityRole,
      pointerEvents,
      onLayout,
      focusable,
      onHoverIn,
      onHoverOut,
      ...rest
    },
    ref,
  ) => {
    const pointerEventsValue =
      pointerEvents === "box-none"
        ? "none"
        : pointerEvents === "box-only"
          ? "auto"
          : pointerEvents;
    const baseStyle = resolveWebStyle(style);
    const resolvedStyle: React.CSSProperties | undefined = pointerEventsValue
      ? baseStyle
        ? { ...baseStyle, pointerEvents: pointerEventsValue }
        : { pointerEvents: pointerEventsValue }
      : baseStyle;

    const nodeRef = useRef<HTMLDivElement | null>(null);
    const layoutRef = useRef(onLayout);
    layoutRef.current = onLayout;
    const hasLayout = onLayout !== undefined;
    useEffect(() => {
      if (!hasLayout) return;
      const el = nodeRef.current;
      if (!el || typeof ResizeObserver !== "function") return;
      const observer = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect) layoutRef.current?.({ width: rect.width, height: rect.height });
      });
      observer.observe(el);
      return () => observer.disconnect();
    }, [hasLayout]);
    const setRef = useCallback(
      (node: HTMLDivElement | null) => {
        nodeRef.current = node;

        if (typeof ref === "function") return ref(node);
        if (ref) (ref as { current: HTMLDivElement | null }).current = node;
        return undefined;
      },
      [ref],
    );
    return (
      <div
        ref={setRef}
        id={nativeID}
        data-testid={testID}
        role={accessibilityRole}
        aria-label={accessibilityLabel}
        className={className ? cn(VIEW_BASE_CLASS, className) : VIEW_BASE_CLASS}
        style={resolvedStyle}
        tabIndex={focusable === true ? 0 : focusable === false ? -1 : undefined}
        onMouseEnter={onHoverIn}
        onMouseLeave={onHoverOut}
        {...rest}
      >
        {children}
      </div>
    );
  },
);
View.displayName = "View";

const Text = forwardRef<BridgeTextRef, TextProps>(
  (
    { className, style, children, nativeID, testID, onPress, accessibilityLabel, accessibilityRole, numberOfLines, ...rest },
    ref,
  ) => {
    const baseStyle = resolveWebStyle(style);
    const resolvedStyle: React.CSSProperties | undefined = numberOfLines
      ? numberOfLines === 1
        ? baseStyle
          ? { ...baseStyle, ...SINGLE_LINE_STYLE }
          : SINGLE_LINE_STYLE
        : {
            ...baseStyle,
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: numberOfLines,
            overflow: "hidden",
          }
      : baseStyle;
    return (
      <span
        ref={ref as React.Ref<HTMLSpanElement>}
        id={nativeID}
        data-testid={testID}
        role={accessibilityRole}
        aria-label={accessibilityLabel}
        className={className}

        style={resolvedStyle}
        onClick={onPress}
        {...rest}
      >
        {children}
      </span>
    );
  },
);
Text.displayName = "Text";

const Pressable = forwardRef<BridgePressableRef, PressableProps>(
  (
    {
      className,
      style,
      children,
      onPress,
      disabled,
      accessibilityLabel,
      accessibilityRole,
      nativeID,
      testID,
      hitSlop: _hitSlop,
      onLongPress: _onLongPress,
      onContextMenu,

      onHoverIn,
      onHoverOut,
      onLayout,
      focusable,
      pointerEvents,
      ...rest
    },
    ref,
  ) => {
    const nodeRef = useRef<HTMLButtonElement | null>(null);
    const layoutRef = useRef(onLayout);
    layoutRef.current = onLayout;
    const hasLayout = onLayout !== undefined;
    useEffect(() => {
      if (!hasLayout) return;
      const el = nodeRef.current;
      if (!el || typeof ResizeObserver !== "function") return;
      const observer = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect) layoutRef.current?.({ width: rect.width, height: rect.height });
      });
      observer.observe(el);
      return () => observer.disconnect();
    }, [hasLayout]);
    const setRef = useCallback(
      (node: HTMLButtonElement | null) => {
        nodeRef.current = node;

        if (typeof ref === "function") return ref(node);
        if (ref) (ref as { current: HTMLButtonElement | null }).current = node;
        return undefined;
      },
      [ref],
    );
    return (
      <button
        ref={setRef}
        type="button"
        id={nativeID}
        data-testid={testID}
        className={className ? cn(PRESSABLE_BASE_CLASS, className) : PRESSABLE_BASE_CLASS}
        style={(() => {
          const baseStyle = resolveWebStyle(style);
          const value =
            pointerEvents === "box-none"
              ? "none"
              : pointerEvents === "box-only"
                ? "auto"
                : pointerEvents;
          return value
            ? baseStyle
              ? { ...baseStyle, pointerEvents: value }
              : { pointerEvents: value }
            : baseStyle;
        })()}
        tabIndex={focusable === true ? 0 : focusable === false ? -1 : undefined}
        onClick={onPress}
        disabled={disabled}
        aria-label={accessibilityLabel}
        role={accessibilityRole}
        onMouseEnter={onHoverIn}
        onMouseLeave={onHoverOut}

        onContextMenu={
          onContextMenu
            ? (event: React.MouseEvent<HTMLButtonElement>) => {
                event.preventDefault();
                onContextMenu();
              }
            : undefined
        }
        {...rest}
      >
        {children}
      </button>
    );
  },
);
Pressable.displayName = "Pressable";

const TextInput = forwardRef<BridgeTextInputRef, TextInputProps>(
  (
    {
      className,
      style,
      value,
      defaultValue,
      placeholder,
      editable,
      disabled,
      onChangeText,
      nativeID,
      testID,
      accessibilityLabel,
      accessibilityLabelledBy,
      autoFocus,
      secureTextEntry,
      inputMode,
      autoComplete,
      multiline,
      onFocus,
      onBlur,
      ...rest
    },
    ref,
  ) => {
    const resolvedStyle = resolveWebStyle(style);
    const handleChange = (
      event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      onChangeText?.(event.target.value);
    };
    const handleFocus = onFocus ? () => onFocus() : undefined;
    const handleBlur = onBlur ? () => onBlur() : undefined;

    if (multiline) {
      return (
        <textarea
          ref={ref as React.Ref<HTMLTextAreaElement>}
          id={nativeID}
          data-testid={testID}
          aria-label={accessibilityLabel}
          aria-labelledby={accessibilityLabelledBy}
          className={className}
          style={resolvedStyle}
          value={value}
          defaultValue={defaultValue}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={editable === false}
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          inputMode={inputMode}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...rest}
        />
      );
    }
    return (
      <input
        ref={ref as React.Ref<HTMLInputElement>}
        id={nativeID}
        data-testid={testID}
        aria-label={accessibilityLabel}
        aria-labelledby={accessibilityLabelledBy}
        className={className}
        style={resolvedStyle}
        value={value}
        defaultValue={defaultValue}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={editable === false}
        autoFocus={autoFocus}
        inputMode={inputMode}
        autoComplete={autoComplete}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        {...rest}
        type={secureTextEntry ? "password" : (rest as { type?: string }).type}
      />
    );
  },
);
TextInput.displayName = "TextInput";

const Image = forwardRef<BridgeImageRef, ImageProps>(
  (
    {
      className,
      style,
      source,
      alt = "",
      onError,
      accessibilityLabel,
      nativeID,
      testID,
      ...rest
    },
    ref,
  ) => (
    <img
      ref={ref as React.Ref<HTMLImageElement>}
      id={nativeID}
      data-testid={testID}
      src={source.uri}
      alt={alt || accessibilityLabel}
      loading="lazy"
      className={className}
      style={resolveWebStyle(style)}
      onError={onError}
      {...rest}
    />
  ),
);
Image.displayName = "Image";

export { View, Text, Pressable, TextInput, Image };
