import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const module = read("apps/expo/modules/unikit-hwkeys/ios/UnikitHardwareKeysModule.swift");
const consumers = ["apps/expo/parts/uisdk-hwkeys-tabs.tsx", "apps/expo/parts/uisdk-hwkeys-dialog.tsx", "apps/expo/parts/uisdk-hwkeys-radio.ts"];

const mapping = [...module.matchAll(/case\s+((?:\.\w+,?\s*)+):\s+"([^"]*)"/g)].flatMap(([, usages, key]) =>
  usages.split(",").map((usage) => usage.trim()).map((usage) => [usage, key] as const),
);

const expected: Record<string, string> = {
  ".keyboardLeftArrow": "ArrowLeft",
  ".keyboardRightArrow": "ArrowRight",
  ".keyboardUpArrow": "ArrowUp",
  ".keyboardDownArrow": "ArrowDown",
  ".keyboardReturnOrEnter": "Enter",
  ".keypadEnter": "Enter",
  ".keyboardSpacebar": " ",
  ".keyboardTab": "Tab",
  ".keyboardEscape": "Escape",
  ".keyboardHome": "Home",
  ".keyboardEnd": "End",
};

test("iOS 하드웨어 키 호스트가 UIKeyboardHIDUsage를 W3C key 이름으로 바꿔요", () => {
  assert.deepEqual(Object.fromEntries(mapping), expected);
  assert.equal(new Set(mapping.map(([usage]) => usage)).size, mapping.length);
  for (const [flag, field] of [["control", "ctrlKey"], ["alternate", "altKey"], ["command", "metaKey"], ["shift", "shiftKey"]] as const) {
    assert.ok(module.includes(`"${field}": flags.contains(.${flag})`), `${field} ← .${flag}`);
  }
});

test("데모가 받는 키 목록은 iOS 호스트가 이름을 바꿀 수 있는 키만 담아요", () => {
  const names = new Set(mapping.map(([, key]) => key));
  for (const file of consumers) {
    const lists = [...read(file).matchAll(/Keys\s*=\s*\[([^\]]*)\]/g)];
    assert.ok(lists.length > 0, `${file} has no key list`);
    for (const [, list] of lists) {
      for (const [, key] of list.matchAll(/"([^"]*)"/g)) {
        assert.ok(names.has(key), `${file}: "${key}" has no HID usage mapping`);
      }
    }
  }
});
