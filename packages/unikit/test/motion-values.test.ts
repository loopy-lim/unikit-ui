import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  View as WebView,
  createMotionValue,
  motionAdd,
  motionDivide,
  motionMap,
  motionMultiply,
  motionSubtract,
  useDrag,
} from "../src/bridge/web";
import { extractUniversalTransform } from "../src/bridge/motion-registry";
import { interpolateClamped } from "../src/bridge/motion-math";
import { resolveWebStyle } from "../src/bridge/web-primitives";
import { Slider } from "../src/components/slider";

describe("motion values (web runtime)", () => {
  test("createMotionValue starts at its initial value and notifies subscribers through derived values", () => {
    const base = createMotionValue(10);
    const gain = createMotionValue(2);
    const product = motionMultiply(base, gain);
    const sum = motionAdd(product, 5, -1);
    expect(sum.get()).toBe(24);
    const seen: number[] = [];
    const unsubscribe = base.subscribe(() => seen.push(sum.get()));
    base.set(20);
    expect(sum.get()).toBe(44);
    expect(seen).toEqual([44]);
    unsubscribe();
    base.set(0);
    expect(seen).toEqual([44]);
  });

  test("motionSubtract, motionDivide and motionMap follow the clamped piecewise contract", () => {
    const value = createMotionValue(300);
    const mapped = motionMap(value, [-100, 0, 100], [-18, 0, 100]);
    expect(mapped.get()).toBe(100);
    value.set(-400);
    expect(mapped.get()).toBe(-18);
    value.set(50);
    expect(mapped.get()).toBe(50);
    value.set(-50);
    expect(mapped.get()).toBe(-9);
    expect(motionSubtract(value, 10).get()).toBe(-60);
    expect(motionDivide(value, 2).get()).toBe(-25);
    expect(() => mapped.set(1)).toThrow();
    expect(interpolateClamped(15, [0, 10, 20], [0, 100, 110])).toBe(105);
  });

  test("animateTo tweens toward the target on the next frame and get() reports the target", async () => {
    const value = createMotionValue(0);
    const frames: number[] = [];
    value.subscribe(() => frames.push(value.get()));
    value.animateTo(100, { durationMs: 32 });
    expect(value.get()).toBe(0);
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(value.get()).toBe(100);
    expect(frames.length).toBeGreaterThan(1);
    expect(frames.at(-1)).toBe(100);
  });

  test("web View renders motion values into the static transform and opacity for the first paint", () => {
    const shift = createMotionValue(12);
    const fade = createMotionValue(0.5);
    const html = renderToStaticMarkup(
      createElement(WebView, { style: { translateY: shift, opacity: fade } }),
    );
    expect(html).toContain("transform:translateY(12px)");
    expect(html).toContain("opacity:0.5");
    const scaleX = createMotionValue(40);
    const extracted = extractUniversalTransform({ scaleX });
    expect(extracted.hasMotion).toBe(true);
    expect(extracted.hasTransformShorthand).toBe(true);
    expect(resolveWebStyle({ scaleX, left: 3 })).toEqual({ left: 3, transform: "scaleX(40)" });
    expect(resolveWebStyle({ height: "50%" })).toEqual({ height: "50%" });
  });
});

describe("useDrag track (web pointer events)", () => {
  test("offset follows the tracked axis through the rubber-band map and resets on release", () => {
    let result: ReturnType<typeof useDrag> | undefined;
    const ends: Array<unknown> = [];
    function Probe() {
      result = useDrag({
        track: { axis: "y", map: { inputRange: [-1000, 0, 1000], outputRange: [-180, 0, 1000] } },
        onEnd: (event) => ends.push(event),
      });
      return null;
    }
    renderToStaticMarkup(createElement(Probe));
    const handlers = result!.dragHandlers as Record<(event: unknown) => void>;
    const pointer = (x: number, y: number, button = 0) => ({
      button,
      pointerId: 1,
      clientX: x,
      clientY: y,
      currentTarget: { setPointerCapture: () => {} },
    });
    expect(result!.offset?.get()).toBe(0);
    handlers.onPointerDown(pointer(10, 100, 2));
    handlers.onPointerMove(pointer(10, 150, 2));
    handlers.onPointerUp(pointer(10, 150, 2));
    expect(ends).toHaveLength(0);
    handlers.onPointerDown(pointer(10, 100));
    handlers.onPointerMove(pointer(10, 150));
    expect(result!.offset?.get()).toBe(50);
    handlers.onPointerMove(pointer(10, 40));
    expect(result!.offset?.get()).toBeCloseTo(-10.8);
    handlers.onPointerUp(pointer(10, 40));
    expect(ends).toHaveLength(1);
    expect((ends[0] as { dy: number }).dy).toBe(-60);
    expect(result!.offset?.get()).toBe(0);
  });
});

describe("gesture-tracked slider (static first paint)", () => {
  test("slider single thumb fills from the minimum to the value; a range fills between thumbs", () => {
    const single = renderToStaticMarkup(createElement(Slider, { defaultValue: [40] }));
    expect(single).toContain("left:0%");
    expect(single).toContain("width:40%");
    const range = renderToStaticMarkup(createElement(Slider, { defaultValue: [25, 75] }));
    expect(range).toContain("left:25%");
    expect(range).toContain("width:50%");
  });

  test("slider with no thumbs renders an empty track and no fill", () => {
    const html = renderToStaticMarkup(createElement(Slider, { defaultValue: [] }));
    expect(html).not.toContain('role="slider"');
    expect(html).toContain("left:0%;width:0%");
    expect(html).toContain("bg-muted");
  });
});
