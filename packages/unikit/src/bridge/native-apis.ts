import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Dimensions,
  LayoutAnimation,
  PanResponder,
  Platform,
  UIManager,
} from "react-native";

import { Uniwind } from "uniwind";
import { reducedMotionActive } from "./native-motion";
import type {
  AnimateLayoutFn,
  ApplyColorScheme,
  BridgeColorScheme,
  BridgeDragEvent,
  GetViewport,
  MeasureCallback,
  MeasureInWindow,
  UseColorScheme,
  UseDismiss,
  UseDragOptions,
  UseDragResult,
  UseOverlayFocus,
  UseReposition,
  UseScrollLock,
} from "./types";

const isNewArchitecture =
  (globalThis as { nativeFabricUIManager?: unknown }).nativeFabricUIManager !=
  null;

if (
  Platform.OS === "android" &&
  !isNewArchitecture &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const animateLayout: AnimateLayoutFn = () => {
  if (reducedMotionActive()) return;
  try {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  } catch {

  }
};

const measureInWindow: MeasureInWindow = (ref, callback) => {
  const instance = ref as { measure?: (cb: MeasureCallback) => void } | null;
  instance?.measure?.(callback);
};

const useDrag = (options: UseDragOptions): UseDragResult => {
  const [dragging, setDragging] = useState(false);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const originRef = useRef({ x: 0, y: 0 });
  const lastEventRef = useRef<BridgeDragEvent>({
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    vx: 0,
    vy: 0,
  });
  const panRef = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => false,
      onPanResponderGrant: (event) => {
        originRef.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
        lastEventRef.current = {
          x: event.nativeEvent.pageX,
          y: event.nativeEvent.pageY,
          dx: 0,
          dy: 0,
          vx: 0,
          vy: 0,
        };
        setDragging(true);
        optionsRef.current.onBegin?.();
      },
      onPanResponderMove: (event, gesture) => {
        const payload: BridgeDragEvent = {
          x: event.nativeEvent.pageX,
          y: event.nativeEvent.pageY,
          dx: gesture.dx,
          dy: gesture.dy,
          vx: gesture.vx,
          vy: gesture.vy,
        };
        lastEventRef.current = payload;
        optionsRef.current.onMove?.(payload);
      },
      onPanResponderRelease: (_event, gesture) => {
        const finalEvent: BridgeDragEvent = {
          ...lastEventRef.current,
          dx: gesture.dx,
          dy: gesture.dy,
          vx: gesture.vx,
          vy: gesture.vy,
        };
        setDragging(false);
        optionsRef.current.onEnd?.(finalEvent);
      },
      onPanResponderTerminate: (_event, gesture) => {
        const finalEvent: BridgeDragEvent = {
          ...lastEventRef.current,
          dx: gesture.dx,
          dy: gesture.dy,
          vx: gesture.vx,
          vy: gesture.vy,
        };
        setDragging(false);
        optionsRef.current.onEnd?.(finalEvent);
      },
    }),
  );
  return { dragHandlers: panRef.current.panHandlers as Record<string, unknown>, dragging };
};

const useOverlayFocus: UseOverlayFocus = (_target, _active, _returnTo) => {};
const useDismiss: UseDismiss = (_onDismiss, _active) => {};
const useReposition: UseReposition = (listener, active) => {
  const callbackRef = useRef(listener);
  callbackRef.current = listener;
  useEffect(() => {
    if (!active) return;
    const sub = Dimensions.addEventListener("change", () => {
      callbackRef.current();
    });
    return () => sub.remove();
  }, [active]);
};
const useScrollLock: UseScrollLock = (_active) => {};

let activeColorScheme: BridgeColorScheme = "light";
const colorSchemeListeners = new Set<() => void>();
const subscribeColorScheme = (listener: () => void) => {
  colorSchemeListeners.add(listener);
  return () => {
    colorSchemeListeners.delete(listener);
  };
};
const getColorSchemeSnapshot = (): BridgeColorScheme => activeColorScheme;

const applyColorScheme: ApplyColorScheme = (colorScheme) => {
  activeColorScheme = colorScheme;
  Uniwind.setTheme(colorScheme);
  colorSchemeListeners.forEach((listener) => listener());
};

const useColorScheme: UseColorScheme = () =>
  useSyncExternalStore(
    subscribeColorScheme,
    getColorSchemeSnapshot,
    getColorSchemeSnapshot,
  );

const getViewport: GetViewport = () => {
  const { width, height } = Dimensions.get("window");
  return { width, height };
};

export {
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
