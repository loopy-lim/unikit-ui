import type { SdkElement } from "./ui-sdk-element";
import { SdkEvent } from "./ui-sdk-event";

const resizeListeners = new WeakMap<SdkElement, Set<() => void>>();

export function notifySdkResize(element: SdkElement): void {
  for (const notify of resizeListeners.get(element) ?? []) notify();
}

export class SdkResizeObserver {
  private readonly subscriptions = new Map<SdkElement, () => void>();
  private readonly changed = new Set<SdkElement>();
  private queued = false;

  constructor(private readonly callback: (entries: ReturnType<typeof sdkResizeEntry>[]) => void) {}

  observe(element: SdkElement): void {
    if (this.subscriptions.has(element)) return;
    const notify = () => {
      this.changed.add(element);
      if (this.queued) return;
      this.queued = true;
      queueMicrotask(() => {
        this.queued = false;
        const entries = Array.from(this.changed, sdkResizeEntry);
        this.changed.clear();
        if (entries.length) this.callback(entries);
      });
    };
    const listeners = resizeListeners.get(element) ?? new Set();
    listeners.add(notify);
    resizeListeners.set(element, listeners);
    this.subscriptions.set(element, () => listeners.delete(notify));
    notify();
  }

  unobserve(element: SdkElement): void {
    this.subscriptions.get(element)?.();
    this.subscriptions.delete(element);
    this.changed.delete(element);
  }

  disconnect(): void {
    for (const element of this.subscriptions.keys()) this.unobserve(element);
  }
}

function sdkResizeEntry(target: SdkElement) {
  const contentRect = { ...target.rect };
  const size = { inlineSize: contentRect.width, blockSize: contentRect.height };
  return { target, contentRect, contentBoxSize: [size], borderBoxSize: [size] };
}

export type SdkScrollRequest = { x: number; y: number; animated: boolean };

export function setSdkScrollOffset(element: SdkElement, x: number, y: number): void {
  if (element.scrollLeft === x && element.scrollTop === y) return;
  element.scrollLeft = x;
  element.scrollTop = y;
  element.dispatchEvent(new SdkEvent("scroll"));
}

export function setSdkScrollContent(element: SdkElement, width: number, height: number): void {
  if (element.scrollWidth === width && element.scrollHeight === height) return;
  element.scrollWidth = width;
  element.scrollHeight = height;
  notifySdkResize(element);
}
