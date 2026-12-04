import type { SdkElement } from "./ui-sdk-element";
import type { SdkTextNode } from "./ui-sdk-tree";

type MutationTarget = { readonly parentNode?: MutationTarget | null; readonly nodeType?: number };
type MutationNode = SdkElement | SdkTextNode;
export type SdkMutationChange = {
  target: MutationTarget;
  type: "attributes" | "childList" | "characterData";
  attributeName?: string;
  addedNodes?: MutationNode[];
  removedNodes?: MutationNode[];
};
type Watch = {
  observer: SdkMutationObserver;
  target: MutationTarget;
  subtree: boolean;
  transient: MutationTarget[];
  notify: (change: SdkMutationChange, direct: boolean) => void;
};

const watchers = new WeakMap<MutationTarget, Set<Watch>>();
const transientWatches = new Set<Watch>();
const notified: SdkMutationObserver[] = [];
let checkpointQueued = false;

function queueCheckpoint(): void {
  if (checkpointQueued) return;
  checkpointQueued = true;
  queueMicrotask(() => {
    checkpointQueued = false;
    const pending = new Set(notified.splice(0));
    for (const watch of transientWatches) {
      if (!pending.has(watch.observer)) dropTransient(watch);
    }
    for (const observer of pending) {
      try {
        observer.deliver();
      } catch (error) {
        if (typeof globalThis.reportError === "function") globalThis.reportError(error);
        else queueMicrotask(() => { throw error; });
      }
    }
  });
}

function dropTransient(watch: Watch): void {
  for (const target of watch.transient.splice(0)) watchers.get(target)?.delete(watch);
  transientWatches.delete(watch);
}

function dropWatch(watch: Watch): void {
  dropTransient(watch);
  watchers.get(watch.target)?.delete(watch);
}

export function sdkMutation(change: SdkMutationChange): void {
  const subtrees = new Set<Watch>();
  for (let target: MutationTarget | null | undefined = change.target; target; target = target.parentNode) {
    for (const watch of watchers.get(target) ?? []) {
      watch.notify(change, target === change.target);
      if (watch.subtree) subtrees.add(watch);
    }
  }
  if (!change.removedNodes?.length || !subtrees.size) return;
  const pending = [...change.removedNodes];
  for (let node = pending.pop(); node; node = pending.pop()) {
    const list = watchers.get(node) ?? new Set<Watch>();
    for (const watch of subtrees) {
      list.add(watch);
      watch.transient.push(node);
      transientWatches.add(watch);
    }
    watchers.set(node, list);
    for (const child of node.children) pending.push(child);
  }
  queueCheckpoint();
}

export class SdkMutationObserver {
  private readonly subscriptions = new Map<MutationTarget, Watch>();
  private records: SdkMutationChange[] = [];
  private queued = false;

  constructor(private readonly callback: (records: SdkMutationChange[]) => void) {}

  observe(target: MutationTarget, options: MutationObserverInit): void {
    this.release(target);
    const watch: Watch = {
      observer: this,
      target,
      subtree: options.subtree === true,
      transient: [],
      notify: (change, direct) => {
        if (!direct && !options.subtree) return;
        if (change.type === "attributes") {
          if (!(options.attributes ?? options.attributeFilter) || options.attributeFilter && !options.attributeFilter.includes(change.attributeName ?? "")) return;
        } else if (!options[change.type]) return;
        if (this.records.at(-1) === change) return;
        this.records.push(change);
        if (this.queued) return;
        this.queued = true;
        notified.push(this);
        queueCheckpoint();
      },
    };
    this.subscriptions.set(target, watch);
    const list = watchers.get(target) ?? new Set<Watch>();
    list.add(watch);
    watchers.set(target, list);
  }

  deliver(): void {
    this.queued = false;
    for (const watch of this.subscriptions.values()) dropTransient(watch);
    const records = this.takeRecords();
    if (records.length) this.callback(records);
  }

  private release(target: MutationTarget): void {
    const watch = this.subscriptions.get(target);
    if (!watch) return;
    this.subscriptions.delete(target);
    dropWatch(watch);
  }

  takeRecords(): SdkMutationChange[] {
    const records = this.records;
    this.records = [];
    return records;
  }

  disconnect(): void {
    for (const target of [...this.subscriptions.keys()]) this.release(target);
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

    constructor(callback: (records: (SdkMutationChange | MutationRecord)[], observer: unknown) => void) {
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
