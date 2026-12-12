import { expect, test } from "bun:test";
import { keep, unwatched } from "@ui-sdk/core/renderer";
import {
  triggerMenu,
  type EditorChange,
  type TextRange,
} from "@ui-sdk/core/trigger-menu";
import { installSdkEventGlobals } from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import {
  createImeTextEditor,
  textDiff,
} from "../../apps/expo/parts/uisdk-trigger-ime";
import type { ImeCompositionState } from "../../apps/expo/parts/uisdk-ime";

type Instance = ReturnType<typeof triggerMenu>;

const items = [
  { value: "heading", label: "Heading" },
  { value: "note", label: "Note" },
  { value: "하나", label: "하나" },
];

const committed = (text: string): ImeCompositionState => ({
  composing: false,
  start: -1,
  end: -1,
  text,
});

const marked = (text: string, start: number, end: number): ImeCompositionState => ({
  composing: true,
  start,
  end,
  text,
});

async function settle() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function harness(probe?: () => ImeCompositionState | null) {
  let native: ImeCompositionState | null = committed("");
  const read = probe ?? (() => native);
  let instance: Instance | undefined;
  const changes: EditorChange[] = [];
  const queries: string[] = [];
  const editor = createImeTextEditor({
    composition: async () => read(),
    render: () => {},
    setSelection: () => {},
  });
  instance = unwatched(() =>
    triggerMenu({
      id: "ime-adapter",
      onQueryChange: (query) => queries.push(query),
      editor: editor.editor,
      triggers: [{ char: "/", items }],
    }),
  );
  keep(instance);
  editor.editor.subscribe((change) => {
    if (change.type === "compositionstart") instance?.api.close();
  });
  editor.focus();
  const type = async (next: string, caret = next.length) => {
    native = native?.composing ? { ...native, text: next } : committed(next);
    editor.change(next);
    editor.selection({ start: caret, end: caret });
    await settle();
  };
  return {
    editor,
    changes,
    queries,
    instance,
    type,
    set native(state: ImeCompositionState | null) {
      native = state;
    },
    get native() {
      return native;
    },
    inputs: () =>
      changes
        .filter((change) => change.type === "input")
        .map((change) =>
          change.type === "input"
            ? [change.inserted, change.range.start, change.range.end]
            : null,
        ),
    events: () => changes.map((change) => change.type),
  };
}

installSdkEventGlobals();

test("trigger menu closes on composition and reopens with the committed Korean text", async () => {
  const h = harness();
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    await h.type("/");
    expect(h.instance.get()).toMatchObject({ open: true, query: "" });

    h.native = marked("/ㅎ", 1, 2);
    await h.type("/ㅎ");
    expect(h.instance.get()).toMatchObject({ open: false, query: "" });
    expect(h.editor.editor.composing()).toBe(true);

    h.native = marked("/하", 1, 2);
    await h.type("/하");
    expect(h.instance.get()).toMatchObject({ open: false, query: "" });

    h.native = committed("/하 ");
    await h.type("/하 ");
    expect(h.editor.editor.composing()).toBe(false);

    h.native = committed("/하");
    await h.type("/하");
    expect(h.instance.get()).toMatchObject({ open: true, query: "하" });
    expect(h.inputs()).toEqual([["/", 0, 0], ["하 ", 1, 1], ["", 2, 3]]);
    expect(h.events()).toEqual([
      "input",
      "selection",
      "compositionstart",
      "selection",
      "compositionend",
      "input",
      "selection",
      "input",
      "selection",
    ]);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("cancelling a composition reports no input and keeps the menu closed", async () => {
  const h = harness();
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    await h.type("/");
    h.native = marked("/ㅎ", 1, 2);
    await h.type("/ㅎ");
    expect(h.instance.get()).toMatchObject({ open: false });

    h.native = committed("/");
    await h.type("/");
    expect(h.editor.editor.composing()).toBe(false);
    expect(h.instance.get()).toMatchObject({ open: false });
    expect(h.inputs()).toEqual([["/", 0, 0]]);

    await h.type("/n");
    expect(h.instance.get()).toMatchObject({ open: true, query: "n" });
    expect(h.inputs().at(-1)).toEqual(["n", 1, 1]);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("English typing without a composition reaches the menu unchanged", async () => {
  const h = harness();
  try {
    await h.type("hi /");
    expect(h.instance.get()).toMatchObject({ open: true, query: "" });
    await h.type("hi /n");
    expect(h.instance.get()).toMatchObject({ open: true, query: "n" });
    expect(h.editor.editor.composing()).toBe(false);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("a replacement at the middle of the text becomes the next diff base", async () => {
  const h = harness();
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    await h.type("ab cd");
    await h.type("ab /cd", 4);
    await h.type("ab /ncd", 5);
    expect(h.instance.get()).toMatchObject({ open: true, query: "n" });

    h.instance.api.close();
    h.editor.editor.replace({ start: 3, end: 5 }, "/Note");
    await h.type("ab /Note xcd", 10);
    expect(h.inputs().at(-1)).toEqual([" x", 8, 8]);
    expect(h.instance.get()).toMatchObject({ open: false, query: "", trigger: null });
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("a commit the input method does not report is found while composing", async () => {
  const h = harness();
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    await h.type("/");
    h.native = marked("/하", 1, 2);
    await h.type("/하");
    expect(h.instance.get()).toMatchObject({ open: false });

    h.native = committed("/하");
    await new Promise((resolve) => setTimeout(resolve, 130));
    expect(h.events().slice(-2)).toEqual(["compositionend", "input"]);
    expect(h.instance.get()).toMatchObject({ open: true, query: "하" });
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("changes that arrive together report the text before the composition first", async () => {
  const h = harness();
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    h.native = marked("/ㅎ", 1, 2);
    h.editor.change("/");
    h.editor.change("/ㅎ");
    await settle();
    expect(h.queries).not.toContain("ㅎ");
    expect(h.events()).toEqual(["input", "compositionstart", "selection"]);
    expect(h.inputs()).toEqual([["/", 0, 0]]);
    expect(h.editor.editor.composing()).toBe(true);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("cancelling batched composition in the middle preserves the suffix without reopening", async () => {
  const h = harness();
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    await h.type("ab cd", 3);
    h.native = marked("ab /ㅎcd", 4, 5);
    h.editor.change("ab /cd");
    await h.type("ab /ㅎcd", 5);
    expect(h.inputs().at(-1)).toEqual(["/", 3, 3]);
    h.native = committed("ab /cd");
    await h.type("ab /cd", 4);
    expect(h.inputs()).toHaveLength(2);
    expect(h.instance.get().open).toBe(false);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("Korean keys stay provisional until UIKit echoes the completed text without a change", async () => {
  const h = harness(() => null);
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    await h.type("/");
    for (const [key, value] of [["ㅎ", "/ㅎ"], ["ㅏ", "/하"], ["ㄴ", "/한"], ["ㅏ", "/하나"]] as const) {
      h.editor.keyPress(key);
      await h.type(value);
      expect(h.editor.editor.composing()).toBe(true);
      expect(h.instance.get().open).toBe(false);
    }
    h.editor.touchEnd();
    h.editor.keyPress("하나");
    expect(h.inputs()).toEqual([["/", 0, 0], ["하나", 1, 1]]);
    expect(h.instance.get()).toMatchObject({ open: true, query: "하나" });
    expect(h.events().filter((event) => event === "compositionend")).toHaveLength(1);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("Korean cancellation leaves the suffix intact and a paste is not a key sequence", async () => {
  const h = harness();
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    await h.type("ab /cd", 4);
    h.editor.keyPress("ㅎ");
    await h.type("ab /ㅎcd", 5);
    h.editor.keyPress("ㅏ");
    await h.type("ab /하cd", 5);
    h.editor.keyPress("Backspace");
    await h.type("ab /ㅎcd", 5);
    expect(h.editor.editor.composing()).toBe(true);
    h.editor.keyPress("Backspace");
    await h.type("ab /cd", 4);
    expect(h.editor.editor.composing()).toBe(false);
    expect(h.instance.get().open).toBe(false);
    expect(h.inputs()).toEqual([["ab /cd", 0, 0]]);
    await h.type("ab /하cd", 5);
    expect(h.instance.get()).toMatchObject({ open: true, query: "하" });
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("deleting a whole trailing jamo keeps earlier syllables provisional", async () => {
  const h = harness();
  try {
    await h.type("/");
    for (const [key, next] of [
      ["ㅎ", "/ㅎ"], ["ㅏ", "/하"], ["ㄴ", "/한"], ["ㄱ", "/한ㄱ"],
      ["Backspace", "/한"], ["Backspace", "/하"], ["Backspace", "/ㅎ"],
    ] as const) {
      h.editor.keyPress(key);
      await h.type(next);
      expect(h.editor.editor.composing()).toBe(true);
      expect(h.instance.get().open).toBe(false);
    }
    h.editor.keyPress("Backspace");
    await h.type("/");
    expect(h.editor.editor.composing()).toBe(false);
    expect(h.instance.get().open).toBe(false);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("the pre-edit selection distinguishes a matching suffix and a matching replacement", async () => {
  for (const suffix of ["ㅎ", ""]) {
    const h = harness();
    try {
      await h.type(suffix ? "/ㅎ" : "/하");
      h.editor.selection({ start: 1, end: suffix ? 1 : 2 });
      h.editor.keyPress("ㅎ");
      await h.type(`/ㅎ${suffix}`, 2);
      h.editor.keyPress("ㅏ");
      await h.type(`/하${suffix}`, 2);
      expect(h.editor.editor.composing()).toBe(true);
      expect(h.instance.get().open).toBe(false);
      h.editor.selection({ start: 0, end: 0 });
      expect(h.editor.editor.composing()).toBe(false);
      expect(h.instance.get().open).toBe(false);
    } finally {
      h.editor.destroy();
      h.instance.destroy();
    }
  }
});

test("a transient missing probe cannot commit a marked query", async () => {
  let state: ImeCompositionState | null = committed("/");
  const h = harness(() => state);
  try {
    await h.type("/");
    state = marked("/하", 1, 2);
    await h.type("/하");
    state = null;
    h.editor.selection({ start: 2, end: 2 });
    await settle();
    expect(h.editor.editor.composing()).toBe(true);
    expect(h.instance.get().open).toBe(false);
    state = committed("/하");
    await h.type("/하");
    expect(h.instance.get()).toMatchObject({ open: true, query: "하" });
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("empty marks are inactive and replacement ends an active mark", async () => {
  const h = harness();
  try {
    h.native = marked("/", 1, 1);
    await h.type("/");
    expect(h.editor.editor.composing()).toBe(false);
    h.native = marked("/ㅎ", 1, 2);
    await h.type("/ㅎ");
    expect(h.editor.editor.composing()).toBe(true);
    h.editor.editor.replace({ start: 0, end: 2 }, "Note");
    expect(h.editor.editor.composing()).toBe(false);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("a missing composition probe keeps plain input working", async () => {
  const h = harness(() => null);
  try {
    await h.type("/");
    await h.type("/n");
    expect(h.instance.get()).toMatchObject({ open: true, query: "n" });
    expect(h.editor.editor.composing()).toBe(false);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("blur ends the composition and reports the committed text", async () => {
  const h = harness();
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    await h.type("/");
    h.native = marked("/하", 1, 2);
    await h.type("/하");

    h.native = null;
    h.editor.blur();
    await settle();
    expect(h.events().slice(-3)).toEqual(["compositionend", "input", "selection"]);
    expect(h.inputs().at(-1)).toEqual(["하", 1, 1]);
    expect(h.editor.editor.selection()).toBeNull();
    expect(h.editor.editor.composing()).toBe(false);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("blur does not read composition from the newly focused field", async () => {
  let reads = 0;
  const h = harness(() => {
    reads++;
    return marked("/하", 1, 2);
  });
  try {
    await h.type("/하");
    expect(h.editor.editor.composing()).toBe(true);
    const beforeBlur = reads;
    h.editor.blur();
    h.editor.selection({ start: 2, end: 2 });
    await settle();
    expect(reads).toBe(beforeBlur);
    expect(h.editor.editor.composing()).toBe(false);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("destroy invalidates a pending composition probe", async () => {
  const h = harness(() => marked("/하", 1, 2));
  h.editor.change("/하");
  await Promise.resolve();
  h.editor.destroy();
  await settle();
  expect(h.editor.editor.composing()).toBe(false);
  h.instance.destroy();
});

test("a replacement discards decisions queued before it", async () => {
  const h = harness();
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    h.native = marked("/ㅎ", 1, 2);
    h.editor.change("/ㅎ");
    h.editor.editor.replace({ start: 0, end: 2 }, "Note");
    await settle();
    expect(h.inputs()).toEqual([]);
    expect(h.editor.editor.composing()).toBe(false);

    h.native = committed("Notex");
    await h.type("Notex");
    expect(h.inputs()).toEqual([["x", 4, 4]]);
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});

test("textDiff finds the changed middle", () => {
  expect(textDiff("ab cd", "ab /cd")).toEqual({
    range: { start: 3, end: 3 },
    inserted: "/",
  });
  expect(textDiff("ab /Note cd", "ab /No cd")).toEqual({
    range: { start: 6, end: 8 },
    inserted: "",
  });
});

test("the caret comes from the selection event", async () => {
  const h = harness();
  h.editor.editor.subscribe((change) => h.changes.push(change));
  try {
    await h.type("ab /cd");
    const middle: TextRange = { start: 4, end: 4 };
    h.editor.selection(middle);
    await settle();
    expect(h.editor.editor.selection()).toEqual(middle);
    expect(h.editor.editor.textBefore(3)).toEqual({ offset: 1, text: "b /" });
  } finally {
    h.editor.destroy();
    h.instance.destroy();
  }
});
