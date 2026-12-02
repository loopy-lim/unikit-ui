import { describe, expect, test } from "bun:test";
import { createRequire } from "node:module";
import { createMotionLookup, type MotionStylesheet } from "../src/motion/stylesheet";
import { detectOverlayMotionPreset, detectTailwindAnimatePreset, parseNativeTransitionSpec } from "../src/bridge/motion-registry";

const { compileMotionCss }: { compileMotionCss(css: string): MotionStylesheet } = createRequire(import.meta.url)("../tools/motion-css.cjs");

describe("motion stylesheet", () => {
  test("resolves forward references, reuses keyframes and follows CSS source order", () => {
    const sheet = compileMotionCss(`
      .motion-x { transition: opacity 1s ease-in; animation: move 2s linear -100ms infinite alternate both; }
      .motion-y { transition: transform 300ms linear 50ms, background-color .5s ease-out; }
      @keyframes move { from, 50% { transform: translateX(12px) scale(0.5); } to { transform: rotate(.5turn); } 100% { opacity: 0; } }
    `);
    let calls = 0;
    const lookup = createMotionLookup(sheet, frames => ({ frames, id: ++calls }));
    const expected = lookup("motion-x motion-y");
    expect(expected).toEqual(lookup("motion-y motion-x"));
    expect(expected?.animationName).toBe(lookup("motion-x")?.animationName);
    expect(expected).toMatchObject({ animationDelay: -100, animationDuration: 2000, animationIterationCount: "infinite", animationDirection: "alternate", animationFillMode: "both", transitionDuration: [300, 500], transitionProperty: ["transform", "backgroundColor"], transitionDelay: [50, 0] });
    expect(sheet.keyframes.move?.["0%"]).toEqual(sheet.keyframes.move?.["50%"]);
    expect(sheet.keyframes.move?.["100%"]).toEqual({ transform: [{ rotate: "180deg" }], opacity: 0 });
    expect(calls).toBe(1);
    expect(lookup("bg-primary web:motion-x motion-not-registered")).toBeUndefined();
  });

  test("rejects CSS that cannot retain its meaning natively", () => {
    for (const css of [
      ".motion-x { animation: missing 1s }", ".motion-x:hover { transition: opacity 1s }",
      "@media (min-width: 400px) { .motion-x { transition: opacity 1s } }",
      "@keyframes x { 120% { opacity: 1 } }", ".motion-x { transition: opacity -1s }",
      "@keyframes x {} .motion-x { animation: x 1s -2 }", ".motion-x { -moz-transition: opacity 1s }",
      "@-moz-keyframes x { from { opacity: 0 } }", ".motion-x { transition: width 1s }",
      ".motion-x { transition: opacity 1s !important }", ".motion-x { transition: -webkit-transform 1s }",
      "@keyframes x { to { transform: translateY(1em) } }", ".motion-x { animation: x 1s, y 2s }",
    ]) expect(() => compileMotionCss(css)).toThrow();
  });

  test("ordinary, prefixed and inherited names do not activate built-in motion", () => {
    for (const classes of ["h-8 bg-primary", "web:transition-opacity motion-travel", "unikit-test animate-other constructor"]) {
      expect(detectOverlayMotionPreset(classes)).toBeNull();
      expect(detectTailwindAnimatePreset(classes)).toBeNull();
      expect(parseNativeTransitionSpec(classes)).toBeNull();
    }
  });
});
