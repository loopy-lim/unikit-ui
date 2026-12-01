export const BRIDGE_MOTION = "__unikitMotion";

export type BridgeMotionAnimation = {
  durationMs?: number;
};

export type BridgeMotionValue = {
  readonly [BRIDGE_MOTION]: true;

  get(): number;

  set(value: number): void;

  animateTo(value: number, options?: BridgeMotionAnimation): void;
};

export const isBridgeMotionValue = (
  value: unknown,
): value is BridgeMotionValue =>
  typeof value === "object" &&
  value !== null &&
  (value as Record<string, unknown>)[BRIDGE_MOTION] === true;

export type DragTrack = {
  axis: "x" | "y";

  map?: {
    inputRange: number[];
    outputRange: number[];
  };
};
