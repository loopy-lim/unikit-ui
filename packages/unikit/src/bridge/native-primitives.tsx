import { forwardRef, type Ref } from "react";
import {
  Image as RNImage,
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
} from "react-native";

import {
  detectOverlayMotionPreset,
  detectTailwindAnimatePreset,
  hasNativeTransitionClass,
} from "./motion-registry";
import { MotionView, hasNativeAnimatedEvent } from "./native-motion";
import {
  androidKeyDown,
  toAccessibilityState,
  toAccessibilityValue,
  toNativeRole,
} from "./native-roles";
import { resolveNativeStyle } from "./native-style";
import { Slot } from "./slot";
import type {
  BridgeImageRef,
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
      "aria-describedby": _ariaDescribedBy,
      "aria-valuenow": ariaValueNow,
      "aria-valuemin": ariaValueMin,
      "aria-valuemax": ariaValueMax,
      "aria-expanded": _ariaExpanded,
      "aria-controls": _ariaControls,
      "aria-labelledby": ariaLabelledBy,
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
    const liveRegion =
      accessibilityRole === "alert"
        ? "assertive"
        : accessibilityRole === "status"
          ? "polite"
          : undefined;
    const rnProps = {
      nativeID,
      testID,
      onLayout: onLayout
        ? (event: { nativeEvent: { layout: { width: number; height: number } } }) =>
            onLayout({
              width: event.nativeEvent.layout.width,
              height: event.nativeEvent.layout.height,
            })
        : undefined,
      accessibilityRole: toNativeRole(accessibilityRole),
      accessibilityLabel,
      accessibilityLabelledBy: ariaLabelledBy,
      accessible: onAccessibilityAdjust ? true : undefined,
      accessibilityActions: onAccessibilityAdjust ? [{ name: "increment" }, { name: "decrement" }] : undefined,
      onAccessibilityAction: onAccessibilityAdjust ? (event: { nativeEvent: { actionName: string } }) => {
        const direction = event.nativeEvent.actionName;
        if (direction === "increment" || direction === "decrement") onAccessibilityAdjust(direction);
      } : undefined,
      accessibilityLiveRegion: liveRegion,
      "aria-hidden": ariaHidden,
      accessibilityElementsHidden: ariaHidden,
      accessibilityViewIsModal: ariaModal,
      accessibilityValue: toAccessibilityValue({
        "aria-valuenow": ariaValueNow,
        "aria-valuemin": ariaValueMin,
        "aria-valuemax": ariaValueMax,
      }),
      pointerEvents,
      onKeyDown: androidKeyDown(onKeyDown),
      focusable,
      ...rest,
    };

    const preset = detectOverlayMotionPreset(className);
    const hasTransition = hasNativeTransitionClass(className);
    const animatePreset = detectTailwindAnimatePreset(className);
    if (
      preset !== null ||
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
          phase="enter"
          reducedMotion={false}
          resolvedStyle={extracted.resolvedStyle}
          extracted={extracted}
          {...(rnProps as Record<string, unknown>)}
        >
          {children}
        </MotionView>
      );
    }

    return (
      <RNView
        ref={ref as Ref<ViewInstance>}
        className={className}
        style={extracted.resolvedStyle}
        {...(rnProps as Record<string, unknown>)}
      >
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
      onPress={onPress}
      accessibilityRole={toNativeRole(accessibilityRole)}
      accessibilityLabel={accessibilityLabel}

      accessibilityElementsHidden={ariaHidden}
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
    if (asChild) {
      return (
        <Slot
          {...rest}
          ref={ref}
          nativeID={nativeID}
          testID={testID}
          className={className}
          style={resolveNativeStyle(style).resolvedStyle}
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
      <RNPressable

        ref={ref as unknown as Ref<PressableInstance>}
        nativeID={nativeID}
        testID={testID}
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
        disabled={disabled}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={ariaInvalid ? "유효하지 않은 입력" : undefined}
        accessibilityRole={toNativeRole(accessibilityRole)}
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
        style={resolveNativeStyle(style).resolvedStyle}
        onKeyDown={androidKeyDown(onKeyDown)}
        focusable={focusable}
        {...rest}
      >
        {children}
      </RNPressable>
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
      autoFocus,
      secureTextEntry,
      inputMode,
      autoComplete,
      multiline,
      maxLength,
      onKeyDown,
      onFocus,
      onBlur,
      "aria-invalid": ariaInvalid,
      "aria-describedby": _ariaDescribedBy,
      ...rest
    },
    ref,
  ) => (
    <RNTextInput
      ref={ref as Ref<TextInputInstance>}
      nativeID={nativeID}
      testID={testID}
      accessibilityLabelledBy={accessibilityLabelledBy}
      accessibilityHint={ariaInvalid ? "유효하지 않은 입력" : undefined}
      className={className}
      style={resolveNativeStyle(style).resolvedStyle as TextStyle}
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
  ),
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
    <RNImage
      ref={ref as Ref<ImageInstance>}
      nativeID={nativeID}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      source={source}
      className={className}
      style={resolveNativeStyle(style).resolvedStyle as ImageStyle}
      onError={onError ? () => onError() : undefined}
      {...rest}
    />
  ),
);
Image.displayName = "Image";

export { View, Text, Pressable, TextInput, Image };
