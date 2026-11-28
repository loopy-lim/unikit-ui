import {
  SdkEvent,
  SdkEventTarget,
  setSdkComposedPathResolver,
} from "./ui-sdk-event";
import {
  SdkElement,
  bindSdkDocumentInstances,
  composedPathOf,
  isSdkElement,
  sdkCssEscape,
  sdkDispatch,
} from "./ui-sdk-element";
import { getSdkActiveElement, installSdkFormGlobals, readSdkViewport, SdkStyle } from "./ui-sdk-state";

export class SdkDocumentClass extends SdkEventTarget {

  readonly body: SdkElement = new SdkElement("body");

  readonly documentElement: SdkElement = new SdkElement("html");
  pointerLockElement: unknown = null;
  exitPointerLock() {}
  constructor() {
    super();
    for (const key of ["clientWidth", "offsetWidth", "scrollWidth"] as const) {
      Object.defineProperty(this.documentElement, key, {
        get: () => readSdkViewport().width,
        configurable: true,
      });
    }
    for (const key of ["clientHeight", "offsetHeight", "scrollHeight"] as const) {
      Object.defineProperty(this.documentElement, key, {
        get: () => readSdkViewport().height,
        configurable: true,
      });
    }
  }
  get defaultView(): SdkWindowClass {
    return SdkWindow;
  }

  get activeElement(): SdkElement | null {
    return getSdkActiveElement();
  }
  get hidden() {
    return false;
  }
  hasFocus() {
    return true;
  }

  getSelection() {
    return null;
  }
  getElementById(): SdkElement | null {
    return null;
  }
  querySelector(): SdkElement | null {
    return null;
  }
  querySelectorAll(): SdkElement[] {
    return [];
  }

  createElement(tag: string): SdkElement {
    return new SdkElement(tag);
  }

  createTreeWalker() {
    return { nextNode: () => null };
  }
  dispatchEvent(event: SdkEvent): boolean {
    sdkDispatch(this, event);
    return !(event.cancelable && event.defaultPrevented);
  }
}

export class SdkWindowClass extends SdkEventTarget {
  visualViewport: unknown = null;
  get document(): SdkDocumentClass {
    return SdkDocument;
  }

  getComputedStyle(element: unknown): SdkStyle {
    if (isSdkElement(element)) return element.style;
    const style = (element as { style?: unknown } | null | undefined)?.style;
    return typeof style === "object" && style !== null && "setProperty" in style
      ? (style as SdkStyle)
      : new SdkStyle();
  }
  get innerWidth() {
    return readSdkViewport().width;
  }
  get innerHeight() {
    return readSdkViewport().height;
  }
  scrollY = 0;
  scrollX = 0;

  requestAnimationFrame(callback: (time: number) => void): number {
    if (typeof requestAnimationFrame === "function") {
      return requestAnimationFrame(callback);
    }
    return setTimeout(() => callback(Date.now()), 16) as unknown as number;
  }
  cancelAnimationFrame(handle: number) {
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(handle);
    else clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
  }

  setTimeout(callback: (...args: unknown[]) => void, ms?: number, ...args: unknown[]): number {
    return (setTimeout as (...a: unknown[]) => number)(callback, ms, ...args);
  }
  clearTimeout(handle: unknown) {
    (clearTimeout as (h: unknown) => void)(handle);
  }
  dispatchEvent(event: SdkEvent): boolean {
    sdkDispatch(this, event);
    return !(event.cancelable && event.defaultPrevented);
  }
}

export const SdkDocument: SdkDocumentClass = new SdkDocumentClass();
export const SdkWindow: SdkWindowClass = new SdkWindowClass();

bindSdkDocumentInstances(SdkDocument, SdkWindow);
setSdkComposedPathResolver((target) => composedPathOf(target));

function sdkDefine(target: Record<string, unknown>, key: string, value: unknown): void {
  try {
    Object.defineProperty(target, key, { value, configurable: true, writable: true });
  } catch {
    target[key] = value;
  }
}

function sdkDefineGetter(target: Record<string, unknown>, key: string, get: () => number): void {
  try {
    Object.defineProperty(target, key, { get, configurable: true });
  } catch {

  }
}

let sdkEventGlobalsInstalled = false;

export function installSdkEventGlobals(): void {
  const g = globalThis as Record<string, unknown>;
  if (sdkEventGlobalsInstalled) return;
  sdkEventGlobalsInstalled = true;
  if (typeof g.Document === "function" && g.document instanceof g.Document) return;

  installSdkFormGlobals();

  for (const name of [
    "Element",
    "HTMLElement",
    "ShadowRoot",
    "Document",
    "HTMLFormElement",
    "HTMLFieldSetElement",
    "HTMLDialogElement",
    "HTMLAnchorElement",
  ]) {
    if (typeof g[name] !== "function") g[name] = class {};
  }
  for (const name of ["MouseEvent", "KeyboardEvent", "PointerEvent"]) {
    if (typeof g[name] !== "function") g[name] = SdkEvent;
  }

  g.Event = SdkEvent;
  if (typeof g.InputEvent !== "function") g.InputEvent = SdkEvent;
  if (typeof g.NodeFilter === "undefined") g.NodeFilter = { SHOW_TEXT: 4 };
  if (typeof g.CSS !== "object" || g.CSS === null) {
    g.CSS = { escape: sdkCssEscape, supports: () => false };
  }

  g.document = SdkDocument;
  if (typeof g.window === "undefined") {

    g.window = SdkWindow;
  } else {

    const win = g.window as Record<string, unknown>;
    for (const name of ["addEventListener", "removeEventListener", "dispatchEvent"] as const) {
      sdkDefine(win, name, (SdkWindow[name] as (...args: unknown[]) => unknown).bind(SdkWindow));
    }
    if (typeof win.getComputedStyle !== "function") {
      sdkDefine(win, "getComputedStyle", SdkWindow.getComputedStyle.bind(SdkWindow));
    }
    if (typeof win.innerWidth !== "number") {
      sdkDefineGetter(win, "innerWidth", () => SdkWindow.innerWidth);
    }
    if (typeof win.innerHeight !== "number") {
      sdkDefineGetter(win, "innerHeight", () => SdkWindow.innerHeight);
    }
    if (win.visualViewport === undefined) sdkDefine(win, "visualViewport", null);
  }

  if (typeof g.getComputedStyle !== "function") {
    g.getComputedStyle = SdkWindow.getComputedStyle.bind(SdkWindow);
  }
}
