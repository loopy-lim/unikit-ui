import {
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ChangeEvent,
} from "react";

import { cn } from "../lib/utils";
import { Slot } from "./slot";
import { html, tailwindReset } from "./vendor/react-strict-dom/index.js";
import { extractUniversalTransform, type UniversalTransformValue } from "./motion-registry";
import { subscribeMotionValues, type WebMotionValue } from "./motion-web";
import { isBridgeMotionValue, type BridgeMotionValue, type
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

const motionAware = (value: UniversalTransformValue | undefined): number | undefined =>
  value === undefined ? undefined : typeof value === "number" ? value : value.get();

export function resolveWebStyle(style?: BridgeStyle): React.CSSProperties | undefined {
  if (!style) return undefined;
  const extracted = extractUniversalTransform(style);
  if (!extracted.hasTransformShorthand && !extracted.hasMotion) {
    return style as React.CSSProperties;
  }
  const parts: string[] = [];
  if (typeof style.transform === "string" && style.transform) {
    parts.push(style.transform);
  }
  const tx = motionAware(extracted.translateX);
  const ty = motionAware(extracted.translateY);
  const sc = motionAware(extracted.scale);
  const sx = motionAware(extracted.scaleX);
  const sy = motionAware(extracted.scaleY);
  if (tx !== undefined) parts.push(`translateX(${tx}px)`);
  if (ty !== undefined) parts.push(`translateY(${ty}px)`);
  if (sc !== undefined) parts.push(`scale(${sc})`);
  if (sx !== undefined) parts.push(`scaleX(${sx})`);
  if (sy !== undefined) parts.push(`scaleY(${sy})`);
  if (extracted.rotate !== undefined) parts.push(`rotate(${extracted.rotate})`);
  return {
    ...(extracted.restStyle as React.CSSProperties | undefined),
    ...(parts.length > 0 ? { transform: parts.join(" ") } : {}),
    ...(extracted.opacity ? { opacity: extracted.opacity.get() } : {}),
  };
}

export const motionValuesOf = (style?: BridgeStyle): BridgeMotionValue[] => {
  if (!style) return [];
  const values: BridgeMotionValue[] = [];
  for (const entry of Object.values(style)) {
    if (isBridgeMotionValue(entry) && !values.includes(entry)) values.push(entry);
  }
  return values;
};

function useMotionStyleSync(
  nodeRef: React.MutableRefObject<HTMLElement | null>,
  style: BridgeStyle | undefined,
) {
  const styleRef = useRef(style);
  styleRef.current = style;
  const values = motionValuesOf(style);
  const valuesToken = useMemo(() => ({}), values);
  useEffect(() => {
    if (values.length === 0) return;
    return subscribeMotionValues(values as WebMotionValue[], () => {
      const el = nodeRef.current;
      const next = resolveWebStyle(styleRef.current);
      if (!el || !next) return;
      if (typeof next.transform === "string") el.style.transform = next.transform;
      if (typeof next.opacity === "number" || typeof next.opacity === "string") {
        el.style.opacity = String(next.opacity);
      }
    });
  }, [valuesToken, nodeRef]);
}

const TAILWIND_HOST_STYLE = { ...tailwindReset, "debug::name": null } as const;

function hostStyle(className?: string, style?: React.CSSProperties): React.ComponentProps<typeof html.div>["style"] {
  return [className ? { ...TAILWIND_HOST_STYLE, tailwind: className } : TAILWIND_HOST_STYLE, style];
}

function pointerStyle(style: BridgeStyle | undefined, pointerEvents: ViewProps["pointerEvents"]): React.CSSProperties | undefined {
  const base = resolveWebStyle(style);
  const value = pointerEvents === "box-none" ? "none" : pointerEvents === "box-only" ? "auto" : pointerEvents;
  return value ? { ...base, pointerEvents: value } : base;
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
      onAccessibilityAdjust: _onAccessibilityAdjust,
      pointerEvents,
      onLayout,
      focusable,
      onHoverIn,
      onHoverOut,
      ...rest
    },
    ref,
  ) => {
    const resolvedStyle = pointerStyle(style, pointerEvents);

    const nodeRef = useRef<HTMLDivElement | null>(null);
    useMotionStyleSync(
      nodeRef as React.MutableRefObject<HTMLElement | null>,
      style,
    );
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
      <html.div
        ref={setRef}
        id={nativeID}
        data-testid={testID}
        role={accessibilityRole}
        aria-label={accessibilityLabel}
        style={hostStyle(className ? cn(VIEW_BASE_CLASS, className) : VIEW_BASE_CLASS, resolvedStyle)}
        tabIndex={focusable === true ? 0 : focusable === false ? -1 : undefined}
        onMouseEnter={onHoverIn}
        onMouseLeave={onHoverOut}
        {...rest}
      >
        {children}
      </html.div>
    );
  },
);
View.displayName = "View";

type SlottedTextProps = TextProps & Pick<PressableProps, "onHoverIn" | "onHoverOut" | "onLongPress">;

const Text = forwardRef<BridgeTextRef, TextProps>(
  (
    {
      className, style, children, nativeID, testID, onPress, accessibilityLabel, accessibilityRole,
      numberOfLines, onHoverIn, onHoverOut, onLongPress: _onLongPress, ...rest
    }: SlottedTextProps,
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
      <html.span
        ref={ref as React.Ref<HTMLSpanElement>}
        id={nativeID}
        data-testid={testID}
        role={accessibilityRole}
        aria-label={accessibilityLabel}
        style={hostStyle(className, resolvedStyle)}
        onClick={onPress}
        onMouseEnter={onHoverIn}
        onMouseLeave={onHoverOut}
        {...rest}
      >
        {children}
      </html.span>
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
      onClick,
      asChild,
      type,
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
    const activate = (event: React.MouseEvent<HTMLElement>) => {
      if (disabled || event.defaultPrevented) return;
      onPress?.();
      onClick?.(event);
    };
    if (asChild) {
      const childType = isValidElement(children) ? children.type : null;
      return (
        <Slot
          {...rest}
          type={childType === "button" ? type ?? "button" : typeof childType !== "string" ? type : undefined}
          disabled={childType === "button" || typeof childType !== "string" ? disabled : undefined}
          ref={setRef}
          id={nativeID}
          data-testid={testID}
          className={className}
          style={resolveWebStyle(style)}
          aria-label={accessibilityLabel}
          role={accessibilityRole}
          aria-disabled={disabled || rest["aria-disabled"]}
          tabIndex={disabled || focusable === false ? -1 : focusable ? 0 : undefined}
          onClick={disabled ? undefined : activate}
          onClickCapture={disabled ? (event: React.MouseEvent) => {
            event.preventDefault();
            event.stopPropagation();
          } : undefined}
          onMouseEnter={onHoverIn}
          onMouseLeave={onHoverOut}
        >
          {children}
        </Slot>
      );
    }
    return (
      <html.button
        ref={setRef}
        type={type ?? "button"}
        id={nativeID}
        data-testid={testID}
        style={hostStyle(
          className ? cn(PRESSABLE_BASE_CLASS, className) : PRESSABLE_BASE_CLASS,
          pointerStyle(style, pointerEvents),
        )}
        tabIndex={focusable === true ? 0 : focusable === false ? -1 : undefined}
        onClick={activate}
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
      </html.button>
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
      caretHidden,
      selectionColor: _selectionColor,
      underlineColorAndroid: _underlineColorAndroid,
      onFocus,
      onBlur,
      ...rest
    },
    ref,
  ) => {
    const resolvedStyle = hostStyle(
      className,
      resolveWebStyle(caretHidden ? { ...style, caretColor: "transparent" } : style),
    );
    const handleChange = (
      event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      onChangeText?.(event.target.value);
    };
    const handleFocus = onFocus ? () => onFocus() : undefined;
    const handleBlur = onBlur ? () => onBlur() : undefined;

    if (multiline) {
      return (
        <html.textarea
          ref={ref as React.Ref<HTMLTextAreaElement>}
          id={nativeID}
          data-testid={testID}
          aria-label={accessibilityLabel}
          aria-labelledby={accessibilityLabelledBy}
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
      <html.input
        ref={ref as React.Ref<HTMLInputElement>}
        id={nativeID}
        data-testid={testID}
        aria-label={accessibilityLabel}
        aria-labelledby={accessibilityLabelledBy}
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
    <html.img
      ref={ref as React.Ref<HTMLImageElement>}
      id={nativeID}
      data-testid={testID}
      src={source.uri}
      alt={alt || accessibilityLabel}
      loading="lazy"
      style={hostStyle(className, resolveWebStyle(style))}
      onError={onError}
      {...rest}
    />
  ),
);
Image.displayName = "Image";

export { View, Text, Pressable, TextInput, Image };
