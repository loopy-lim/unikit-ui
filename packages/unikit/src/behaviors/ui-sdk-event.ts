export type SdkSyntheticEventInit = {
  key?: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  repeat?: boolean;
  detail?: number;
  button?: number;
  buttons?: number;
  clientX?: number;
  clientY?: number;
  pointerId?: number;
  pointerType?: string;
  isPrimary?: boolean;

  target?: unknown;

  isTrusted?: boolean;
  bubbles?: boolean;
};

export type SdkListener = (event: SdkEvent) => void;

export class SdkEvent {
  type: string;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  defaultPrevented = false;
  isTrusted: boolean;
  target: unknown = null;
  currentTarget: unknown = null;

  cancelBubble = false;

  immediateStopped = false;
  [key: string]: unknown;
  constructor(
    type: string,
    init: { bubbles?: boolean; composed?: boolean; cancelable?: boolean; isTrusted?: boolean } = {},
  ) {
    this.type = type;
    this.bubbles = init.bubbles === true;
    this.composed = init.composed === true;
    this.cancelable = init.cancelable === true;
    this.isTrusted = init.isTrusted === true;
  }
  preventDefault() {
    if (this.cancelable) this.defaultPrevented = true;
  }
  stopPropagation() {
    this.cancelBubble = true;
  }
  stopImmediatePropagation() {
    this.cancelBubble = true;
    this.immediateStopped = true;
  }

  composedPath(): unknown[] {
    return sdkComposedPathResolver(this.target);
  }
}

const NON_BUBBLING = /^(focus|blur|mouse(enter|leave)|pointer(enter|leave))$/;

export function sdkSyntheticEvent(type: string, init: SdkSyntheticEventInit = {}): SdkEvent {
  const { target, isTrusted = true, bubbles, ...fields } = init;
  const event = new SdkEvent(type, {
    bubbles: bubbles ?? !NON_BUBBLING.test(type),
    composed: true,
    cancelable: true,
    isTrusted,
  });
  Object.assign(event, fields);
  event.target = target ?? null;
  return event;
}

let sdkComposedPathResolver: (target: unknown) => unknown[] = () => [];

export function setSdkComposedPathResolver(resolver: (target: unknown) => unknown[]): void {
  sdkComposedPathResolver = resolver;
}

export class SdkEventTarget {
  private capturing = new Map<string, Set<SdkListener>>();
  private bubbling = new Map<string, Set<SdkListener>>();
  private setFor(type: string, capture: boolean): Set<SdkListener> {
    const map = capture ? this.capturing : this.bubbling;
    let set = map.get(type);
    if (!set) {
      set = new Set();
      map.set(type, set);
    }
    return set;
  }
  addEventListener(
    type: string,
    listener: SdkListener,
    options?:
      | boolean
      | {
          capture?: boolean;
          signal?: {
            aborted?: boolean;
            addEventListener?: (type: string, listener: () => void) => void;
            removeEventListener?: (type: string, listener: () => void) => void;
          } | null;
        },
  ) {
    if (typeof listener !== "function") return;
    const signal = typeof options === "object" && options !== null ? options.signal : undefined;
    if (signal?.aborted) return;
    this.setFor(type, sdkCapture(options)).add(listener);

    if (signal && typeof signal.addEventListener === "function") {
      const abort = () => {
        this.removeEventListener(type, listener);
        signal.removeEventListener?.("abort", abort);
      };
      signal.addEventListener("abort", abort);
    }
  }
  removeEventListener(
    type: string,
    listener: SdkListener,
    _options?: boolean | { capture?: boolean },
  ) {

    this.setFor(type, true).delete(listener);
    this.setFor(type, false).delete(listener);
  }
  private run(set: Set<SdkListener> | undefined, event: SdkEvent) {
    if (!set) return;
    for (const listener of [...set]) {
      listener(event);
      if (event.immediateStopped) return;
    }
  }
  runCapture(event: SdkEvent) {
    this.run(this.capturing.get(event.type), event);
  }
  runBubble(event: SdkEvent) {
    this.run(this.bubbling.get(event.type), event);
  }

  runTarget(event: SdkEvent) {
    this.run(this.capturing.get(event.type), event);
    if (!event.immediateStopped) this.run(this.bubbling.get(event.type), event);
  }
}

function sdkCapture(options?: boolean | { capture?: boolean }): boolean {
  return options === true || (typeof options === "object" && options !== null && options.capture === true);
}
