import * as React from "react";
import { Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable, ScrollView, Text, View } from "@unikit-bridge/ui/primitives";

import { tabs } from "@ui-sdk/core/tabs";
import { radioGroup } from "@ui-sdk/core/radio";
import { slider as sliderPrimitive } from "@ui-sdk/core/slider";
import { dialog as dialogPrimitive } from "@ui-sdk/core/dialog";
import {
  SdkDocument,
  dispatchSdkDocumentEvent,
  dispatchSdkWindowEvent,
  fireSdkEvent,
  installSdkEventGlobals,
  sdkKeyHostProps,
  setSdkElementFocusMode,
  setSdkElementPopupMode,
  useSdkPart,
  useSdkPrimitive,
  useSdkSnapshot,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

installSdkEventGlobals();

import {
  focusLabelOf,
  RADIO_LABELS,
  RADIO_PROPS,
  TAB_LABELS,
  TAB_PROPS,
  sendKeyPair,
} from "./uisdk-hwkeys-shared";
import { HardwareKeyPressable } from "./uisdk-hwkeys-host";
import { radioKeys } from "./uisdk-hwkeys-radio";

const tabsKeys = ["ArrowLeft", "ArrowRight", "Home", "End", "Enter", " "];

type Selection = { value: string; stop: string | null };
const readSelection = (state: unknown) => (state as Selection).value;
const readStop = (state: unknown) => (state as Selection).stop;

export function HwTabsDemo({
  onKey,
}: {
  onKey: (line: string) => void;
}) {
  const [focusLabel, setFocusLabel] = React.useState("(없음)");

  const elements = React.useRef(new Map<string, unknown>());
  const register = React.useCallback((key: string, element: unknown) => {
    if (element) elements.current.set(key, element);
    else elements.current.delete(key);
  }, []);

  const instance = useSdkPrimitive(tabs, {
    defaultValue: "a",
    activation: "manual",
    onValueChange: (next: string | null, details: { reason: string }) => {
      onKey(`tabs 값 «${next ?? ""}» 이유:${details.reason}`);
    },
  });
  const list = useSdkPart(instance, "list");
  const value = useSdkSnapshot(instance, readSelection);
  const stop = useSdkSnapshot(instance, readStop);

  // 발송 target — 실제 포커스 항목 우선(웹 keydown 계약), 없으면 stop 항목.
  const currentItem = () => {
    const doc = (globalThis as { document?: { activeElement: unknown } }).document;
    for (const element of elements.current.values()) {
      if (element === doc?.activeElement) return element;
    }
    const { stop, value } = instance.get() as Selection;
    return elements.current.get(stop ?? value);
  };
  const host = sdkKeyHostProps({
    event: () => ({ element: list.sdkElement, target: currentItem() }),
    focusElement: () => currentItem(),
  });
  const readFocus = () => setFocusLabel(focusLabelOf(elements.current));

  return (
    <View className="gap-2">
      <Text className="font-sans text-base font-bold text-foreground">
        TABS(수동 활성화) — 방향키는 포커스, Enter가 선택
      </Text>
      <HardwareKeyPressable
        keys={tabsKeys}
        accessibilityLabel="하드웨어 탭 목록"
        className="flex-row border-b border-border"
        {...host}
        onFocus={() => {
          host.onFocus();
          readFocus();
        }}
        onBlur={() => {
          host.onBlur();
          readFocus();
        }}
        onKeyDown={(event) => {
          host.onKeyDown(event);
          onKey(`tabs ↓${event.key}`);
          readFocus();
        }}
      >
        {TAB_PROPS.map((props) => (
          <HwTabItem
            key={props.value}
            instance={instance}
            props={props}
            label={TAB_LABELS[props.value]}
            register={register}
            onChanged={readFocus}
          />
        ))}
      </HardwareKeyPressable>
      <Text className="font-sans text-xs leading-4 text-muted-foreground">
        value «{value}» · stop {stop === null ? "null" : `«${stop}»`} · 포커스 {focusLabel}
      </Text>
    </View>
  );
}

export function HwTabItem({
  instance,
  props,
  label,
  register,
  onChanged,
}: {
  instance: SdkPrimitiveInstance;
  props: Record<string, unknown>;
  label: string;
  register: (key: string, element: unknown) => void;
  onChanged: () => void;
}) {
  const part = useSdkPart(instance, "tab", props);
  React.useLayoutEffect(() => {
    register(String(props.value), part.sdkElement);
    return () => register(String(props.value), null);
  }, [part.sdkElement, props.value, register]);
  if (!part.showing) return null;
  const disabled = part.domAttrs["aria-disabled"] === "true" || props.disabled === true;
  const tabIndex = part.domAttrs.tabindex;
  return (
    <Pressable
      focusable={false}
      accessibilityLabel={`탭 ${label} — tabindex ${String(tabIndex ?? "?")}`}
      className={`h-10 flex-1 items-center justify-center border-b-2 ${
        disabled ? "opacity-40" : "active:bg-muted/50"
      }`}
      style={{ borderBottomColor: tabIndex === "0" ? "#f54900" : "transparent" }}
      onPress={() => {
        if (part.sdkElement) {
          fireSdkEvent(part.sdkElement, "click", { detail: 1 });
          onChanged();
        }
      }}
    >
      <Text className="font-sans text-xs font-semibold text-foreground">{label}</Text>
    </Pressable>
  );
}

export function HwRadioDemo({ onKey }: { onKey: (line: string) => void }) {
  const [focusLabel, setFocusLabel] = React.useState("(없음)");

  const elements = React.useRef(new Map<string, unknown>());
  const register = React.useCallback((key: string, element: unknown) => {
    if (element) elements.current.set(key, element);
    else elements.current.delete(key);
  }, []);

  const instance = useSdkPrimitive(radioGroup, {
    defaultValue: "a",
    onValueChange: (next: string | null, details?: { reason: string }) => {
      onKey(`radio 값 «${next ?? ""}» 이유:${details?.reason ?? ""}`);
    },
  });
  useSdkPart(instance, "group");
  const value = useSdkSnapshot(instance, readSelection, "group");
  const stop = useSdkSnapshot(instance, readStop, "group");

  const currentItem = () => {
    const doc = (globalThis as { document?: { activeElement: unknown } }).document;
    for (const element of elements.current.values()) {
      if (element === doc?.activeElement) return element;
    }
    const { stop, value } = instance.get() as Selection;
    return elements.current.get(stop ?? value);
  };
  // radio keydown은 항목 요소에 직접(프로브 (11) 대조군과 같은 경로).
  const host = sdkKeyHostProps({
    event: () => ({ element: currentItem() }),
    focusElement: () => currentItem(),
  });
  const readFocus = () => setFocusLabel(focusLabelOf(elements.current));

  return (
    <View className="gap-2">
      <Text className="font-sans text-base font-bold text-foreground">RADIO — 값·포커스 동시 이동</Text>
      <HardwareKeyPressable
        keys={radioKeys}
        accessibilityLabel="하드웨어 라디오 목록"
        className="gap-1"
        {...host}
        onFocus={() => {
          host.onFocus();
          readFocus();
        }}
        onBlur={() => {
          host.onBlur();
          readFocus();
        }}
        onKeyDown={(event) => {
          host.onKeyDown(event);
          onKey(`radio ↓${event.key}`);
          readFocus();
        }}
      >
        {RADIO_PROPS.map((props) => (
          <HwRadioItem
            key={props.value}
            instance={instance}
            props={props}
            label={RADIO_LABELS[props.value]}
            register={register}
            onChanged={readFocus}
          />
        ))}
      </HardwareKeyPressable>
      <Text className="font-sans text-xs leading-4 text-muted-foreground">
        value «{value}» · stop {stop === null ? "null" : `«${stop}»`} · 포커스 {focusLabel}
      </Text>
    </View>
  );
}

export function HwRadioItem({
  instance,
  props,
  label,
  register,
  onChanged,
}: {
  instance: SdkPrimitiveInstance;
  props: Record<string, unknown>;
  label: string;
  register: (key: string, element: unknown) => void;
  onChanged: () => void;
}) {
  const part = useSdkPart(instance, "root", props);
  React.useLayoutEffect(() => {
    register(String(props.value), part.sdkElement);
    return () => register(String(props.value), null);
  }, [part.sdkElement, props.value, register]);
  if (!part.showing) return null;
  const checked = part.domAttrs["aria-checked"] === "true" || part.snapshot.checked === true;
  return (
    <Pressable
      focusable={false}
      accessibilityLabel={label}
      className="h-10 items-center justify-center rounded-lg border bg-background active:bg-muted/50"
      style={{ borderColor: checked ? "#f54900" : undefined }}
      onPress={() => {
        if (part.sdkElement) {
          fireSdkEvent(part.sdkElement, "click", { detail: 1 });
          onChanged();
        }
      }}
    >
      <Text className="font-sans text-xs font-medium text-foreground">{label}</Text>
    </Pressable>
  );
}
