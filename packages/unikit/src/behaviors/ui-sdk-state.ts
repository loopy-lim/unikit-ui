import { SdkEvent, sdkSyntheticEvent } from "./ui-sdk-event";
import type { SdkElement } from "./ui-sdk-element";
import { notifySdkResize } from "./ui-sdk-layout";

let sdkActiveElement: SdkElement | null = null;

export function getSdkActiveElement(): SdkElement | null {
  return sdkActiveElement;
}

export function sdkSetFocus(next: SdkElement | null) {
  const previous = sdkActiveElement;
  if (previous === next) return;
  sdkActiveElement = null;

  if (previous) {
    previous.dispatchEvent(sdkSyntheticEvent("blur", { target: previous }));
    previous.dispatchEvent(sdkSyntheticEvent("focusout", { target: previous }));
    previous.blurObserver?.();
  }
  sdkActiveElement = next;
  if (next) {
    next.dispatchEvent(sdkSyntheticEvent("focus", { target: next }));
    next.dispatchEvent(sdkSyntheticEvent("focusin", { target: next }));
    next.focusObserver?.();
  }
}

let sdkElementAgentMode = false;
let sdkElementPopupMode = false;
let sdkElementFormMode = false;
let sdkElementFocusMode = false;

export function setSdkElementAgentMode(enabled: boolean): void {
  sdkElementAgentMode = enabled;
}

export function setSdkElementPopupMode(enabled: boolean): void {
  sdkElementPopupMode = enabled;
}

export function setSdkElementFormMode(enabled: boolean): void {
  sdkElementFormMode = enabled;
}

export function setSdkElementFocusMode(enabled: boolean): void {
  sdkElementFocusMode = enabled;
}

export function sdkElementConnected(): boolean {
  return (
    sdkElementAgentMode ||
    sdkElementPopupMode ||
    sdkElementFormMode ||
    sdkElementFocusMode
  );
}

export function sdkElementMeasuresRect(): boolean {
  return sdkElementPopupMode || sdkElementFocusMode;
}

export function typeSdkValue(element: SdkElement, text: string): void {
  const descriptor = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(element),
    "value",
  );
  descriptor?.set?.call(element, text);
  element.dispatchEvent(new SdkEvent("input", { bubbles: true, composed: true }));
}

export function installSdkFormGlobals(): void {
  const g = globalThis as Record<string, unknown>;
  for (const name of [
    "HTMLInputElement",
    "HTMLSelectElement",
    "HTMLTextAreaElement",
    "HTMLLabelElement",
    "HTMLButtonElement",
    "HTMLMeterElement",
    "HTMLOutputElement",
    "HTMLProgressElement",
  ]) {
    if (typeof g[name] !== "function") g[name] = class {};
  }
  if (typeof g.Node !== "function") g.Node = class { static ELEMENT_NODE = 1; static TEXT_NODE = 3; };
  if (typeof g.Event !== "function") g.Event = SdkEvent;
}

export type SdkStyleObserver = (key: string, value: string) => void;

export class SdkStyle {
  [key: string]: unknown;
  transformOrigin = "0px 0px";
  transform = "none";
  observer?: SdkStyleObserver;
  setProperty(key: string, value: string) {
    if (this[key] !== value) {
      this.observer?.(key, value);
    }
    this[key] = value;
  }
  getPropertyValue(key: string) {
    return typeof this[key] === "string" ? (this[key] as string) : "";
  }
  getPropertyPriority() {
    return "";
  }
  removeProperty(key: string) {
    delete this[key];
  }
}

export function setSdkRect(
  element: SdkElement,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const rect = element.rect;
  const resized = rect.width !== width || rect.height !== height;
  rect.x = x;
  rect.y = y;
  rect.width = width;
  rect.height = height;
  rect.top = y;
  rect.left = x;
  rect.right = x + width;
  rect.bottom = y + height;
  if (resized) notifySdkResize(element);
}

export type SdkViewportReader = () => { width: number; height: number };

let sdkViewport: SdkViewportReader = () => ({ width: 0, height: 0 });

export function setSdkViewport(read: SdkViewportReader): void {
  sdkViewport = read;
}

export function readSdkViewport(): { width: number; height: number } {
  return sdkViewport();
}
