import type { ViewStyle } from "react-native";

import {
  extractUniversalTransform,
} from "./motion-registry";
import type { BridgeStyle } from "./types";

export type NativeTransformEntry =
  | { translateX: number }
  | { translateY: number }
  | { scale: number }
  | { rotate: string };

export type ResolvedNativeStyleResult = {
  resolvedStyle: ViewStyle | undefined;
  translateX: number;
  translateY: number;
  scale: number;
  rotate: string | undefined;
  hasTransform: boolean;
};

export function resolveNativeStyle(style?: BridgeStyle): ResolvedNativeStyleResult {
  if (!style) {
    return {
      resolvedStyle: undefined,
      translateX: 0,
      translateY: 0,
      scale: 1,
      rotate: undefined,
      hasTransform: false,
    };
  }
  const extracted = extractUniversalTransform(style);
  const rawRest = (extracted.restStyle ?? {}) as Record<string, unknown>;
  const fixedApplied =
    rawRest.position === "fixed" ? { ...rawRest, position: "absolute" } : rawRest;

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
      rotate: undefined,
      hasTransform,
    };
  }

  const transforms: NativeTransformEntry[] = Array.isArray(fixedApplied.transform)
    ? [...(fixedApplied.transform as NativeTransformEntry[])]
    : [];
  if (extracted.translateX !== undefined) transforms.push({ translateX: extracted.translateX });
  if (extracted.translateY !== undefined) transforms.push({ translateY: extracted.translateY });
  if (extracted.scale !== undefined) transforms.push({ scale: extracted.scale });
  if (extracted.rotate !== undefined) transforms.push({ rotate: extracted.rotate });

  const merged: Record<string, unknown> = {
    ...fixedApplied,
    transform: transforms,
  };
  return {
    resolvedStyle: merged as ViewStyle,
    translateX: extracted.translateX ?? 0,
    translateY: extracted.translateY ?? 0,
    scale: extracted.scale ?? 1,
    rotate: extracted.rotate,
    hasTransform: transforms.length > 0,
  };
}
