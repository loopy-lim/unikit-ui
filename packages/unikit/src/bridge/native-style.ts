import type { TextStyle, ViewStyle } from "react-native";

import {
  extractUniversalTransform,
  type UniversalTransformValue,
} from "./motion-registry";
import type { NativeMotionNode } from "./motion-native";
import {
  isBridgeMotionValue,
  type BridgeMotionValue,
  type BridgeStyle,
} from "./types";

export type NativeTransformEntry =
  | { translateX: number }
  | { translateY: number }
  | { scale: number }
  | { scaleX: number }
  | { scaleY: number }
  | { rotate: string };

export type NativeMotionStyle = {
  translateX?: NativeMotionNode;
  translateY?: NativeMotionNode;
  scale?: NativeMotionNode;
  scaleX?: NativeMotionNode;
  scaleY?: NativeMotionNode;
  opacity?: NativeMotionNode;
};

export type ResolvedNativeStyleResult = {
  resolvedStyle: ViewStyle | undefined;
  translateX: number;
  translateY: number;
  scale: number;
  scaleX: number | undefined;
  scaleY: number | undefined;
  rotate: string | undefined;
  hasTransform: boolean;
  motion: NativeMotionStyle | null;
};

const staticNumber = (value: UniversalTransformValue | undefined): number | undefined =>
  typeof value === "number" ? value : undefined;

const motionNode = (value: UniversalTransformValue | undefined): NativeMotionNode | undefined =>
  isBridgeMotionValue(value) ? (value as unknown as { node: NativeMotionNode }).node : undefined;

export function resolveNativeStyle(style?: BridgeStyle): ResolvedNativeStyleResult {
  if (!style) {
    return {
      resolvedStyle: undefined,
      translateX: 0,
      translateY: 0,
      scale: 1,
      scaleX: undefined,
      scaleY: undefined,
      rotate: undefined,
      hasTransform: false,
      motion: null,
    };
  }
  const extracted = extractUniversalTransform(style);
  const tx = staticNumber(extracted.translateX);
  const ty = staticNumber(extracted.translateY);
  const sc = staticNumber(extracted.scale);
  const sx = staticNumber(extracted.scaleX);
  const sy = staticNumber(extracted.scaleY);
  const rawRest = (extracted.restStyle ?? {}) as Record<string, unknown>;
  const fixedApplied =
    rawRest.position === "fixed" ? { ...rawRest, position: "absolute" } : rawRest;
  const motionNodes: NativeMotionStyle = {
    translateX: motionNode(extracted.translateX),
    translateY: motionNode(extracted.translateY),
    scale: motionNode(extracted.scale),
    scaleX: motionNode(extracted.scaleX),
    scaleY: motionNode(extracted.scaleY),
    opacity: extracted.opacity ? (extracted.opacity as unknown as { node: NativeMotionNode }).node : undefined,
  };
  const motion =
    Object.values(motionNodes).some((node) => node !== undefined) ? motionNodes : null;

  if (!extracted.hasTransformShorthand) {
    const existing = fixedApplied.transform;
    const hasTransform = Array.isArray(existing) ? existing.length > 0 : Boolean(existing);
    return {
      resolvedStyle: (Object.keys(fixedApplied).length > 0
        ? fixedApplied
        : undefined) as ViewStyle | undefined,
      translateX: 0,
      translateY: 0,
      scale: 1,
      scaleX: undefined,
      scaleY: undefined,
      rotate: undefined,
      hasTransform,
      motion,
    };
  }

  const transforms: NativeTransformEntry[] = Array.isArray(fixedApplied.transform)
    ? [...(fixedApplied.transform as NativeTransformEntry[])]
    : [];
  if (tx !== undefined) transforms.push({ translateX: tx });
  if (ty !== undefined) transforms.push({ translateY: ty });
  if (sc !== undefined) transforms.push({ scale: sc });
  if (sx !== undefined) transforms.push({ scaleX: sx });
  if (sy !== undefined) transforms.push({ scaleY: sy });
  if (extracted.rotate !== undefined) transforms.push({ rotate: extracted.rotate });

  const merged: Record<string, unknown> = {
    ...fixedApplied,
    transform: transforms,
  };
  return {
    resolvedStyle: merged as ViewStyle,
    translateX: tx ?? 0,
    translateY: ty ?? 0,
    scale: sc ?? 1,
    scaleX: sx,
    scaleY: sy,
    rotate: extracted.rotate,
    hasTransform: transforms.length > 0,
    motion,
  };
}

export const motionNodeOf = (value: BridgeMotionValue | undefined): NativeMotionNode | undefined =>
  value ? motionNode(value) : undefined;

const TRANSPARENT_COLOR = 0x00000000;
const HEX_WITH_ALPHA = /^#(?:[0-9a-f]{4}|[0-9a-f]{8})$/i;
const RGBA_ALPHA_ZERO = /^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0?\.?0*\s*\)$/;
const TEXT_TRANSPARENT_CLASS = /(?:^|\s)text-transparent(?:\s|$)/;
const NEARLY_TRANSPARENT_TEXT_COLOR = 0x00000001;

export const isTransparentTextColor = (color: unknown): boolean => {
  if (color === TRANSPARENT_COLOR) return true;
  if (typeof color !== "string") return false;
  const value = color.trim().toLowerCase();
  if (value === "transparent") return true;
  if (HEX_WITH_ALPHA.test(value)) {
    return value.length === 5 ? value.endsWith("0") : value.endsWith("00");
  }
  return RGBA_ALPHA_ZERO.test(value);
};

export const hasTransparentText = (
  style: ViewStyle | undefined,
  className?: string,
): boolean =>
  isTransparentTextColor((style as { color?: unknown } | undefined)?.color) ||
  (className !== undefined && TEXT_TRANSPARENT_CLASS.test(className));

export type HiddenTextNativeProps = {
  style: TextStyle;
  caretHidden: true;
  selectionColor: "transparent";
  underlineColorAndroid: "transparent";
};

export const hiddenTextNativeProps = (style: ViewStyle = {}): HiddenTextNativeProps => {
  const { color: _color, ...rest } = style as ViewStyle & { color?: unknown };
  return {
    style: { ...rest, color: NEARLY_TRANSPARENT_TEXT_COLOR } as TextStyle,
    caretHidden: true,
    selectionColor: "transparent",
    underlineColorAndroid: "transparent",
  };
};
