import { expect, test } from "bun:test";
import { strictHostProps } from "../src/bridge/native-strict-dom";

test("explicit native roles retain their React Native accessibility traits", () => {
  const props = { role: "button", style: { position: "static" }, accessibilityLabel: "Control" };

  expect(strictHostProps(props, "search")).toEqual({ accessibilityRole: "search", accessibilityLabel: "Control" });
  expect(strictHostProps(props, "slider")).toEqual({ accessibilityRole: "adjustable", accessibilityLabel: "Control" });
  expect(strictHostProps(props)).toEqual({ role: "button", accessibilityLabel: "Control" });
});
