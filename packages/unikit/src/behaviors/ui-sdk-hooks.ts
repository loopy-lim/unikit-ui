import {
  attrs,
  commit,
  keep,
  partState,
  present,
  release,
  sameSlotState,
  sameValue,
  subscribe,
  unwatched,
  handlers,
} from "@ui-sdk/core/renderer";
import * as React from "react";

import {
  SdkEvent,
  sdkSyntheticEvent,
  type SdkSyntheticEventInit,
} from "./ui-sdk-event";
import {
  bindSdkPart,
  fireSdkEvent,
  type SdkElement,
  type SdkPrimitiveInstance,
} from "./ui-sdk-element";
import {
  sdkBridgeProps,
  type SdkBridgeProps,
} from "./ui-sdk-bridge";

type Attrs = Record<string, string | undefined>;

type SdkInjectedOptions = { id: string; controller?: unknown };

export function useSdkPrimitive<
  FactoryOptions extends object,
  Instance extends SdkPrimitiveInstance,
>(
  create: (options: FactoryOptions) => Instance,
  options: Omit<FactoryOptions, keyof SdkInjectedOptions>,
  idPrefix = "ui-sdk",
): Instance {
  const reactId = React.useId();
  const id = `${idPrefix}-${reactId}`;
  const [instance] = React.useState(() =>
    unwatched(() =>
      create({
        ...options,
        controller: undefined,
        id,
      } as FactoryOptions),
    ),
  );
  React.useLayoutEffect(() => keep(instance), [instance]);
  React.useLayoutEffect(() => {
    instance.setOptions({ ...options, id });
  });
  React.useEffect(
    () => () => {
      release(instance);
      instance.destroy();
    },
    [instance],
  );
  return instance;
}

export type SdkPartOutput = {

  showing: boolean;

  domAttrs: Attrs;

  snapshot: Record<string, unknown>;

  element: string;

  sdkElement: SdkElement;

  bridgeProps: SdkBridgeProps;

  fire(eventName: string, init?: SdkSyntheticEventInit): boolean;
  press(): boolean;
};

const EMPTY_PROPS: Record<string, unknown> = {};

export function useSdkPart(
  instance: SdkPrimitiveInstance,
  slot: string,
  props: Record<string, unknown> = EMPTY_PROPS,
  hostTag?: string,
): SdkPartOutput {
  const part = instance.part(slot, props, true);

  const kernel = part as never;
  const [, rerender] = React.useReducer((count: number) => count + 1, 0);

  const compute = React.useCallback((): {
    showing: boolean;
    domAttrs: Attrs;
    snapshot: Record<string, unknown>;
    element: string;
  } => {
    const state = instance.get() as Record<string, unknown>;
    return {

      showing: present(kernel, props, state),
      domAttrs: attrs(kernel, props, state) as Attrs,
      snapshot: partState(kernel, props, state) as Record<string, unknown>,
      element: String(state.element ?? "unknown"),
    };

  }, [instance, part, props]);

  const lastRef = React.useRef<{
    showing: boolean;
    domAttrs: Attrs;
    snapshot: Record<string, unknown>;
  } | null>(null);

  React.useLayoutEffect(() => {
    commit(kernel, props);

    return subscribe(kernel, () => {
      const next = compute();
      const last = lastRef.current;
      if (
        last &&
        last.showing === next.showing &&
        attrsEqual(last.domAttrs, next.domAttrs) &&
        sameSlotState(last.snapshot, next.snapshot)
      ) {
        return;
      }
      rerender();
    });
  }, [part, props]);

  const sdkElementRef = React.useRef<SdkElement | null>(null);

  const [, shakeElement] = React.useReducer((c: number) => c + 1, 0);
  const elementSeenRef = React.useRef(false);
  React.useLayoutEffect(() => {
    const bound = bindSdkPart(
      kernel,
      props,
      compute().domAttrs,
      hostTag ?? String((instance.get() as Record<string, unknown>).element ?? "unknown"),
    );
    sdkElementRef.current = bound.element;
    if (!elementSeenRef.current) {
      elementSeenRef.current = true;
      shakeElement();
    }
    return () => {
      sdkElementRef.current = null;
      elementSeenRef.current = false;
      bound.unbind();
    };
  }, [instance, hostTag]);

  const current = compute();
  lastRef.current = current;

  const fire = React.useCallback(
    (eventName: string, init: SdkSyntheticEventInit = {}) => {
      const element = sdkElementRef.current;
      if (element) return fireSdkEvent(element, eventName, init).defaultPrevented;

      const event = sdkSyntheticEvent(eventName, init);
      const map = handlers(kernel) as Record<
        string,
        ((event: SdkEvent) => void) | undefined
      >;
      map[eventName]?.(event);
      return event.defaultPrevented;
    },
    [part],
  );

  return {
    showing: current.showing,
    domAttrs: current.domAttrs,
    snapshot: current.snapshot,
    element: current.element,
    sdkElement: sdkElementRef.current as SdkElement,
    bridgeProps: sdkBridgeProps(current.domAttrs, current.element),
    fire,
    press: () => fire("click"),
  };
}

export function useSdkSnapshot<T>(
  instance: SdkPrimitiveInstance,
  selector: (state: unknown) => T,
  slot = "root",
): T {
  const part = instance.part(slot, EMPTY_PROPS, true);
  const kernel = part as never;
  const selectorRef = React.useRef(selector);
  React.useLayoutEffect(() => {
    selectorRef.current = selector;
    commit(kernel, EMPTY_PROPS);
  });

  const cacheRef = React.useRef<{ hasValue: boolean; value: T }>({
    hasValue: false,
    value: undefined as T,
  });

  const subscribeSnapshot = React.useCallback(
    (onStoreChange: () => void) => subscribe(kernel, onStoreChange),
    [kernel],
  );

  const getSnapshot = React.useCallback((): T => {
    const next = selectorRef.current(instance.get());
    if (cacheRef.current.hasValue && sameSnapshot(cacheRef.current.value, next)) {
      return cacheRef.current.value;
    }
    cacheRef.current = { hasValue: true, value: next };
    return next;
  }, [instance]);

  return React.useSyncExternalStore(
    subscribeSnapshot,
    getSnapshot,
    getSnapshot,
  );
}

function sameSnapshot<T>(a: T, b: T): boolean {
  if (sameValue(a, b)) return true;
  if (
    a !== null &&
    b !== null &&
    typeof a === "object" &&
    typeof b === "object" &&
    !Array.isArray(a) &&
    !Array.isArray(b)
  ) {
    return sameSlotState(
      a as Record<string, unknown>,
      b as Record<string, unknown>,
    );
  }
  return false;
}

function attrsEqual(a: Attrs, b: Attrs): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (!sameValue(a[key], b[key])) return false;
  }
  return true;
}
