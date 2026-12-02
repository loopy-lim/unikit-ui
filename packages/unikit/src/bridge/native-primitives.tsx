import { forwardRef, type Ref } from "react";
import { html } from "react-strict-dom";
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
import {
  fallbackAccessibilityRole,
  hostRenderer,
  strictDomButtonRole,
  strictDomRole,
  strictHostProps,
  tabIndexFor,
} from "./native-strict-dom";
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
      const rnProps = {
        nativeID,
        testID,
        onLayout: hostLayout,
        accessibilityRole: toNativeRole(accessibilityRole),
        accessibilityLabel,
        accessibilityLabelledBy: ariaLabelledBy,
        ...adjustProps,
        accessibilityLiveRegion: liveRegionFor(accessibilityRole),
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
      <html.div
        id={nativeID}
        data-testid={testID}
        role={strictDomRole(accessibilityRole)}
        aria-label={accessibilityLabel}
        aria-labelledby={ariaLabelledBy}
        aria-live={liveRegionFor(accessibilityRole)}
        aria-hidden={ariaHidden}
        aria-modal={ariaModal}
        aria-expanded={ariaExpanded}
        aria-valuenow={ariaValueNow}
        aria-valuemin={ariaValueMin}
        aria-valuemax={ariaValueMax}
        tabIndex={tabIndexFor(focusable)}
      >
        {hostRenderer((nativeProps) => (
          <RNView
            {...strictHostProps(nativeProps)}
            ref={ref as Ref<ViewInstance>}
            accessibilityRole={fallbackAccessibilityRole(accessibilityRole)}
            className={className}
            style={extracted.resolvedStyle}
            onLayout={hostLayout}
            {...adjustProps}
            pointerEvents={pointerEvents}
            onKeyDown={androidKeyDown(onKeyDown)}
            {...rest}
          >
            {children}
          </RNView>
        ))}
      </html.div>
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
    <html.span
      id={nativeID}
      data-testid={testID}
      role={strictDomRole(accessibilityRole)}
      aria-label={accessibilityLabel}
      aria-hidden={ariaHidden}
    >
      {hostRenderer((nativeProps) => (
        <RNText
          {...strictHostProps(nativeProps)}
          ref={ref as Ref<TextInstance>}
          accessibilityRole={fallbackAccessibilityRole(accessibilityRole)}
          onPress={onPress}
          className={className}
          style={resolveNativeStyle(style).resolvedStyle as TextStyle}
          {...rest}
        >
          {children}
        </RNText>
      ))}
    </html.span>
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
        role={strictDomButtonRole(accessibilityRole)}
        aria-label={accessibilityLabel}
        disabled={disabled}
        tabIndex={tabIndexFor(focusable)}
      >
        {hostRenderer((nativeProps) => (
          <RNPressable
            {...strictHostProps(nativeProps)}
            ref={ref as unknown as Ref<PressableInstance>}
            accessibilityRole={fallbackAccessibilityRole(accessibilityRole)}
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
      onKeyDown,
      onFocus,
      onBlur,
      "aria-invalid": ariaInvalid,
      "aria-describedby": _ariaDescribedBy,
      ...rest
    },
    ref,
  ) => (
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
          onSelectionChange={undefined}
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
