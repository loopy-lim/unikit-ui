import type { SdkSyntheticEventInit } from "./ui-sdk-event";
import { fireSdkEvent, isSdkElement } from "./ui-sdk-element";
import { SdkDocument } from "./ui-sdk-document";

type Attrs = Record<string, string | undefined>;

const ELEMENT_ROLES: Record<string, string | undefined> = {

  button: "button",
};

export type SdkBridgeProps = {
  className: string | undefined;
  accessibilityRole: string | undefined;
  accessibilityLabel: string | undefined;
  disabled: boolean | undefined;
  "aria-pressed"?: boolean;
  "aria-checked"?: boolean;
  "aria-selected"?: boolean;
  "aria-expanded"?: boolean;
  "aria-invalid"?: boolean;
};

const ariaFlag = (value: string | undefined) =>
  value === undefined ? undefined : value === "true";

export type SdkHostKeyEvent = {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  repeat?: boolean;
};

export type SdkKeyHostProps = {

  focusable: true;
  onKeyDown: (event: SdkHostKeyEvent) => void;
  onKeyUp: (event: SdkHostKeyEvent) => void;

  onFocus: () => void;

  onBlur: () => void;
};

export function sdkKeyHostProps(options: {

  event: () => { element: unknown; target?: unknown };

  focusElement?: () => unknown;
}): SdkKeyHostProps {
  const send = (type: "keydown" | "keyup", source: SdkHostKeyEvent) => {
    const { element, target } = options.event();
    if (!isSdkElement(element)) return;
    fireSdkEvent(element, type, {
      key: source.key,
      ctrlKey: source.ctrlKey === true,
      altKey: source.altKey === true,
      metaKey: source.metaKey === true,
      shiftKey: source.shiftKey === true,
      repeat: source.repeat === true,
      ...(target !== undefined ? { target } : {}),
    });
  };
  return {
    focusable: true,
    onKeyDown: (event) => send("keydown", event),
    onKeyUp: (event) => send("keyup", event),
    onFocus: () => {
      const el = options.focusElement?.();
      if (isSdkElement(el)) el.focus();
    },
    onBlur: () => {
      const el = options.focusElement?.();
      if (isSdkElement(el) && el === SdkDocument.activeElement) el.blur();
    },
  };
}

export function sdkBridgeProps(domAttrs: Attrs, element: unknown): SdkBridgeProps {
  const role = domAttrs.role ?? ELEMENT_ROLES[String(element)];
  return {
    className: domAttrs.class,
    accessibilityRole: role,
    accessibilityLabel: domAttrs["aria-label"],
    disabled:
      domAttrs["aria-disabled"] === "true" || domAttrs.disabled !== undefined
        ? true
        : undefined,
    "aria-pressed": ariaFlag(domAttrs["aria-pressed"]),
    "aria-checked": ariaFlag(domAttrs["aria-checked"]),
    "aria-selected": ariaFlag(domAttrs["aria-selected"]),
    "aria-expanded": ariaFlag(domAttrs["aria-expanded"]),
    "aria-invalid": ariaFlag(domAttrs["aria-invalid"]),
  };
}
