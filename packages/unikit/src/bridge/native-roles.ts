import { Platform } from "react-native";

import type {
  BridgeKeyEvent,
  BridgeRole,
  PressableProps,
} from "./types";

export const RN_VALID_ROLES = new Set([
  "none", "button", "link", "search", "image", "keyboardkey", "text",
  "adjustable", "imagebutton", "header", "summary", "alert", "checkbox",
  "combobox", "menu", "menubar", "menuitem", "progressbar", "radio",
  "radiogroup", "scrollbar", "spinbutton", "switch", "tab", "tablist",
  "timer", "toolbar",
]);

export const RN_ROLE_FALLBACK: Partial<Record<BridgeRole, string>> = {

  dialog: "alert",
  alertdialog: "alert",

  heading: "header",

  slider: "adjustable",
};

export const toNativeRole = (role?: BridgeRole) => {
  if (!role) return undefined;
  if (RN_VALID_ROLES.has(role)) return role;
  return RN_ROLE_FALLBACK[role] ?? "none";
};

export type NativeKeyDownLike = {
  nativeEvent: {
    key: string;
    ctrlKey?: boolean;
    altKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
  };
  preventDefault: () => void;
  stopPropagation: () => void;
};

export const toBridgeKeyEvent = (event: NativeKeyDownLike): BridgeKeyEvent => ({
  key: event.nativeEvent.key,
  ctrlKey: event.nativeEvent.ctrlKey,
  altKey: event.nativeEvent.altKey,
  metaKey: event.nativeEvent.metaKey,
  shiftKey: event.nativeEvent.shiftKey,
  preventDefault: () => event.preventDefault(),
  stopPropagation: () => event.stopPropagation(),
});

export const androidKeyDown = (onKeyDown?: (event: BridgeKeyEvent) => void) =>
  onKeyDown && Platform.OS === "android"
    ? (event: NativeKeyDownLike) => onKeyDown(toBridgeKeyEvent(event))
    : undefined;

export function toAccessibilityState(props: {
  disabled?: boolean;
  "aria-checked"?: boolean | "mixed";
  "aria-selected"?: boolean;
  "aria-pressed"?: boolean;
  "aria-current"?: PressableProps["aria-current"];
  "aria-expanded"?: boolean;
}) {
  const state: {
    disabled?: boolean;
    checked?: boolean | "mixed";
    selected?: boolean;
    expanded?: boolean;
  } = {};
  if (props.disabled !== undefined) state.disabled = props.disabled;
  if (props["aria-checked"] !== undefined) state.checked = props["aria-checked"];
  const selected =
    props["aria-selected"] ??
    props["aria-pressed"] ??
    (props["aria-current"] !== undefined && props["aria-current"] !== false
      ? true
      : undefined);
  if (selected !== undefined) state.selected = selected;
  if (props["aria-expanded"] !== undefined) state.expanded = props["aria-expanded"];
  return Object.keys(state).length > 0 ? state : undefined;
}

export function toAccessibilityValue(props: {
  "aria-valuenow"?: number;
  "aria-valuemin"?: number;
  "aria-valuemax"?: number;
}) {
  const value: { min?: number; max?: number; now?: number } = {};
  if (props["aria-valuemin"] !== undefined) value.min = props["aria-valuemin"];
  if (props["aria-valuemax"] !== undefined) value.max = props["aria-valuemax"];
  if (props["aria-valuenow"] !== undefined) value.now = props["aria-valuenow"];
  return Object.keys(value).length > 0 ? value : undefined;
}
