import { forwardRef, type Ref } from "react";
import { html } from "react-strict-dom";
import {
  Image as RNImage,
  Platform,
  Pressable as RNPressable,
  Text as RNText,
  TextInput as RNTextInput,
  View as RNView,
  type ImageInstance,
  type ImageStyle,
  type PressableInstance,
  type TextInstance,
  type TextStyle,
  type TextInputInstance,
  type TextInputProps as RNTextInputProps,
  type ViewInstance,
  type ViewProps as RNViewProps,
} from "react-native";

import {
  detectOverlayMotionPreset,
  detectTailwindAnimatePreset,
  hasNativeTransitionClass,
} from "./motion-registry";
import { MotionView, hasNativeAnimatedEvent } from "./native-motion";
import {
  toAccessibilityState,
  toAccessibilityValue,
  toBridgeKeyEvent,
  toNativeRole,
  type NativeKeyDownLike,
} from "./native-roles";
import {
  hasTransparentText,
  hiddenTextNativeProps,
  resolveNativeStyle,
} from "./native-style";
import { hostRenderer, strictHostProps, tabIndexFor } from "./native-strict-dom";
import { Slot } from "./slot";
import type {
  BridgeImageRef,
  BridgeKeyEvent,
  BridgePressableRef,
  BridgeTextRef,
  BridgeTextInputRef,
  BridgeViewRef,
  ImageProps,
  PressableProps,
  TextProps,
  TextInputProps,
  ViewProps,
} from "./types";

const androidKeyDown = (onKeyDown?: (event: BridgeKeyEvent) => void) =>
  onKeyDown && Platform.OS === "android"
    ? (event: NativeKeyDownLike) => onKeyDown(toBridgeKeyEvent(event))
    : undefined;

const liveRegionFor = (role: ViewProps["accessibilityRole"]) =>
  role === "alert" ? "assertive" : role === "status" ? "polite" : undefined;

const View = forwardRef<BridgeViewRef, ViewProps>(
  (
    {
      className,
      style,
      children,
      nativeID,
      testID,
      accessibilityRole,
      accessibilityLabel,
      onAccessibilityAdjust,
      "aria-hidden": ariaHidden,
      "aria-modal": ariaModal,
      "aria-expanded": ariaExpanded,
      "aria-controls": _ariaControls,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": _ariaDescribedBy,
      "aria-valuenow": ariaValueNow,
      "aria-valuemin": ariaValueMin,
      "aria-valuemax": ariaValueMax,
      pointerEvents,
      onLayout,
      onKeyDown,
      focusable,
      onHoverIn: _onHoverIn,
      onHoverOut: _onHoverOut,
      ...rest
    },
    ref,
  ) => {
    const extracted = resolveNativeStyle(style);
    const hostLayout =
      onLayout
        ? (event: { nativeEvent: { layout: { width: number; height: number } } }) =>
            onLayout({
              width: event.nativeEvent.layout.width,
              height: event.nativeEvent.layout.height,
            })
        : undefined;
    const adjustProps = onAccessibilityAdjust
      ? {
          accessible: true,
          accessibilityActions: [{ name: "increment" }, { name: "decrement" }],
          onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => {
            const direction = event.nativeEvent.actionName;
            if (direction === "increment" || direction === "decrement") onAccessibilityAdjust(direction);
          },
        }
      : {};
    const hostProps = {
      nativeID,
      testID,
      onLayout: hostLayout,
      accessibilityRole: toNativeRole(accessibilityRole),
      accessibilityLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-expanded": ariaExpanded,
      "aria-hidden": ariaHidden,
      "aria-valuemin": ariaValueMin,
      "aria-valuemax": ariaValueMax,
      "aria-valuenow": ariaValueNow,
      ...adjustProps,
      accessibilityLiveRegion: liveRegionFor(accessibilityRole),
      accessibilityViewIsModal: ariaModal,
      pointerEvents,
      onKeyDown: androidKeyDown(onKeyDown),
      focusable,
      ...rest,
    } satisfies RNViewProps;
    const preset = detectOverlayMotionPreset(className);
    const hasTransition = hasNativeTransitionClass(className);
    const animatePreset = detectTailwindAnimatePreset(className);
    const customMotion = className?.includes("motion-") && /(?:^|\s)motion-[\w-]+(?:\s|$)/.test(className);
    if (
      customMotion || preset !== null ||
      hasTransition ||
      animatePreset !== null ||
      extracted.motion ||
      hasNativeAnimatedEvent(rest as Record<string, unknown>)
    ) {
      return (
        <MotionView
          viewRef={ref as Ref<ViewInstance>}
          className={className}
          rawStyle={style}
          style={style}
          preset={preset}
          hasTransition={hasTransition}
          animatePreset={animatePreset}
          customMotion={customMotion}
          phase="enter"
          reducedMotion={false}
          resolvedStyle={extracted.resolvedStyle}
          extracted={extracted}
          {...hostProps}
        >
          {children}
        </MotionView>
      );
    }

    return (
      <RNView ref={ref as Ref<ViewInstance>} className={className} style={extracted.resolvedStyle} {...hostProps}>
        {children}
      </RNView>
    );
  },
);
View.displayName = "View";

const Text = forwardRef<BridgeTextRef, TextProps>(
  (
    {
      className,
      style,
      children,
      nativeID,
      testID,
      onPress,
      accessibilityRole,
      accessibilityLabel,
      "aria-hidden": ariaHidden,
      ...rest
    },
    ref,
  ) => (
    <RNText
      ref={ref as Ref<TextInstance>}
      nativeID={nativeID}
      testID={testID}
      accessibilityRole={toNativeRole(accessibilityRole)}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={ariaHidden}
      importantForAccessibility={ariaHidden ? "no-hide-descendants" : undefined}
      onPress={onPress}
      className={className}
      style={resolveNativeStyle(style).resolvedStyle as TextStyle}
      {...rest}
    >
      {children}
    </RNText>
  ),
);
Text.displayName = "Text";

const Pressable = forwardRef<BridgePressableRef, PressableProps>(
  (
    {
      className,
      style,
      children,
      onPress,
      onClick: _onClick,
      asChild,
      type: _buttonType,
      disabled,
      accessibilityLabel,
      accessibilityRole,
      "aria-disabled": ariaDisabled,
      "aria-pressed": ariaPressed,
      "aria-checked": ariaChecked,
      "aria-selected": ariaSelected,
      "aria-expanded": ariaExpanded,
      "aria-controls": ariaControls,
      "aria-labelledby": ariaLabelledBy,
      "aria-valuenow": ariaValueNow,
      "aria-valuemin": ariaValueMin,
      "aria-valuemax": ariaValueMax,
      "aria-current": ariaCurrent,
      "aria-invalid": ariaInvalid,
      "aria-describedby": _ariaDescribedBy,
      onContextMenu,
      onLongPress,
      onKeyDown,
      onLayout,
      focusable,
      hitSlop,
      nativeID,
      testID,
      ...rest
    },
    ref,
  ) => {
    const longPress = onLongPress ?? onContextMenu;
    const resolvedStyle = resolveNativeStyle(style).resolvedStyle;
    if (asChild) {
      return (
        <Slot
          {...rest}
          ref={ref}
          nativeID={nativeID}
          testID={testID}
          className={className}
          style={resolvedStyle}
          accessibilityLabel={accessibilityLabel}
          accessibilityRole={accessibilityRole}
          accessibilityState={toAccessibilityState({
            disabled,
            "aria-checked": ariaChecked,
            "aria-selected": ariaSelected,
            "aria-pressed": ariaPressed,
            "aria-current": ariaCurrent,
            "aria-expanded": ariaExpanded,
          })}
          aria-disabled={ariaDisabled}
          aria-expanded={ariaExpanded}
          aria-controls={ariaControls}
          disabled={disabled}
          focusable={focusable}
          hitSlop={hitSlop}
          onPress={disabled ? undefined : onPress}
          onLongPress={disabled ? undefined : longPress}
          onKeyDown={androidKeyDown(onKeyDown)}
        >
          {children}
        </Slot>
      );
    }
    return (
      <html.button
        id={nativeID}
        data-testid={testID}
        aria-label={accessibilityLabel}
        disabled={disabled}
        tabIndex={tabIndexFor(focusable)}
      >
        {hostRenderer((nativeProps) => (
          <RNPressable
            {...strictHostProps(nativeProps, accessibilityRole)}
            ref={ref as unknown as Ref<PressableInstance>}
            onPress={onPress ? () => onPress() : undefined}
            onLongPress={longPress ? () => longPress() : undefined}
            onLayout={
              onLayout
                ? (event) =>
                    onLayout({
                      width: event.nativeEvent.layout.width,
                      height: event.nativeEvent.layout.height,
                    })
                : undefined
            }
            accessibilityHint={ariaInvalid ? "유효하지 않은 입력" : undefined}
            aria-disabled={ariaDisabled}
            aria-checked={ariaChecked}
            aria-selected={ariaSelected}
            aria-expanded={ariaExpanded}
            aria-labelledby={ariaLabelledBy}
            accessibilityState={toAccessibilityState({
              disabled,
              "aria-checked": ariaChecked,
              "aria-selected": ariaSelected,
              "aria-pressed": ariaPressed,
              "aria-current": ariaCurrent,
              "aria-expanded": ariaExpanded,
            })}
            accessibilityValue={toAccessibilityValue({
              "aria-valuenow": ariaValueNow,
              "aria-valuemin": ariaValueMin,
              "aria-valuemax": ariaValueMax,
            })}
            {...({
              "aria-pressed": ariaPressed,
              "aria-controls": ariaControls,
            } as Record<string, unknown>)}
            hitSlop={hitSlop}
            className={className}
            style={resolvedStyle}
            onKeyDown={androidKeyDown(onKeyDown)}
            {...rest}
          >
            {children}
          </RNPressable>
        ))}
      </html.button>
    );
  },
);
Pressable.displayName = "Pressable";

function shiftKeyFromKeyCase(key: string): boolean {
  return key.length === 1 && key !== key.toLowerCase();
}

const TextInput = forwardRef<BridgeTextInputRef, TextInputProps>(
  (
    {
      className,
      style,
      value,
      defaultValue,
      placeholder,
      editable,
      disabled: _disabled,
      onChangeText,
      nativeID,
      testID,
      accessibilityLabelledBy,
      accessibilityLabel,
      autoFocus,
      secureTextEntry,
      inputMode,
      autoComplete,
      multiline,
      maxLength,
      caretHidden,
      selectionColor,
      underlineColorAndroid,
      onKeyDown,
      onFocus,
      onBlur,
      "aria-invalid": ariaInvalid,
      "aria-describedby": _ariaDescribedBy,
      ...rest
    },
    ref,
  ) => {
    const resolvedStyle = resolveNativeStyle(style).resolvedStyle as TextStyle | undefined;
    const hidden = hasTransparentText(resolvedStyle, className)
      ? hiddenTextNativeProps(resolvedStyle)
      : undefined;
    return (
      <html.input
        id={nativeID}
        data-testid={testID}
        aria-label={accessibilityLabel}
        aria-labelledby={accessibilityLabelledBy}
      >
        {hostRenderer((nativeProps) => (
          <RNTextInput
            {...strictHostProps(nativeProps)}
            ref={ref as Ref<TextInputInstance>}
            accessibilityHint={ariaInvalid ? "유효하지 않은 입력" : undefined}
            className={className}
            style={(hidden?.style ?? resolvedStyle) as TextStyle | undefined}
            value={value}
            defaultValue={defaultValue}
            placeholder={placeholder}
            editable={editable}
            onChangeText={onChangeText}
            autoFocus={autoFocus}
            secureTextEntry={secureTextEntry}
            inputMode={inputMode}
            autoComplete={autoComplete as RNTextInputProps["autoComplete"]}
            multiline={multiline}
            maxLength={maxLength}
            onFocus={onFocus ? () => onFocus() : undefined}
            onBlur={onBlur ? () => onBlur() : undefined}
            onSelectionChange={undefined}
            caretHidden={caretHidden ?? hidden?.caretHidden}
            selectionColor={selectionColor ?? hidden?.selectionColor}
            underlineColorAndroid={underlineColorAndroid ?? hidden?.underlineColorAndroid}
            onKeyPress={
              onKeyDown
                ? (event) => {
                    const key = event.nativeEvent.key;
                    onKeyDown({
                      key,
                      preventDefault: () => {},
                      shiftKey: shiftKeyFromKeyCase(key),
                    });
                  }
                : undefined
            }
            {...rest}
          />
        ))}
      </html.input>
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
      alt: _alt,
      onError,
      accessibilityLabel,
      nativeID,
      testID,
      ...rest
    },
    ref,
  ) => (
    <html.img id={nativeID} data-testid={testID}>
      {hostRenderer((nativeProps) => (
        <RNImage
          {...strictHostProps(nativeProps)}
          ref={ref as Ref<ImageInstance>}
          accessibilityLabel={accessibilityLabel}
          source={source}
          className={className}
          style={resolveNativeStyle(style).resolvedStyle as ImageStyle}
          onError={onError ? () => onError() : undefined}
          {...rest}
        />
      ))}
    </html.img>
  ),
);
Image.displayName = "Image";

export { View, Text, Pressable, TextInput, Image };
