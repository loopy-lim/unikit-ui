import { BRIDGE_MOTION, type BridgeMotionAnimation, type BridgeMotionValue } from "./types";
import type { UniversalTransformValue } from "./motion-registry";
import { interpolateClamped } from "./motion-math";

export type WebMotionValue = BridgeMotionValue & {
  subscribe(listener: () => void): () => void;
};

export type MotionTerm = UniversalTransformValue | BridgeMotionValue;

const DEFAULT_SNAP_MS = 200;

const toValue = (term: MotionTerm): WebMotionValue | null =>
  typeof term === "number" ? null : (term as WebMotionValue);

const dependencies = (terms: MotionTerm[]): WebMotionValue[] =>
  terms.map(toValue).filter((value): value is WebMotionValue => value !== null);

const readOnly = (): never => {
  throw new Error("파생 모션 값은 읽기 전용이에요. createMotionValue로 만든 값만 바꿀 수 있어요.");
};

const derived = (read: () => number, deps: WebMotionValue[]): WebMotionValue => ({
  [BRIDGE_MOTION]: true,
  get: read,
  set: readOnly,
  animateTo: readOnly,
  subscribe(listener) {
    const unsubscribers = deps.map((dep) => dep.subscribe(listener));
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  },
});

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

const requestFrame: (callback: (time: number) => void) => number =
  typeof requestAnimationFrame === "function"
    ? (callback) => requestAnimationFrame(callback)
    : (callback) => setTimeout(() => callback(Date.now()), 16) as unknown as number;

const cancelFrame: (handle: number) => void =
  typeof cancelAnimationFrame === "function"
    ? (handle) => cancelAnimationFrame(handle)
    : (handle) => clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);

export const createMotionValue = (initial: number): WebMotionValue => {
  const listeners = new Set<() => void>();
  let current = initial;
  let frame = 0;
  const notify = () => {
    listeners.forEach((listener) => listener());
  };
  const stop = () => {
    if (frame) cancelFrame(frame);
    frame = 0;
  };
  return {
    [BRIDGE_MOTION]: true,
    get: () => current,
    set(value) {
      stop();
      current = value;
      notify();
    },
    animateTo(value, options: BridgeMotionAnimation = {}) {
      stop();
      const from = current;
      const duration = options.durationMs ?? DEFAULT_SNAP_MS;
      if (duration <= 0 || from === value) {
        current = value;
        notify();
        return;
      }
      const startedAt = Date.now();
      const tick = () => {
        const progress = Math.min(1, (Date.now() - startedAt) / duration);
        current = from + (value - from) * easeOutExpo(progress);
        notify();
        frame = progress < 1 ? requestFrame(tick) : 0;
      };
      frame = requestFrame(tick);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

export const motionAdd = (...terms: MotionTerm[]): WebMotionValue =>
  derived(
    () =>
      terms.reduce<number>(
        (sum, term) => sum + (typeof term === "number" ? term : term.get()),
        0,
      ),
    dependencies(terms),
  );

export const motionSubtract = (minuend: MotionTerm, subtrahend: MotionTerm): WebMotionValue =>
  motionAdd(minuend, motionMultiply(subtrahend, -1));

export const motionMultiply = (left: MotionTerm, right: MotionTerm): WebMotionValue =>
  derived(
    () =>
      (typeof left === "number" ? left : left.get()) *
      (typeof right === "number" ? right : right.get()),
    dependencies([left, right]),
  );

export const motionDivide = (dividend: MotionTerm, divisor: MotionTerm): WebMotionValue =>
  derived(
    () =>
      (typeof dividend === "number" ? dividend : dividend.get()) /
      (typeof divisor === "number" ? divisor : divisor.get()),
    dependencies([dividend, divisor]),
  );

export const motionMap = (
  value: BridgeMotionValue,
  inputRange: number[],
  outputRange: number[],
): WebMotionValue =>
  derived(() => interpolateClamped(value.get(), inputRange, outputRange), [
    value as WebMotionValue,
  ]);

export const subscribeMotionValues = (
  values: BridgeMotionValue[],
  listener: () => void,
): (() => void) => {
  const unsubscribers = values.map((value) => (value as WebMotionValue).subscribe(listener));
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
};
