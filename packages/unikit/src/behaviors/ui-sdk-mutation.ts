import type { SdkElement } from "./ui-sdk-element";

type MutationTarget = { readonly parentNode?: MutationTarget | null; readonly nodeType?: number };
type Change = {
  target: MutationTarget;
  type: "attributes" | "childList" | "characterData";
  attributeName?: string;
  addedNodes?: SdkElement[];
  removedNodes?: SdkElement[];
};

const watchers = new WeakMap<MutationTarget, Set<(change: Change, direct: boolean) => void>>();

export function sdkMutation(change: Change, connectionChanged?: SdkElement): void {
  for (let target: MutationTarget | null | undefined = change.target; target; target = target.parentNode) {
    for (const notify of watchers.get(target) ?? []) notify(change, target === change.target);
  }
  if (!connectionChanged) return;
  const pending = [connectionChanged];
  for (let element = pending.pop(); element; element = pending.pop()) {
    for (const notify of watchers.get(element) ?? []) notify(change, true);
    for (const child of element.children) pending.push(child);
  }
}

export class SdkMutationObserver {
  private readonly subscriptions = new Map<MutationTarget, () => void>();
  private records: Change[] = [];
  private queued = false;

  constructor(private readonly callback: (records: Change[]) => void) {}

  observe(target: MutationTarget, options: MutationObserverInit): void {
    this.subscriptions.get(target)?.();
    const notify = (change: Change, direct: boolean) => {
      if (!direct && !options.subtree) return;
      if (change.type === "attributes") {
        if (!(options.attributes ?? options.attributeFilter) || options.attributeFilter && !options.attributeFilter.includes(change.attributeName ?? "")) return;
      } else if (!options[change.type]) return;
      if (this.records.at(-1) === change) return;
      this.records.push(change);
      if (this.queued) return;
      this.queued = true;
      queueMicrotask(() => {
        this.queued = false;
        const records = this.takeRecords();
        if (records.length) this.callback(records);
      });
    };
    const list = watchers.get(target) ?? new Set();
    list.add(notify);
    watchers.set(target, list);
    this.subscriptions.set(target, () => list.delete(notify));
  }

  takeRecords(): Change[] {
    const records = this.records;
    this.records = [];
    return records;
  }

  disconnect(): void {
    for (const stop of this.subscriptions.values()) stop();
    this.subscriptions.clear();
    this.records = [];
  }
}

const observerKeys = ["MutationObserver", "ResizeObserver"] as const;

export function assertSdkObserverGlobalsReplaceable(): void {
  const locked = observerKeys.filter(key => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    return descriptor ? !descriptor.configurable && !descriptor.writable : !Object.isExtensible(globalThis);
  });
  if (locked.length) {
    throw new Error(`The native UI SDK virtual DOM requires replaceable observer globals; locked: ${locked.join(", ")}`);
  }
}

export function replaceSdkObserver(key: (typeof observerKeys)[number], value: unknown): () => void {
  const target = globalThis as Record<string, unknown>;
  const saved = Object.getOwnPropertyDescriptor(target, key);
  if (saved?.writable) Object.defineProperty(target, key, { value });
  else Object.defineProperty(target, key, { configurable: true, writable: true, enumerable: saved?.enumerable, value });
  return () => {
    if (saved) Object.defineProperty(target, key, saved);
    else delete target[key];
  };
}

type HostObserver = Pick<MutationObserver, "observe" | "disconnect"> & Partial<Pick<MutationObserver, "takeRecords">>;

export function sdkMutationObserver(native: unknown) {
  return class Observer {
    private readonly virtual: SdkMutationObserver;
    private readonly real?: HostObserver;

    constructor(callback: (records: (Change | MutationRecord)[], observer: unknown) => void) {
      this.virtual = new SdkMutationObserver(records => callback(records, this));
      if (typeof native === "function") this.real = new (native as typeof MutationObserver)(records => callback(records, this));
    }

    observe(target: MutationTarget, options: MutationObserverInit): void {
      if ("sdkVirtualElement" in target) this.virtual.observe(target, options);
      else this.real?.observe(target as Node, options);
    }

    disconnect(): void {
      this.virtual.disconnect();
      this.real?.disconnect();
    }

    takeRecords() {
      return [...this.virtual.takeRecords(), ...(this.real?.takeRecords?.() ?? [])];
    }
  };
}
