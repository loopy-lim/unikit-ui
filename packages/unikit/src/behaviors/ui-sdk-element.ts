import { handlers, ref } from "@ui-sdk/core/renderer";

import {
  SdkEvent,
  SdkEventTarget,
  sdkSyntheticEvent,
  type SdkSyntheticEventInit,
} from "./ui-sdk-event";
import type { SdkDocumentClass, SdkWindowClass } from "./ui-sdk-document";
import { SdkCanvas } from "./ui-sdk-canvas";
import { SdkResizeObserver, setSdkScrollOffset, type SdkScrollRequest } from "./ui-sdk-layout";
import { appendSdkChildren, compareSdkTreePosition, findSdkDescendants, isSdkTreeMember, linkSdkElement, removeSdkElement, replaceSdkContent, SdkTextNode, sdkMatchesSelector, sdkParentOf, sdkRootOf } from "./ui-sdk-tree";
import { assertSdkObserverGlobalsReplaceable, replaceSdkObserver, sdkMutation, SdkMutationObserver } from "./ui-sdk-mutation";
import {
  getSdkActiveElement,
  sdkElementConnected,
  sdkElementMeasuresRect,
  sdkSetFocus,
  SdkStyle,
} from "./ui-sdk-state";

export type SdkPrimitiveInstance = {
  id: string;

  get(): unknown;

  readonly api?: Record<string, unknown>;
  setOptions(options: Record<string, unknown>): void;
  part(
    slot: string,
    props?: Record<string, unknown>,
    acquire?: boolean,
  ): SdkPart;
  destroy(): void;
};

export type SdkPart = {
  readonly slot: string;
  readonly key: string;
  readonly id: string;
};

type Attrs = Record<string, string | undefined>;

const HOST = { by: "framework", attaches: ["click", "keydown", "keyup"] } as const;

type SdkNode = SdkElement | SdkDocumentClass | SdkWindowClass;

const sdkDocumentRef: { document: SdkDocumentClass | null; window: SdkWindowClass | null } = {
  document: null,
  window: null,
};

export function bindSdkDocumentInstances(
  document: SdkDocumentClass,
  window: SdkWindowClass,
): void {
  sdkDocumentRef.document = document;
  sdkDocumentRef.window = window;
}

type SdkPartRecord = { part: unknown };

const sdkParts = new WeakMap<SdkElement, SdkPartRecord>();

export function isSdkElement(node: unknown): node is SdkElement {
  return node instanceof SdkElement;
}

export function composedPathOf(target: unknown): SdkNode[] {
  if (!isSdkElement(target) && target !== sdkDocumentRef.document && target !== sdkDocumentRef.window) {
    return [];
  }
  const path: SdkNode[] = [target as SdkNode];
  if (isSdkElement(target)) {
    let at: SdkElement | undefined = target;
    while (at?.parentElement) {
      at = at.parentElement;
      path.push(at);
    }
    if (sdkReachesDocument(target)) path.push(sdkDocumentRef.document as SdkNode, sdkDocumentRef.window as SdkNode);
  } else if (target === sdkDocumentRef.document) {
    path.push(sdkDocumentRef.window as SdkNode);
  }
  return path;
}

function runKernelHandlers(node: SdkNode, event: SdkEvent) {
  if (!isSdkElement(node) || event.immediateStopped) return;
  if (!HOST.attaches.includes(event.type as (typeof HOST.attaches)[number])) return;
  const record = sdkParts.get(node);
  if (!record) return;
  const map = handlers(record.part as never) as Record<string, ((event: SdkEvent) => void) | undefined>;
  map[event.type]?.(event);
}

export function sdkDispatch(target: SdkNode, event: SdkEvent, container?: SdkElement): SdkEvent {
  if (event.target == null) event.target = target;
  const path = composedPathOf(target);
  const finish = () => {
    event.currentTarget = null;
    return event;
  };
  for (let i = path.length - 1; i >= 1; i--) {
    event.currentTarget = path[i];
    path[i].runCapture(event);

    if (event.immediateStopped || event.cancelBubble) return finish();
  }
  event.currentTarget = target;
  target.runTarget(event);
  if (!event.immediateStopped) runKernelHandlers(target, event);
  if (!event.bubbles || event.cancelBubble || event.immediateStopped) return finish();
  const ancestors = path.slice(1);
  if (container && container !== target && !ancestors.includes(container) && isSdkBridgeTarget(target)) {
    ancestors.unshift(container);
  }
  for (const node of ancestors) {
    event.currentTarget = node;
    node.runBubble(event);
    if (!event.immediateStopped) runKernelHandlers(node, event);
    if (event.immediateStopped || event.cancelBubble) break;
  }
  return finish();
}

function sdkReachesDocument(element: SdkElement): boolean {
  const root = sdkRootOf(element);
  return (element.ownerDocument?.body.contains(root) ?? false) || (!isSdkTreeMember(root) && sdkParts.has(root));
}

function isSdkBridgeTarget(target: SdkNode): boolean {
  return isSdkElement(target) && sdkParentOf(target) === undefined && sdkReachesDocument(target);
}

export function fireSdkEvent(
  element: SdkElement,
  type: string,
  init: SdkSyntheticEventInit = {},
): SdkEvent {
  const target = isSdkElement(init.target) ? init.target : element;
  return sdkDispatch(target, sdkSyntheticEvent(type, init), target === element ? undefined : element);
}

export function dispatchSdkDocumentEvent(type: string, init: SdkSyntheticEventInit = {}): SdkEvent {
  return sdkDispatch(
    isSdkElement(init.target) ? init.target : (sdkDocumentRef.document as SdkNode),
    sdkSyntheticEvent(type, init),
  );
}

export function dispatchSdkWindowEvent(type: string, init: SdkSyntheticEventInit = {}): SdkEvent {
  return sdkDispatch(
    isSdkElement(init.target) ? init.target : (sdkDocumentRef.window as SdkNode),
    sdkSyntheticEvent(type, init),
  );
}

export function bindSdkPart(
  part: unknown,
  props: Record<string, unknown>,
  domAttrs: Attrs,
  tag = "unknown",
): { element: SdkElement; unbind: () => void } {
  assertSdkObserverGlobalsReplaceable();
  const restoreMutation = replaceSdkObserver("MutationObserver", SdkMutationObserver);
  let restoreResize: (() => void) | undefined;
  try {
    restoreResize = replaceSdkObserver("ResizeObserver", SdkResizeObserver);
    const element = new SdkElement(tag);

    const agentLabel = props["aria-label"] ?? props.accessibilityLabel;
    if (typeof agentLabel === "string" && agentLabel !== "") {
      element.setAttribute("aria-label", agentLabel);
    }

    for (const [name, value] of Object.entries(domAttrs)) {
      if (value !== undefined && value !== null) {
        element.setAttribute(name, value);
      }
    }
    const bindRef = ref(part as never, HOST) as (el: unknown) => void;
    sdkParts.set(element, { part });
    try {
      bindRef(element);
    } catch (error) {
      sdkParts.delete(element);
      throw error;
    }
    return {
      element,
      unbind() {
        if (getSdkActiveElement() === element) sdkSetFocus(null);
        element.remove();
        sdkParts.delete(element);
        bindRef(null);
      },
    };
  } finally {
    restoreResize?.();
    restoreMutation();
  }
}

let sdkSequence = 0;

function sdkCssEscape(value: string): string {
  return String(value).replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`);
}

export { sdkCssEscape };

export class SdkElement extends SdkEventTarget {

  get isConnected() {
    const root = sdkRootOf(this);
    return (this.ownerDocument?.body.contains(root) ?? false) || (!isSdkTreeMember(root) && sdkParts.has(root) && sdkElementConnected());
  }

  nodeType = 1;
  readonly sdkVirtualElement = true;
  tagName: string;

  localName: string;

  get parentElement(): SdkElement | undefined {
    return sdkParentOf(this);
  }
  set parentElement(parent: SdkElement | undefined) {
    linkSdkElement(this, parent);
  }
  nextElementSibling: SdkElement | undefined = undefined;
  previousElementSibling: SdkElement | undefined = undefined;

  readonly #sequence = ++sdkSequence;

  get ownerDocument(): SdkDocumentClass {
    return sdkDocumentRef.document as SdkDocumentClass;
  }

  get parentNode(): SdkElement | SdkDocumentClass | null {
    const parent = sdkParentOf(this);
    if (parent) return parent;
    const body = this.ownerDocument?.body;
    return body && body !== this && this.isConnected && !isSdkTreeMember(this) ? body : null;
  }

  offsetLeft = 0;
  offsetTop = 0;

  hidden = false;

  inert = false;

  tabIndex = -1;

  scrollWidth = 0;
  scrollHeight = 0;
  scrollLeft = 0;
  scrollTop = 0;
  scrollObserver?: (request: SdkScrollRequest) => void;

  readonly canvas?: SdkCanvas;

  focusObserver?: () => void;
  blurObserver?: () => void;

  style = new SdkStyle();

  rect = {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  };
  private attributes = new Map<string, string>();
  constructor(tag: string) {
    super();
    this.tagName = tag.toUpperCase();
    this.localName = tag.toLowerCase();
    if (this.localName === "canvas") this.canvas = new SdkCanvas();
  }

  get width() { return this.canvas?.width ?? 0; }
  set width(width: number) { if (this.canvas) this.canvas.width = width; }
  get height() { return this.canvas?.height ?? 0; }
  set height(height: number) { if (this.canvas) this.canvas.height = height; }
  getContext(...args: Parameters<SdkCanvas["getContext"]>) {
    return this.canvas?.getContext(...args) ?? null;
  }

  setAttribute(name: string, value = "") {
    const text = String(value);
    if (this.attributes.get(name) === text) return;
    this.attributes.set(name, text);
    if (name === "id") this.id = text;
    if (name === "tabindex") this.tabIndex = Number(value);
    sdkMutation({ target: this, type: "attributes", attributeName: name });
  }
  removeAttribute(name: string) {
    if (!this.attributes.delete(name)) return;
    if (name === "id") this.id = "";
    if (name === "tabindex") this.tabIndex = -1;
    sdkMutation({ target: this, type: "attributes", attributeName: name });
  }
  toggleAttribute(name: string, force?: boolean) {
    const present = force ?? !this.attributes.has(name);
    if (present) this.setAttribute(name, "");
    else this.removeAttribute(name);
    return present;
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  getAttribute(name: string) {
    return this.attributes.has(name) ? this.attributes.get(name) ?? "" : null;
  }

  compareDocumentPosition(other: unknown): number {
    if (!isSdkElement(other) || other === this) return 0;
    return compareSdkTreePosition(this, other, element => element.#sequence);
  }

  contains(other: unknown): boolean {
    let at: SdkElement | undefined = isSdkElement(other) ? other : undefined;
    while (at) {
      if (at === this) return true;
      at = at.parentElement;
    }
    return false;
  }

  matches(selector: string): boolean {
    return sdkMatchesSelector(this, selector);
  }

  showPopover() {}
  hidePopover() {}

  closest(selector: string): SdkElement | null {
    let at: SdkElement | undefined = this;
    while (at) {
      if (sdkMatchesSelector(at, selector)) return at;
      at = at.parentElement;
    }
    return null;
  }
  querySelector(selector: string): SdkElement | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  querySelectorAll(selector: string): SdkElement[] {
    return findSdkDescendants(this, node => node.matches(selector));
  }

  getRootNode(): SdkDocumentClass | SdkElement {
    return sdkReachesDocument(this) ? this.ownerDocument : sdkRootOf(this);
  }

  scrollTo({ left = this.scrollLeft, top = this.scrollTop, behavior }: { left?: number; top?: number; behavior?: string } = {}) {
    const span = Math.max(0, this.scrollWidth - this.clientWidth);
    const x = Math.max(-span, Math.min(span, left));
    const y = Math.max(0, Math.min(Math.max(0, this.scrollHeight - this.clientHeight), top));
    setSdkScrollOffset(this, x, y);
    this.scrollObserver?.({ x, y, animated: behavior === "smooth" });
  }

  getAnimations() {
    return [];
  }

  setPointerCapture() {}
  releasePointerCapture() {}
  hasPointerCapture() {
    return false;
  }
  cloneNode() {
    return new SdkElement(this.localName);
  }

  focus() {
    if (this.isConnected) sdkSetFocus(this);
  }
  blur() {
    if (getSdkActiveElement() === this) sdkSetFocus(null);
  }

  click() {
    this.dispatchEvent(sdkSyntheticEvent("click", { detail: 0, isTrusted: false }));
  }

  readonly children: SdkElement[] = [];
  #text: SdkTextNode | null = null;
  get textNode() {
    return this.#text;
  }
  get childNodes() {
    return this.#text ? [this.#text, ...this.children] : this.children;
  }
  append(...children: SdkElement[]) { appendSdkChildren(this, children); }
  remove() { removeSdkElement(this); }
  get textContent() {
    return (this.#text?.data ?? "") + this.children.map(child => child.textContent).join("");
  }
  set textContent(text: string) {
    const next = text === "" ? null : new SdkTextNode(this, text);
    if (next?.data === this.#text?.data && this.children.length === 0) return;
    replaceSdkContent(this, this.#text, next);
    this.#text = next;
    if (next && this.hasAttribute("data-ui-sdk-announcer") && this.isConnected) this.ownerDocument.publishAnnouncement(next.data);
  }

  checkVisibility() {
    return (
      !this.hidden &&
      !this.hasAttribute("hidden") &&
      this.getAttribute("aria-hidden") !== "true"
    );
  }

  getBoundingClientRect() {
    if (!sdkElementMeasuresRect() && this.rect.width === 0 && this.rect.height === 0) {
      return { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 };
    }
    const styleLeft = this.style.left;
    const styleTop = this.style.top;
    const left = typeof styleLeft === "string" ? parseFloat(styleLeft) || 0 : 0;
    const top = typeof styleTop === "string" ? parseFloat(styleTop) || 0 : 0;
    const x = styleLeft !== undefined ? left : this.rect.x;
    const y = styleTop !== undefined ? top : this.rect.y;
    return {
      x,
      y,
      width: this.rect.width,
      height: this.rect.height,
      top: y,
      left: x,
      right: x + this.rect.width,
      bottom: y + this.rect.height,
    };
  }

  getClientRects() {
    return [this.getBoundingClientRect()];
  }
  get clientLeft() {
    return 0;
  }
  get clientTop() {
    return 0;
  }
  get clientWidth() {
    return this.rect.width;
  }
  get clientHeight() {
    return this.rect.height;
  }
  get offsetWidth() {
    return this.rect.width;
  }
  get offsetHeight() {
    return this.rect.height;
  }

  dispatchEvent(event: SdkEvent): boolean {
    sdkDispatch(this, event);
    return !(event.cancelable && event.defaultPrevented);
  }

  #value = "";
  get value() {
    return this.#value;
  }
  set value(next: unknown) {
    this.#value = String(next);
  }

  defaultValue = "";

  id = "";

  form: unknown = null;
  name = "";
  type = "text";
  required = false;

  willValidate = false;
  validity = { valid: true };
  validationMessage = "";
  setCustomValidity() {}
}
