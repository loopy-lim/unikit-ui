import { expect, test } from "bun:test";
import { keep, unwatched } from "@ui-sdk/core/renderer";
import {
  triggerMenu,
  type EditorChange,
  type TextEditorAdapter,
} from "@ui-sdk/core/trigger-menu";
import { installSdkEventGlobals } from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

test("trigger menu waits for committed text rather than querying marked text", async () => {
  installSdkEventGlobals();
  const listeners = new Set<(change: EditorChange) => void>();
  let text = "";
  let composing = false;
  const editor: TextEditorAdapter = {
    element: undefined,
    selection: () => ({ start: text.length, end: text.length }),
    textBefore: (length) => {
      const offset = Math.max(0, text.length - length);
      return { offset, text: text.slice(offset) };
    },
    rectAt: () => null,
    replace: () => { throw new Error("The test does not select a suggestion"); },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    composing: () => composing,
  };
  const sdk = unwatched(() => triggerMenu({
    id: "ime-check",
    editor,
    triggers: [{ char: "/", items: [{ value: "하나", label: "하나" }] }],
  }));
  const emit = async (change: EditorChange) => {
    for (const listener of listeners) listener(change);
    await Promise.resolve();
  };
  keep(sdk);
  try {
    composing = true;
    await emit({ type: "compositionstart" });
    text = "/ㅎ";
    await emit({ type: "input", inserted: text, range: { start: 0, end: 0 }, user: true });
    expect(sdk.get()).toMatchObject({ open: false, query: "" });
    composing = false;
    await emit({ type: "compositionend" });
    expect(sdk.get()).toMatchObject({ open: false, query: "" });
    text = "/하";
    await emit({ type: "input", inserted: "하", range: { start: 1, end: 2 }, user: true });
    expect(sdk.get()).toMatchObject({ open: true, query: "하" });
  } finally {
    sdk.destroy();
  }
});
