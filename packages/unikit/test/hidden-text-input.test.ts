import { describe, expect, spyOn, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TextInput as WebTextInput } from "../src/bridge/web";
import {
  hasTransparentText,
  hiddenTextNativeProps,
  isTransparentTextColor,
} from "../src/bridge/native-style";
import { Input } from "../src/components/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../src/components/input-otp";
import { Textarea } from "../src/components/textarea";

describe("hidden text input — Android 투명 글자색 가드 (text-transparent → color 0)", () => {
  test("isTransparentTextColor recognizes every zero-alpha form that reaches Android as integer 0", () => {
    expect(isTransparentTextColor(0)).toBe(true);
    expect(isTransparentTextColor(0x00000000)).toBe(true);
    expect(isTransparentTextColor("transparent")).toBe(true);
    expect(isTransparentTextColor("#00000000")).toBe(true);
    expect(isTransparentTextColor("rgba(0, 0, 0, 0)")).toBe(true);
    expect(isTransparentTextColor("rgba(255, 255, 255, .0)")).toBe(true);
    expect(isTransparentTextColor("#0000")).toBe(true);
  });

  test("isTransparentTextColor leaves visible and near-transparent colors alone", () => {
    expect(isTransparentTextColor("#00000001")).toBe(false);
    expect(isTransparentTextColor("#0001")).toBe(false);
    expect(isTransparentTextColor("#11223344")).toBe(false);
    expect(isTransparentTextColor("rgba(0, 0, 0, 0.5)")).toBe(false);
    expect(isTransparentTextColor("#fff")).toBe(false);
    expect(isTransparentTextColor("#ffffff")).toBe(false);
    expect(isTransparentTextColor("black")).toBe(false);
    expect(isTransparentTextColor(undefined)).toBe(false);
    expect(isTransparentTextColor(null)).toBe(false);
    expect(isTransparentTextColor({})).toBe(false);
  });

  test("hasTransparentText reads both the style object and the text-transparent class token", () => {
    expect(hasTransparentText({ color: 0 })).toBe(true);
    expect(hasTransparentText({ color: "transparent" })).toBe(true);
    expect(hasTransparentText(undefined, "absolute inset-0 text-transparent")).toBe(true);
    expect(hasTransparentText(undefined, "text-transparent opacity-0")).toBe(true);
    expect(hasTransparentText({}, "opacity-0")).toBe(false);
    expect(hasTransparentText(undefined, "text-transparent-foo")).toBe(false);
    expect(hasTransparentText(undefined)).toBe(false);
    expect(hasTransparentText(undefined, "")).toBe(false);
  });

  test("hiddenTextNativeProps replaces the zero-alpha color with a non-zero alpha color Android cannot collapse to black", () => {
    const hidden = hiddenTextNativeProps({ color: "transparent", fontSize: 14 });
    expect(hidden.style).toEqual({ fontSize: 14, color: 0x00000001 });
    expect(hidden.style.color).not.toBe(0);
    expect(isTransparentTextColor(hidden.style.color)).toBe(false);
    expect(hidden.caretHidden).toBe(true);
    expect(hidden.selectionColor).toBe("transparent");
    expect(hidden.underlineColorAndroid).toBe("transparent");
    expect(hiddenTextNativeProps().style).toEqual({ color: 0x00000001 });
  });

  test("the guard color survives RN normalizeColor as a non-zero Android int while text-transparent collapses to 0", async () => {
    const mod = (await import("@react-native/normalize-colors")) as unknown as {
      default?: (c: unknown) => number | null;
    };
    const normalize = mod.default ?? (mod as unknown as { default: (c: unknown) => number | null }).default;
    const toAndroidInt = (c: unknown) => {
      const n = normalize(c);
      return ((((n << 24) | (n >>> 8)) >>> 0) | 0);
    };
    expect(toAndroidInt("transparent")).toBe(0);
    expect(toAndroidInt("#00000000")).toBe(0);
    expect(toAndroidInt(hiddenTextNativeProps().style.color)).toBe(16777216);
    expect(toAndroidInt(hiddenTextNativeProps().style.color)).not.toBe(0);
  });

  test("native TextInput wires the guard for className- and style-borne transparent text", async () => {
    const source = await Bun.file(new URL("../src/bridge/native-primitives.tsx", import.meta.url)).text();
    expect(source).toContain('hasTransparentText(resolvedStyle, className)');
    expect(source).toContain("hiddenTextNativeProps(resolvedStyle)");
    expect(source).toContain("caretHidden={caretHidden ?? hidden?.caretHidden}");
    expect(source).toContain("selectionColor={selectionColor ?? hidden?.selectionColor}");
    expect(source).toContain("underlineColorAndroid={underlineColorAndroid ?? hidden?.underlineColorAndroid}");
    expect(source).toContain("style={(hidden?.style ?? resolvedStyle) as TextStyle | undefined}");
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(/);
  });

  test("native-style keeps the Android guard free of raw color literals (audit:design (b))", async () => {
    const source = await Bun.file(new URL("../src/bridge/native-style.ts", import.meta.url)).text();
    const code = source.replace(/^\s*\/\/.*$/gm, "");
    expect(code).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/);
  });
});

describe("hidden text input — web bridge caret/selection props", () => {
  test("web TextInput maps caretHidden to caret-color: transparent and drops RN-only props before react-strict-dom sees them", () => {
    const consoleError = spyOn(console, "error").mockImplementation(() => {});
    try {
      const markup = renderToStaticMarkup(
        createElement(WebTextInput, {
          caretHidden: true,
          selectionColor: "transparent",
          underlineColorAndroid: "transparent",
          className: "opacity-0",
        }),
      );
      expect(consoleError).not.toHaveBeenCalled();
      expect(markup).toContain("caret-color:transparent");
      expect(markup).not.toContain("selectionColor");
      expect(markup).not.toContain("underlineColorAndroid");
      expect(markup).not.toContain("caretHidden");
    } finally {
      consoleError.mockRestore();
    }
  });

  test("web TextInput without caretHidden keeps the caret visible", () => {
    const markup = renderToStaticMarkup(createElement(WebTextInput, { className: "h-9" }));
    expect(markup).not.toContain("caret-color");
  });
});

describe("InputOTP hidden input — caret·selection·underline·focus ring 정리", () => {
  const renderOTP = (className?: string) =>
    renderToStaticMarkup(
      createElement(
        InputOTP,
        { maxLength: 6, className },
        createElement(
          InputOTPGroup,
          null,
          createElement(InputOTPSlot, { index: 0 }),
          createElement(InputOTPSlot, { index: 1 }),
        ),
      ),
    );

  test("hidden input hides the caret on web via caret-color and keeps opacity-0 + bg-transparent", () => {
    const consoleError = spyOn(console, "error").mockImplementation(() => {});
    try {
      const markup = renderOTP();
      expect(consoleError).not.toHaveBeenCalled();
      const input = markup.match(/<input\b[^>]*>/)?.[0] ?? "";
      expect(input).not.toBe("");
      expect(input).toContain("caret-color:transparent");
      expect(input).toContain("opacity-0");
      expect(input).toContain("bg-transparent");
      expect(input).toContain("absolute");
      expect(input).toContain("inset-0");
      expect(input).toContain("web:outline-none");
      expect(input).toContain("focus:outline-none");
      expect(input).toContain("focus:ring-0");
    } finally {
      consoleError.mockRestore();
    }
  });

  test("consumer text-transparent on InputOTP className still lands after the outline/ring reset", () => {
    const markup = renderOTP("text-transparent");
    const input = markup.match(/<input\b[^>]*>/)?.[0] ?? "";
    expect(input).toContain("text-transparent");
    expect(input).toContain("focus:outline-none");
    expect(input).toContain("focus:ring-0");
  });

  test("Input and Textarea keep the unprefixed focus ring paired with web:outline-none and never gain a native outline", () => {
    const input = renderToStaticMarkup(createElement(Input, null));
    const inputTag = input.match(/<input\b[^>]*>/)?.[0] ?? "";
    expect(inputTag).toContain("focus:ring-3");
    expect(inputTag).toContain("focus:ring-ring/50");
    expect(inputTag).toContain("focus:border-ring");
    expect(inputTag).toContain("web:outline-none");
    expect(inputTag).not.toContain("focus:outline-2");
    expect(inputTag).not.toContain("outline-2");

    const textarea = renderToStaticMarkup(createElement(Textarea, null));
    const textareaTag = textarea.match(/<textarea\b[^>]*>/)?.[0] ?? "";
    expect(textareaTag).toContain("focus:ring-3");
    expect(textareaTag).toContain("focus:ring-ring/50");
    expect(textareaTag).toContain("web:outline-none");
    expect(textareaTag).not.toContain("focus:outline-2");
  });
});
