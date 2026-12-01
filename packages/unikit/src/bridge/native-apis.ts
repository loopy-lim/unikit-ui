import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MutableRefObject,
} from "react";
import {
  Animated,
  Dimensions,
  LayoutAnimation,
  PanResponder,
  Platform,
  UIManager,
} from "react-native";

import { Uniwind } from "uniwind";
import { interpolateClamped } from "./motion-math";
import { reducedMotionActive } from "./native-motion";
import {
  BRIDGE_MOTION,
  type AnimateLayoutFn,
  type ApplyColorScheme,
  type BridgeColorScheme,
  type BridgeDragEvent,
  type BridgeMotionValue,
  type DragTrack,
  type GetViewport,
  type MeasureCallback,
  type MeasureInWindow,
  type UseColorScheme,
  type UseDismiss,
  type UseDragOptions,
  type UseDragResult,
  type UseOverlayFocus,
  type UseReposition,
  type UseScrollLock,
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

type DragAxisValues = {
  position: Animated.Value;
  origin: Animated.Value;
};

type TrackedOffset = BridgeMotionValue & {
  node: Animated.AnimatedSubtraction | Animated.AnimatedInterpolation<number>;
  touchHandlers: Record<string, unknown>;
  axis: "x" | "y";
  reset(position: number): void;
};

const applyTrackMap = (map: DragTrack["map"] | undefined, value: number): number =>
  map ? interpolateClamped(value, map.inputRange, map.outputRange) : value;

const useTrackedOffset = (
  track: DragTrack | undefined,
  originRef: MutableRefObject<{ x: number; y: number }>,
): TrackedOffset | undefined => {
  const axis = track?.axis;
  const axisKey = axis === "y" ? "y" : axis === "x" ? "x" : "none";
  const map = track?.map;
  const mapKey = map ? `${map.inputRange.join(",")}|${map.outputRange.join(",")}` : "";
  const mapRef = useRef(map);
  mapRef.current = map;
  const originTrackRef = useRef({ originRef, axis });
  originTrackRef.current = { originRef, axis };

  const state = useMemo(() => {
    if (axisKey === "none") return null;
    return {
      values: {
        position: new Animated.Value(0),
        origin: new Animated.Value(0),
      } as DragAxisValues,
      mirror: { value: 0 },
      pageKey: axisKey === "y" ? "pageY" : "pageX",
    };
  }, [axisKey]);

  const node = useMemo(() => {
    if (!state) return null;
    const delta = Animated.subtract(state.values.position, state.values.origin);
    return map
      ? delta.interpolate({
          inputRange: map.inputRange,
          outputRange: map.outputRange,
          extrapolate: "clamp",
        })
      : delta;
  }, [state, mapKey]);

  const touchHandlers = useMemo(() => {
    if (!state || !node) return null;
    const { values, pageKey } = state;
    const onTouchStart = Animated.event(
      [
        {
          nativeEvent: {
            [pageKey]: values.origin,
            changedTouches: { 0: { [pageKey]: values.position } },
          },
        },
      ],
      { useNativeDriver: true },
    );
    const onTouchMove = Animated.event([{ nativeEvent: { [pageKey]: values.position } }], {
      useNativeDriver: true,
      listener: (event: { nativeEvent: Record<string, number> }) => {
        const { originRef: origin, axis: trackedAxis } = originTrackRef.current;
        const start = trackedAxis === "y" ? origin.current.y : origin.current.x;
        state.mirror.value = applyTrackMap(
          mapRef.current,
          event.nativeEvent[pageKey] - start,
        );
      },
    });
    return { onTouchStart, onTouchMove };
  }, [state, node]);

  return useMemo<TrackedOffset | undefined>(
    () =>
      state && node && touchHandlers
        ? {
            [BRIDGE_MOTION]: true,
            node,
            touchHandlers,
            axis: axisKey === "y" ? "y" : "x",
            get: () => state.mirror.value,
            set: readOnlyOffset,
            animateTo: readOnlyOffset,
            reset: (position: number) => {
              state.mirror.value = 0;
              state.values.position.setValue(position);
              state.values.origin.setValue(position);
            },
          }
        : undefined,
    [state, node, touchHandlers],
  );
};

const readOnlyOffset = (): never => {
  throw new Error("useDrag의 offset은 읽기 전용이에요.");
};

const settleTrackedOffset = (
  tracked: TrackedOffset | undefined,
  origin: { x: number; y: number },
  gesture: { dx: number; dy: number },
) => {
  if (!tracked) return;
  tracked.reset(tracked.axis === "y" ? origin.y + gesture.dy : origin.x + gesture.dx);
};

const dragFinalEvent = (
  lastEvent: BridgeDragEvent,
  gesture: { dx: number; dy: number; vx?: number; vy?: number },
): BridgeDragEvent => ({
  ...lastEvent,
  dx: gesture.dx,
  dy: gesture.dy,
  vx: gesture.vx,
  vy: gesture.vy,
});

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
  const tracked = useTrackedOffset(options.track, originRef);
  const trackedRef = useRef(tracked);
  trackedRef.current = tracked;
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
          origin: originRef.current,
          vx: gesture.vx,
          vy: gesture.vy,
        };
        lastEventRef.current = payload;
        optionsRef.current.onMove?.(payload);
      },
      onPanResponderRelease: (_event, gesture) => {
        setDragging(false);
        optionsRef.current.onEnd?.(dragFinalEvent(lastEventRef.current, gesture));
        settleTrackedOffset(trackedRef.current, originRef.current, gesture);
      },
      onPanResponderTerminate: (_event, gesture) => {
        setDragging(false);
        optionsRef.current.onEnd?.(dragFinalEvent(lastEventRef.current, gesture), true);
        settleTrackedOffset(trackedRef.current, originRef.current, gesture);
      },
    }),
  );
  const panHandlers = panRef.current.panHandlers as Record<string, unknown>;
  return {
    dragHandlers: tracked?.touchHandlers
      ? { ...panHandlers, ...tracked.touchHandlers }
      : panHandlers,
    dragTargetHandlers: tracked?.touchHandlers,
    dragging,
    offset: tracked,
  };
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
