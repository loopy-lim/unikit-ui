import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type Ref,
} from "react";
import { AccessibilityInfo, Animated, Easing, View as RNView, type ViewInstance, type ViewStyle } from "react-native";
import { useResolveClassNames } from "uniwind";

import {
  getMotionDriver,
  parseDurationMs,
  subscribeMotionDriver,
  type OverlayMotionPhase,
  type OverlayMotionPreset,
  type TailwindAnimatePreset,
} from "./motion-registry";
import type { ResolvedNativeStyleResult } from "./native-style";
import type { BridgeStyle } from "./types";

let reducedMotionEnabled = false;
let reducedMotionInitialized = false;
const reducedMotionListeners = new Set<() => void>();

function ensureReducedMotionSubscribed() {
  if (reducedMotionInitialized) return;
  reducedMotionInitialized = true;
  if (typeof AccessibilityInfo?.isReduceMotionEnabled === "function") {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (enabled !== reducedMotionEnabled) {
          reducedMotionEnabled = enabled;
          reducedMotionListeners.forEach((listener) => listener());
        }
      })
      .catch(() => {});
  }
  if (typeof AccessibilityInfo?.addEventListener === "function") {
    AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
      if (enabled !== reducedMotionEnabled) {
        reducedMotionEnabled = enabled;
        reducedMotionListeners.forEach((listener) => listener());
      }
    });
  }
}

const subscribeReducedMotion = (listener: () => void) => {
  ensureReducedMotionSubscribed();
  reducedMotionListeners.add(listener);
  return () => {
    reducedMotionListeners.delete(listener);
  };
};
const getReducedMotionSnapshot = () => reducedMotionEnabled;
const getReducedMotionServerSnapshot = () => false;

export const reducedMotionActive = () => reducedMotionEnabled;

export function useReducedMotionNative(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
}

const getMotionDriverSnapshot = () => getMotionDriver();
export function useMotionDriver() {
  return useSyncExternalStore(
    subscribeMotionDriver,
    getMotionDriverSnapshot,
    getMotionDriverSnapshot,
  );
}

export const isNativeAnimatedEvent = (value: unknown): boolean =>
  typeof value === "object" &&
  value !== null &&
  (value as { __isNative?: unknown }).__isNative === true &&
  typeof (value as { __attach?: unknown }).__attach === "function";

export const hasNativeAnimatedEvent = (props: Record<string, unknown>): boolean =>
  Object.values(props).some(isNativeAnimatedEvent);

export const MODAL_EXIT_WAIT_MS = 180;
export const EASE_OUT_EXPO = Easing.bezier(0.22, 1, 0.36, 1);
export const EASE_IN_CUBIC = Easing.in(Easing.cubic);

export const PortalPhaseContext = createContext<OverlayMotionPhase>("enter");

function presetEnterDuration(preset: OverlayMotionPreset | null): number {
  switch (preset) {
    case "dialog":
      return 200;
    case "popover":
      return 160;
    case "sheet-top":
    case "sheet-bottom":
    case "sheet-left":
    case "sheet-right":
      return 260;
    case "toast":
      return 220;
    case "backdrop":
      return 180;
    default:
      return 200;
  }
}

function presetExitDuration(preset: OverlayMotionPreset | null): number {
  switch (preset) {
    case "dialog":
      return 150;
    case "popover":
      return 120;
    case "sheet-top":
    case "sheet-bottom":
    case "sheet-left":
    case "sheet-right":
      return 180;
    case "toast":
      return 160;
    case "backdrop":
      return 150;
    default:
      return 150;
  }
}

type CoreAnimatedViewProps = {
  viewRef: Ref<ViewInstance> | undefined;
  className?: string;
  style?: BridgeStyle;
  preset: OverlayMotionPreset | null;
  hasTransition: boolean;
  animatePreset?: TailwindAnimatePreset | null;
  phase: OverlayMotionPhase;
  reducedMotion: boolean;
  resolvedStyle: ViewStyle | undefined;
  extracted: ResolvedNativeStyleResult;
  children?: ReactNode;
  [key: string]: unknown;
};

function CoreAnimatedView({
  viewRef,
  className,
  style,
  preset,
  hasTransition,
  animatePreset: _animatePreset,
  phase,
  reducedMotion,
  resolvedStyle,
  extracted,
  children,
  ...rnViewProps
}: CoreAnimatedViewProps) {
  const classResolved = useResolveClassNames(className ?? "");
  const styleOpacity =
    typeof style?.opacity === "number" ? style.opacity : undefined;
  const classOpacity =
    typeof classResolved.opacity === "number" ? classResolved.opacity : undefined;
  const targetOpacity = styleOpacity ?? classOpacity ?? 1;

  const targetTx = extracted.translateX;
  const targetTy = extracted.translateY;
  const targetScale = extracted.scale;
  const durationMs = parseDurationMs(className, 200);

  const presenceProgress = useRef(
    new Animated.Value(reducedMotion || !preset ? 1 : 0),
  ).current;
  const transOpacity = useRef(new Animated.Value(targetOpacity)).current;
  const transX = useRef(new Animated.Value(targetTx)).current;
  const transY = useRef(new Animated.Value(targetTy)).current;
  const transScale = useRef(new Animated.Value(targetScale)).current;
  const prevTargets = useRef({
    opacity: targetOpacity,
    tx: targetTx,
    ty: targetTy,
    scale: targetScale,
  });

  useEffect(() => {
    if (!preset) {
      presenceProgress.setValue(1);
      return;
    }
    if (reducedMotion) {
      presenceProgress.setValue(phase === "enter" ? 1 : 0);
      return;
    }
    if (phase === "enter") {
      presenceProgress.setValue(0);
      Animated.timing(presenceProgress, {
        toValue: 1,
        duration: presetEnterDuration(preset),
        easing: EASE_OUT_EXPO,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(presenceProgress, {
        toValue: 0,
        duration: presetExitDuration(preset),
        easing: EASE_IN_CUBIC,
        useNativeDriver: true,
      }).start();
    }
  }, [preset, phase, reducedMotion, presenceProgress]);

  useEffect(() => {
    const prev = prevTargets.current;
    const animateChange = hasTransition && !reducedMotion;
    const animations: Animated.CompositeAnimation[] = [];

    const syncVal = (animVal: Animated.Value, prevVal: number, nextVal: number) => {
      if (prevVal === nextVal) return;
      if (animateChange) {
        animations.push(
          Animated.timing(animVal, {
            toValue: nextVal,
            duration: durationMs,
            easing: EASE_OUT_EXPO,
            useNativeDriver: true,
          }),
        );
      } else {
        animVal.setValue(nextVal);
      }
    };

    syncVal(transOpacity, prev.opacity, targetOpacity);
    syncVal(transX, prev.tx, targetTx);
    syncVal(transY, prev.ty, targetTy);
    syncVal(transScale, prev.scale, targetScale);
    prevTargets.current = {
      opacity: targetOpacity,
      tx: targetTx,
      ty: targetTy,
      scale: targetScale,
    };

    if (animations.length > 0) {
      Animated.parallel(animations).start();
    }
  }, [
    hasTransition,
    reducedMotion,
    durationMs,
    targetOpacity,
    targetTx,
    targetTy,
    targetScale,
    transOpacity,
    transX,
    transY,
    transScale,
  ]);

  const motion = extracted.motion;
  const motionScaleX = motion?.scaleX;
  const motionScaleY = motion?.scaleY;
  const motionOpacity = motion?.opacity;
  const motionTranslateX = motion?.translateX;
  const motionTranslateY = motion?.translateY;
  const motionScale = motion?.scale;
  const presenceOpacity = useMemo(
    () =>
      preset
        ? hasTransition
          ? Animated.multiply(presenceProgress, transOpacity)
          : presenceProgress
        : hasTransition || styleOpacity !== undefined
          ? transOpacity
          : undefined,
    [preset, hasTransition, styleOpacity, presenceProgress, transOpacity],
  );
  const opacityNode = useMemo(
    () =>
      motionOpacity
        ? presenceOpacity
          ? Animated.multiply(presenceOpacity, motionOpacity)
          : motionOpacity
        : presenceOpacity,
    [motionOpacity, presenceOpacity],
  );

  const animatedTransforms = useMemo(() => {
    const list: Record<string, unknown>[] = [];
    if (preset && !reducedMotion) {
      switch (preset) {
        case "dialog":
          list.push({
            scale: presenceProgress.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }),
          });
          break;
        case "popover":
          list.push({
            scale: presenceProgress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }),
          });
          list.push({
            translateY: presenceProgress.interpolate({ inputRange: [0, 1], outputRange: [-4, 0] }),
          });
          break;
        case "sheet-top":
          list.push({
            translateY: presenceProgress.interpolate({ inputRange: [0, 1], outputRange: [-64, 0] }),
          });
          break;
        case "sheet-bottom":
          list.push({
            translateY: presenceProgress.interpolate({ inputRange: [0, 1], outputRange: [64, 0] }),
          });
          break;
        case "sheet-left":
          list.push({
            translateX: presenceProgress.interpolate({ inputRange: [0, 1], outputRange: [-64, 0] }),
          });
          break;
        case "sheet-right":
          list.push({
            translateX: presenceProgress.interpolate({ inputRange: [0, 1], outputRange: [64, 0] }),
          });
          break;
        case "toast":
          list.push({
            translateY: presenceProgress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }),
          });
          list.push({
            scale: presenceProgress.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }),
          });
          break;
      }
    }
    if (extracted.hasTransform || hasTransition || motion) {
      list.push({ translateX: motionTranslateX ?? transX });
      list.push({ translateY: motionTranslateY ?? transY });
      list.push({ scale: motionScale ?? transScale });
      if (motionScaleX !== undefined) list.push({ scaleX: motionScaleX });
      else if (extracted.scaleX !== undefined) list.push({ scaleX: extracted.scaleX });
      if (motionScaleY !== undefined) list.push({ scaleY: motionScaleY });
      else if (extracted.scaleY !== undefined) list.push({ scaleY: extracted.scaleY });
      if (extracted.rotate !== undefined) {
        list.push({ rotate: extracted.rotate });
      }
    }
    return list;
  }, [
    preset,
    reducedMotion,
    presenceProgress,
    extracted.hasTransform,
    hasTransition,
    Boolean(motion),
    motionTranslateX,
    motionTranslateY,
    motionScale,
    motionScaleX,
    motionScaleY,
    extracted.scaleX,
    extracted.scaleY,
    extracted.rotate,
    transX,
    transY,
    transScale,
  ]);

  const baseRestStyle = useMemo(() => {
    if (!resolvedStyle) return undefined;
    const clone = { ...(resolvedStyle as Record<string, unknown>) };
    delete clone.transform;
    if (opacityNode !== undefined) delete clone.opacity;
    return clone as ViewStyle;
  }, [resolvedStyle, opacityNode]);

  const motionOverlayStyle = useMemo(
    () =>
      ({
        ...(opacityNode !== undefined ? { opacity: opacityNode } : {}),
        ...(animatedTransforms.length > 0 ? { transform: animatedTransforms } : {}),
      }) as ViewStyle,
    [opacityNode, animatedTransforms],
  );

  return (
    <Animated.View
      ref={viewRef as Ref<Animated.AnimatedComponent<typeof RNView>> as never}
      className={className}
      style={[baseRestStyle, motionOverlayStyle] as never}
      {...rnViewProps}
    >
      {children}
    </Animated.View>
  );
}

export type MotionViewProps = CoreAnimatedViewProps & {
  rawStyle?: BridgeStyle;
  customMotion?: boolean;
};

export function MotionView({
  viewRef,
  className,
  rawStyle,
  customMotion,
  style: _ignoredStyle,
  preset,
  hasTransition,
  animatePreset = null,
  phase: _ignoredPhase,
  reducedMotion: _ignored,
  resolvedStyle,
  extracted,
  children,
  ...rnViewProps
}: MotionViewProps) {
  const driver = useMotionDriver();
  const phase = useContext(PortalPhaseContext);
  const reducedMotion = useReducedMotionNative();

  const needsCoreDriver =
    extracted.motion !== null ||
    hasNativeAnimatedEvent(rnViewProps as Record<string, unknown>);
  const compiledMotion = customMotion && !needsCoreDriver ? driver?.lookup?.(className) : undefined;
  if (customMotion && !compiledMotion && !preset && !hasTransition && !animatePreset && !needsCoreDriver) {
    return <RNView ref={viewRef} className={className} style={resolvedStyle} {...rnViewProps}>{children}</RNView>;
  }
  if (driver && !needsCoreDriver) {
    const DriverAnimatedView = driver.AnimatedView;
    return (
      <DriverAnimatedView
        viewRef={viewRef}
        className={className}
        style={resolvedStyle}
        preset={preset}
        hasTransition={hasTransition}
        animatePreset={animatePreset}
        phase={phase}
        reducedMotion={reducedMotion}
        hasUserTransform={extracted.hasTransform}
        compiledMotion={compiledMotion}
        {...rnViewProps}
      >
        {children}
      </DriverAnimatedView>
    );
  }

  return (
    <CoreAnimatedView
      viewRef={viewRef}
      className={className}
      style={rawStyle}
      preset={preset}
      hasTransition={hasTransition}
      animatePreset={animatePreset}
      phase={phase}
      reducedMotion={reducedMotion}
      resolvedStyle={resolvedStyle}
      extracted={extracted}
      {...rnViewProps}
    >
      {children}
    </CoreAnimatedView>
  );
}
