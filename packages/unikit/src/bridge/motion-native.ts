import { Animated, Easing } from "react-native";

import {
  BRIDGE_MOTION,
  type BridgeMotionAnimation,
  type BridgeMotionValue,
} from "./types";
import type { UniversalTransformValue } from "./motion-registry";
import { interpolateClamped } from "./motion-math";

export type NativeMotionNode =
  | Animated.Value
  | Animated.AnimatedInterpolation<number>;

export type NativeMotionValue = BridgeMotionValue & {
  node: NativeMotionNode;
  observe(value: number): void;
  subscribe(listener: () => void): () => void;
};

export type MotionTerm = UniversalTransformValue | BridgeMotionValue;

const SNAP_EASING = Easing.bezier(0.22, 1, 0.36, 1);
const DEFAULT_SNAP_MS = 200;

type NativeNodeArg = NativeMotionNode | number;

const toNode = (term: MotionTerm): NativeNodeArg =>
  typeof term === "number" ? term : (term as NativeMotionValue).node;

const toValue = (term: MotionTerm): NativeMotionValue | null =>
  typeof term === "number" ? null : (term as NativeMotionValue);

const dependencies = (terms: MotionTerm[]): NativeMotionValue[] =>
  terms.map(toValue).filter((value): value is NativeMotionValue => value !== null);

const readOnly = (): never => {
  throw new Error("파생 모션 값은 읽기 전용이에요. createMotionValue로 만든 값만 바꿀 수 있어요.");
};

const derived = (
  node: NativeMotionNode,
  read: () => number,
  deps: NativeMotionValue[],
): NativeMotionValue => ({
  [BRIDGE_MOTION]: true,
  node,
  get: read,
  set: readOnly,
  animateTo: readOnly,
  observe: readOnly,
  subscribe(listener) {
    const unsubscribers = deps.map((dep) => dep.subscribe(listener));
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  },
});

export const createMotionValue = (initial: number): NativeMotionValue => {
  const node = new Animated.Value(initial);
  const listeners = new Set<() => void>();
  let current = initial;
  let running: Animated.CompositeAnimation | null = null;
  const notify = () => {
    listeners.forEach((listener) => listener());
  };
  const stop = () => {
    running?.stop();
    running = null;
  };
  return {
    [BRIDGE_MOTION]: true,
    node,
    get: () => current,
    set(value) {
      stop();
      current = value;
      node.setValue(value);
      notify();
    },
    observe(value) {
      current = value;
    },
    animateTo(value, options: BridgeMotionAnimation = {}) {
      stop();
      current = value;
      running = Animated.timing(node, {
        toValue: value,
        duration: options.durationMs ?? DEFAULT_SNAP_MS,
        easing: SNAP_EASING,
        useNativeDriver: true,
      });
      running.start();
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

type NativeAdd = (...nodes: NativeNodeArg[]) => Animated.AnimatedAddition;
const nativeAdd = Animated.add as unknown as NativeAdd;
const nativeMultiply = Animated.multiply as unknown as (
  left: NativeNodeArg,
  right: NativeNodeArg,
) => Animated.AnimatedMultiplication;
const nativeDivide = Animated.divide as unknown as (
  dividend: NativeNodeArg,
  divisor: NativeNodeArg,
) => Animated.AnimatedDivision;

export const motionAdd = (...terms: MotionTerm[]): NativeMotionValue => {
  const nodes = terms.map(toNode);
  const reads = terms.map((term) =>
    typeof term === "number" ? () => term : () => (term as NativeMotionValue).get(),
  );
  return derived(
    nativeAdd(...nodes),
    () => reads.reduce((sum, read) => sum + read(), 0),
    dependencies(terms),
  );
};

export const motionSubtract = (minuend: MotionTerm, subtrahend: MotionTerm): NativeMotionValue =>
  motionAdd(minuend, motionMultiply(subtrahend, -1));

export const motionMultiply = (left: MotionTerm, right: MotionTerm): NativeMotionValue => {
  const readLeft = () => (typeof left === "number" ? left : (left as NativeMotionValue).get());
  const readRight = () => (typeof right === "number" ? right : (right as NativeMotionValue).get());
  return derived(
    nativeMultiply(toNode(left), toNode(right)),
    () => readLeft() * readRight(),
    dependencies([left, right]),
  );
};

export const motionDivide = (dividend: MotionTerm, divisor: MotionTerm): NativeMotionValue => {
  const readDividend = () =>
    typeof dividend === "number" ? dividend : (dividend as NativeMotionValue).get();
  const readDivisor = () =>
    typeof divisor === "number" ? divisor : (divisor as NativeMotionValue).get();
  return derived(
    nativeDivide(toNode(dividend), toNode(divisor)),
    () => readDividend() / readDivisor(),
    dependencies([dividend, divisor]),
  );
};

export const motionMap = (
  value: BridgeMotionValue,
  inputRange: number[],
  outputRange: number[],
): NativeMotionValue =>
  derived(
    ((value as NativeMotionValue).node as Animated.Value).interpolate({
      inputRange,
      outputRange,
      extrapolate: "clamp",
    }),
    () => interpolateClamped(value.get(), inputRange, outputRange),
    [value as NativeMotionValue],
  );


export const subscribeMotionValues = (
  values: BridgeMotionValue[],
  listener: () => void,
): (() => void) => {
  const unsubscribers = values.map((value) => (value as NativeMotionValue).subscribe(listener));
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
};

export const isNativeMotionValue = (value: unknown): value is NativeMotionValue =>
  typeof value === "object" &&
  value !== null &&
  (value as Record<string, unknown>)[BRIDGE_MOTION] === true &&
  "node" in (value as Record<string, unknown>);
