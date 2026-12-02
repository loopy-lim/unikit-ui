import type { ComponentType, ReactNode } from "react";
import { isBridgeMotionValue, type BridgeStyle, type BridgeMotionValue, type LoopPulseProps, type LoopRotateProps } from "./types";

export type OverlayMotionPreset =
  | "backdrop"
  | "dialog"
  | "popover"
  | "sheet-top"
  | "sheet-bottom"
  | "sheet-left"
  | "sheet-right"
  | "toast";

export type TailwindAnimatePreset = "spin" | "pulse" | "bounce" | "ping";

export type NativeTransitionTiming =
  | "default"
  | "linear"
  | "ease-in"
  | "ease-out"
  | "ease-in-out";

export type NativeTransitionSpec = {
  properties: string[];
  durationMs: number;
  delayMs: number;
  timing: NativeTransitionTiming;
};

export type OverlayMotionPhase = "enter" | "exit";

export type NativeMotionViewProps = {
  viewRef?: unknown;
  className?: string;
  style?: unknown;
  preset: OverlayMotionPreset | null;
  hasTransition: boolean;
  animatePreset?: TailwindAnimatePreset | null;
  phase: OverlayMotionPhase;
  reducedMotion: boolean;
  hasUserTransform: boolean;
  compiledMotion?: object;
  children?: ReactNode;
  [key: string]: unknown;
};

export type NativeMotionBackdropProps = {
  className?: string;
  phase: OverlayMotionPhase;
  reducedMotion: boolean;
  children?: ReactNode;
};

export type NativeMotionDriver = {
  lookup?: (className?: string) => object | undefined;
  AnimatedView: ComponentType<NativeMotionViewProps>;
  Backdrop: ComponentType<NativeMotionBackdropProps>;
  LoopRotate: ComponentType<LoopRotateProps & { reducedMotion: boolean }>;
  LoopPulse: ComponentType<LoopPulseProps & { reducedMotion: boolean }>;
};

const OVERLAY_PRESET_MAP: Record<string, OverlayMotionPreset> = {
  "unikit-backdrop-in": "backdrop",
  "unikit-dialog-in": "dialog",
  "unikit-popover-in": "popover",
  "unikit-sheet-in-top": "sheet-top",
  "unikit-sheet-in-bottom": "sheet-bottom",
  "unikit-sheet-in-left": "sheet-left",
  "unikit-sheet-in-right": "sheet-right",
  "unikit-toast-in": "toast",
};

const TRANSITION_PROPERTY_MAP: Record<string, string[]> = {
  "transition-all": ["all"],
  "transition-transform": ["transform"],
  "transition-opacity": ["opacity"],
  "transition-colors": ["backgroundColor", "borderColor"],
  "transition-shadow": [
    "shadowColor",
    "shadowOpacity",
    "shadowRadius",
    "elevation",
  ],
  transition: ["backgroundColor", "borderColor", "opacity", "transform"],
};

const EASE_TOKEN_MAP: Record<string, NativeTransitionTiming> = {
  "ease-linear": "linear",
  "ease-in": "ease-in",
  "ease-out": "ease-out",
  "ease-in-out": "ease-in-out",
};

const ANIMATE_PRESET_MAP: Record<string, TailwindAnimatePreset | null> = {
  "animate-spin": "spin",
  "animate-pulse": "pulse",
  "animate-bounce": "bounce",
  "animate-ping": "ping",
  "animate-none": null,
};

const DURATION_TOKEN_RE = /^duration-(\d+)$/;
const DELAY_TOKEN_RE = /^delay-(\d+)$/;
const ROTATE_TOKEN_RE = /^(-?)rotate-(\d+)$/;

export function detectOverlayMotionPreset(
  className?: string,
): OverlayMotionPreset | null {
  if (!className?.includes("unikit-")) return null;
  let found: OverlayMotionPreset | null = null;
  for (const token of className.trim().split(/\s+/)) {
    if (!token || token.includes(":")) continue;
    const preset = Object.hasOwn(OVERLAY_PRESET_MAP, token) && OVERLAY_PRESET_MAP[token];
    if (preset) found = preset;
  }
  return found;
}

export function parseNativeTransitionSpec(
  className?: string,
): NativeTransitionSpec | null {
  if (!className?.includes("transition")) return null;
  let properties: string[] | null = null;
  let durationMs = 150;
  let delayMs = 0;
  let timing: NativeTransitionTiming = "default";

  for (const token of className.trim().split(/\s+/)) {
    if (!token || token.includes(":")) continue;
    if (token === "transition-none") {
      properties = null;
      continue;
    }
    const mappedProps = Object.hasOwn(TRANSITION_PROPERTY_MAP, token) && TRANSITION_PROPERTY_MAP[token];
    if (mappedProps) {
      properties = mappedProps;
      continue;
    }
    const durationMatch = DURATION_TOKEN_RE.exec(token);
    if (durationMatch) {
      durationMs = Number(durationMatch[1]);
      continue;
    }
    const delayMatch = DELAY_TOKEN_RE.exec(token);
    if (delayMatch) {
      delayMs = Number(delayMatch[1]);
      continue;
    }
    const mappedEase = Object.hasOwn(EASE_TOKEN_MAP, token) && EASE_TOKEN_MAP[token];
    if (mappedEase) {
      timing = mappedEase;
    }
  }

  if (!properties) return null;
  return { properties, durationMs, delayMs, timing };
}

export function hasNativeTransitionClass(className?: string): boolean {
  return parseNativeTransitionSpec(className) !== null;
}

export function detectTailwindAnimatePreset(
  className?: string,
): TailwindAnimatePreset | null {
  if (!className?.includes("animate-")) return null;
  let found: TailwindAnimatePreset | null = null;
  for (const token of className.trim().split(/\s+/)) {
    if (!token || token.includes(":")) continue;
    if (Object.hasOwn(ANIMATE_PRESET_MAP, token)) {
      found = ANIMATE_PRESET_MAP[token];
    }
  }
  return found;
}

export function parseDurationMs(className?: string, fallback = 200): number {
  if (!className) return fallback;
  let result = fallback;
  for (const token of className.trim().split(/\s+/)) {
    if (!token || token.includes(":")) continue;
    const match = DURATION_TOKEN_RE.exec(token);
    if (match) result = Number(match[1]);
  }
  return result;
}

export function parseRotateDeg(className?: string): number | null {
  if (!className) return null;
  let deg: number | null = null;
  for (const token of className.trim().split(/\s+/)) {
    if (!token || token.includes(":")) continue;
    const match = ROTATE_TOKEN_RE.exec(token);
    if (match) {
      const value = Number(match[2]);
      deg = match[1] === "-" ? -value : value;
    }
  }
  return deg;
}

export type UniversalTransformValue = number | BridgeMotionValue;

export type ExtractedUniversalTransform = {
  translateX?: UniversalTransformValue;
  translateY?: UniversalTransformValue;
  scale?: UniversalTransformValue;
  scaleX?: UniversalTransformValue;
  scaleY?: UniversalTransformValue;
  rotate?: string;
  opacity?: BridgeMotionValue;
  restStyle: BridgeStyle | undefined;
  hasTransformShorthand: boolean;
  hasMotion: boolean;
};


const isNumericTransform = (value: unknown): value is number => typeof value === "number";

export function extractUniversalTransform(
  style?: BridgeStyle,
): ExtractedUniversalTransform {
  if (!style) {
    return { restStyle: undefined, hasTransformShorthand: false, hasMotion: false };
  }
  const { translateX, translateY, scale, scaleX, scaleY, rotate, ...rest } = style;
  const opacity = rest.opacity;
  const opacityMotion = isBridgeMotionValue(opacity) ? opacity : undefined;
  if (opacityMotion) delete rest.opacity;
  const tx = isNumericTransform(translateX) || isBridgeMotionValue(translateX) ? translateX : undefined;
  const ty = isNumericTransform(translateY) || isBridgeMotionValue(translateY) ? translateY : undefined;
  const sc = isNumericTransform(scale) || isBridgeMotionValue(scale) ? scale : undefined;
  const sx = isNumericTransform(scaleX) || isBridgeMotionValue(scaleX) ? scaleX : undefined;
  const sy = isNumericTransform(scaleY) || isBridgeMotionValue(scaleY) ? scaleY : undefined;
  const rot = typeof rotate === "string" ? rotate : undefined;
  const hasTransformShorthand =
    tx !== undefined || ty !== undefined || sc !== undefined || sx !== undefined || sy !== undefined || rot !== undefined;
  const hasMotion =
    isBridgeMotionValue(tx) || isBridgeMotionValue(ty) || isBridgeMotionValue(sc) ||
    isBridgeMotionValue(sx) || isBridgeMotionValue(sy) || opacityMotion !== undefined;
  const restKeys = Object.keys(rest);
  const restStyle = hasTransformShorthand
    ? restKeys.length > 0
      ? rest
      : undefined
    : opacityMotion
      ? restKeys.length > 0
        ? rest
        : undefined
      : style;
  return {
    translateX: tx,
    translateY: ty,
    scale: sc,
    scaleX: sx,
    scaleY: sy,
    rotate: rot,
    opacity: opacityMotion,
    restStyle,
    hasTransformShorthand,
    hasMotion: Boolean(hasMotion),
  };
}

let activeMotionDriver: NativeMotionDriver | null = null;
const driverListeners = new Set<() => void>();

export function setMotionDriver(driver: NativeMotionDriver | null): void {
  activeMotionDriver = driver;
  driverListeners.forEach((listener) => listener());
}

export function getMotionDriver(): NativeMotionDriver | null {
  return activeMotionDriver;
}

export function subscribeMotionDriver(listener: () => void): () => void {
  driverListeners.add(listener);
  return () => {
    driverListeners.delete(listener);
  };
}
