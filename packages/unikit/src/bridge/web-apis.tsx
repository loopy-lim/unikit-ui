import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

import { interpolateClamped } from "./motion-math";
import { createMotionValue, type WebMotionValue } from "./motion-web";

import type {
  AnimateLayoutFn,
  ApplyColorScheme,
  BridgeColorScheme,
  BridgeDimensions,
  BridgeDragEvent,
  BridgePlatformStatic,
  BridgeShare,
  GetViewport,
  LoopPulseProps,
  LoopRotateProps,
  MeasureInWindow,
  UseColorScheme,
  UseDismiss,
  UseDragOptions,
  UseDragResult,
  UseOverlayFocus,
  UseReposition,
  UseScrollLock,
} from "./types";

const Platform: BridgePlatformStatic = {
  OS: "web",
  select: (spec) => spec.web ?? spec.default,
};

const windowSnapshot = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
  scale: window.devicePixelRatio || 1,
  fontScale: 1,
});

const screenSnapshot = () => ({
  width: window.screen.width,
  height: window.screen.height,
  scale: window.devicePixelRatio || 1,
  fontScale: 1,
});

const Dimensions: BridgeDimensions = {
  get: (dim) => {
    if (typeof window === "undefined") return { width: 0, height: 0, scale: 1, fontScale: 1 };
    return dim === "screen" ? screenSnapshot() : windowSnapshot();
  },
  addEventListener: (type, handler) => {
    if (type !== "change" || typeof window === "undefined") return { remove: () => {} };
    const listener = () => handler({ window: windowSnapshot(), screen: screenSnapshot() });
    window.addEventListener("resize", listener);
    return { remove: () => window.removeEventListener("resize", listener) };
  },
};

const Share: BridgeShare = {
  share: async (content) => {
    if (typeof navigator !== "undefined" && navigator.share) {
      await navigator.share({
        text: content.message,
        url: content.url,
        title: content.title,
      });
      return { action: "shared" };
    }
    return { action: "dismissed" };
  },
};

const measureInWindow: MeasureInWindow = (ref, callback) => {
  if (typeof window === "undefined") return;
  const el = ref as HTMLElement | null;
  if (!el || typeof el.getBoundingClientRect !== "function") return;
  const rect = el.getBoundingClientRect();
  callback(rect.x, rect.y, rect.width, rect.height, rect.x, rect.y);
};

const mapOffset = (
  track: UseDragOptions["track"],
  dx: number,
  dy: number,
): number => {
  const raw = track?.axis === "y" ? dy : dx;
  const map = track?.map;
  return map ? interpolateClamped(raw, map.inputRange, map.outputRange) : raw;
};

const useDrag = (options: UseDragOptions): UseDragResult => {
  const [dragging, setDragging] = useState(false);
  const draggingRef = useRef(false);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const trackRef = useRef(options.track);
  trackRef.current = options.track;
  const tracked = options.track !== undefined;
  const offset = useMemo<WebMotionValue | undefined>(
    () => (tracked ? createMotionValue(0) : undefined),
    [tracked],
  );
  const originRef = useRef({ x: 0, y: 0 });
  const sampleRef = useRef({ x: 0, y: 0, t: 0, vx: 0, vy: 0 });
  const lastEventRef = useRef<BridgeDragEvent>({ x: 0, y: 0, dx: 0, dy: 0, vx: 0, vy: 0 });

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.isPrimary === false || event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    originRef.current = { x: event.clientX, y: event.clientY };
    sampleRef.current = { x: event.clientX, y: event.clientY, t: now, vx: 0, vy: 0 };
    lastEventRef.current = { x: event.clientX, y: event.clientY, dx: 0, dy: 0, vx: 0, vy: 0 };
    draggingRef.current = true;
    setDragging(true);
    optionsRef.current.onBegin?.();
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (!draggingRef.current) return;
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    const dt = now - sampleRef.current.t;
    const vx = dt > 0 ? (event.clientX - sampleRef.current.x) / dt : sampleRef.current.vx;
    const vy = dt > 0 ? (event.clientY - sampleRef.current.y) / dt : sampleRef.current.vy;
    if (dt > 0) {
      sampleRef.current = { x: event.clientX, y: event.clientY, t: now, vx, vy };
    }
    const payload: BridgeDragEvent = {
      x: event.clientX,
      y: event.clientY,
      dx: event.clientX - originRef.current.x,
      dy: event.clientY - originRef.current.y,
      vx,
      vy,
    };
    lastEventRef.current = payload;
    offset?.set(mapOffset(trackRef.current, payload.dx, payload.dy));
    optionsRef.current.onMove?.(payload);
  };
  const onPointerEnd = (event: ReactPointerEvent<HTMLElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    optionsRef.current.onEnd?.(lastEventRef.current, event.type === "pointercancel");
    offset?.set(0);
  };

  return {
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
    },
    dragging,
    offset,
  };
};

function toElement(target: unknown): HTMLElement | null {
  if (!target || typeof window === "undefined") return null;
  if (typeof target === "object" && "current" in (target as Record<string, unknown>)) {
    return (target as RefObject<HTMLElement | null>).current ?? null;
  }
  return target as HTMLElement | null;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const overlayTabStops = (node: HTMLElement) => Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
  .filter((element) => element.tabIndex >= 0 && !element.matches(":disabled") && element.getClientRects().length > 0 && !element.closest('[inert], [aria-disabled="true"], [aria-hidden="true"]'));

const focusLayers: HTMLElement[] = [];
const focusFirstInLayer = (node: HTMLElement) => (overlayTabStops(node)[0] ?? node).focus({ preventScroll: true });

const useOverlayFocus: UseOverlayFocus = (target, active, returnTo) => {
  useEffect(() => {
    if (!active) return;
    const node = toElement(target);
    if (!node) return;
    focusLayers.push(node);
    const isTopLayer = () => focusLayers[focusLayers.length - 1] === node;
    const onFocusIn = (event: FocusEvent) => {
      if (isTopLayer() && event.target instanceof Node && !node.contains(event.target)) focusFirstInLayer(node);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTopLayer() || event.key !== "Tab") return;
      const items = overlayTabStops(node);
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const current = document.activeElement as HTMLElement | null;
      if (event.shiftKey && (current === first || !node.contains(current))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (current === last || !node.contains(current))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    focusFirstInLayer(node);
    return () => {
      const wasTop = isTopLayer();
      const index = focusLayers.indexOf(node);
      if (index >= 0) focusLayers.splice(index, 1);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      if (!wasTop) return;
      const previous = toElement(returnTo);
      const nextLayer = focusLayers[focusLayers.length - 1];
      if (previous?.isConnected && (!nextLayer || nextLayer.contains(previous))) previous.focus({ preventScroll: true });
      else if (nextLayer) focusFirstInLayer(nextLayer);
    };
  }, [active, target, returnTo]);
};

const dismissStack: unknown[] = [];

const useDismiss: UseDismiss = (onDismiss, active) => {
  const callbackRef = useRef(onDismiss);
  callbackRef.current = onDismiss;
  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    const entry = {};
    dismissStack.push(entry);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (dismissStack[dismissStack.length - 1] !== entry) return;
      callbackRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      const index = dismissStack.indexOf(entry);
      if (index >= 0) dismissStack.splice(index, 1);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [active]);
};

const useReposition: UseReposition = (listener, active) => {
  const callbackRef = useRef(listener);
  callbackRef.current = listener;
  useEffect(() => {
    if (!active || typeof window === "undefined") return;

    let frame = 0;
    const onEvent = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        callbackRef.current();
      });
    };
    window.addEventListener("scroll", onEvent, true);
    window.addEventListener("resize", onEvent);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onEvent, true);
      window.removeEventListener("resize", onEvent);
    };
  }, [active]);
};

const useScrollLock: UseScrollLock = (active) => {
  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [active]);
};

let activeColorScheme: BridgeColorScheme = "light";
const colorSchemeListeners = new Set<() => void>();
const subscribeColorScheme = (listener: () => void) => {
  colorSchemeListeners.add(listener);
  return () => {
    colorSchemeListeners.delete(listener);
  };
};
const getColorSchemeSnapshot = (): BridgeColorScheme => activeColorScheme;
const getServerColorScheme = (): BridgeColorScheme => "light";

const applyColorScheme: ApplyColorScheme = (colorScheme) => {
  activeColorScheme = colorScheme;
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", colorScheme === "dark");
  }
  colorSchemeListeners.forEach((listener) => listener());
};

const useColorScheme: UseColorScheme = () =>
  useSyncExternalStore(
    subscribeColorScheme,
    getColorSchemeSnapshot,
    getServerColorScheme,
  );

const getViewport: GetViewport = () =>
  typeof window === "undefined"
    ? { width: 0, height: 0 }
    : { width: window.innerWidth, height: window.innerHeight };

const LoopRotate = ({ children }: LoopRotateProps) => <>{children}</>;
const LoopPulse = ({ children }: LoopPulseProps) => <>{children}</>;
const animateLayout: AnimateLayoutFn = () => {};

export {
  Platform,
  Dimensions,
  Share,
  LoopRotate,
  LoopPulse,
  animateLayout,
  measureInWindow,
  useDrag,
  useOverlayFocus,
  useDismiss,
  useReposition,
  useScrollLock,
  getViewport,
  applyColorScheme,
  useColorScheme,
};
