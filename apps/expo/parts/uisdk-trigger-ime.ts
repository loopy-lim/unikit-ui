import type {
  EditorChange,
  TextEditorAdapter,
  TextRange,
} from "@ui-sdk/core/trigger-menu";
import type { ImeCompositionState } from "./uisdk-ime";

const WATCH_INTERVAL_MS = 100;

type ImeEvent =
  | { type: "change" }
  | { type: "selection" }
  | { type: "refresh" };

export function textDiff(before: string, after: string) {
  let start = 0;
  const shortest = Math.min(before.length, after.length);
  while (start < shortest && before[start] === after[start]) {
    start++;
  }
  let tail = 0;
  while (
    tail < shortest - start &&
    before[before.length - 1 - tail] === after[after.length - 1 - tail]
  ) {
    tail++;
  }
  return {
    range: { start, end: before.length - tail },
    inserted: after.slice(start, after.length - tail),
  };
}

function hangulRange(
  before: string,
  after: string,
  selection: TextRange,
  active: TextRange | null,
  key: string,
): TextRange | null {
  if (!/^[ㄱ-ㅣ]$/.test(key) && !(active && key === "Backspace")) return null;
  const range = active ?? selection;
  const suffix = before.slice(range.end);
  const end = after.length - suffix.length;
  if (
    end <= range.start ||
    !after.startsWith(before.slice(0, range.start)) ||
    !after.endsWith(suffix) ||
    !/^[ㄱ-ㅣ가-힣]+$/.test(after.slice(range.start, end))
  ) return null;
  return { start: range.start, end };
}

export function createImeTextEditor({
  composition,
  render,
  setSelection,
}: {
  composition: () => Promise<ImeCompositionState | null>;
  render: (text: string) => void;
  setSelection: (start: number, end: number) => void;
}) {
  const listeners = new Set<(change: EditorChange) => void>();
  let text = "";
  let caret: TextRange = { start: 0, end: 0 };
  let focused = false;
  let composing = false;
  let reported = "";
  let lastSelection = "";
  let revision = 0;
  let pendingKey = "";
  let hangul: TextRange | null = null;
  let touched = false;
  let watchTimer: ReturnType<typeof setInterval> | undefined;
  let pending: Promise<void> = Promise.resolve();

  const emit = (change: EditorChange) => {
    listeners.forEach((listener) => listener(change));
  };
  const report = (value: string) => {
    const { range, inserted } = textDiff(reported, value);
    reported = value;
    if (range.start !== range.end || inserted) {
      emit({ type: "input", inserted, range, user: true });
    }
  };
  const stopWatching = () => {
    clearInterval(watchTimer);
    watchTimer = undefined;
  };
  const noteSelection = () => {
    const key = `${caret.start}:${caret.end}`;
    if (focused && key === lastSelection) return;
    lastSelection = focused ? key : "";
    emit({ type: "selection" });
  };
  const settleComposition = (state: ImeCompositionState | null) => {
    if (
      state?.composing &&
      state.start >= 0 &&
      state.end > state.start &&
      state.end <= text.length
    ) {
      if (composing) return;
      composing = true;
      const suffix = text.slice(state.end);
      const prefixLength = reported.length - suffix.length;
      if (
        hangul ||
        (prefixLength >= 0 &&
          prefixLength <= state.start &&
          reported.endsWith(suffix) &&
          text.startsWith(reported.slice(0, prefixLength)))
      ) {
        report(text.slice(0, state.start) + suffix);
      }
      if (!hangul) {
        watchTimer ??= setInterval(() => enqueue({ type: "refresh" }), WATCH_INTERVAL_MS);
      }
      emit({ type: "compositionstart" });
      return;
    }
    stopWatching();
    if (composing) {
      composing = false;
      emit({ type: "compositionend" });
    }
    report(text);
  };
  async function decide(event: ImeEvent, revisionAt: number) {
    if (revisionAt !== revision || !focused || hangul) return;
    const state = await composition();
    if (revisionAt !== revision) return;
    if (state ? state.text !== text : composing) return;
    settleComposition(state);
    if (event.type !== "refresh") noteSelection();
  }
  function enqueue(event: ImeEvent) {
    const revisionAt = revision;
    const run = () => decide(event, revisionAt);
    pending = pending.then(run, run);
  }

  function finishInput() {
    revision += 1;
    hangul = null;
    pendingKey = "";
    touched = false;
    settleComposition(null);
  }

  return {
    editor: {
      element: undefined,
      selection: () => (focused ? caret : null),
      textBefore: (length) => {
        const end = caret.start;
        const offset = Math.max(0, end - length);
        return { offset, text: text.slice(offset, end) };
      },
      replace: (range, content) => {
        const replacement = typeof content === "string" ? content : content.label;
        text = text.slice(0, range.start) + replacement + text.slice(range.end);
        const end = range.start + replacement.length;
        caret = { start: end, end };
        reported = text;
        finishInput();
        render(text);
        setSelection(end, end);
      },
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      rectAt: () => null,
      composing: () => composing,
    } satisfies TextEditorAdapter,
    touchEnd() {
      touched = hangul !== null;
    },
    keyPress(key: string) {
      if (
        hangul &&
        (touched || /[가-힣]/.test(key)) &&
        key.length > 0 &&
        text.slice(hangul.start, hangul.end).endsWith(key)
      ) {
        finishInput();
        return;
      }
      touched = false;
      pendingKey = key;
    },
    change(next: string) {
      const mark = hangulRange(text, next, caret, hangul, pendingKey);
      pendingKey = "";
      const { inserted, range } = textDiff(text, next);
      const end = mark?.end ?? range.start + inserted.length;
      text = next;
      caret = { start: end, end };
      render(next);
      if (mark) {
        revision += 1;
        hangul = mark;
        settleComposition({ composing: true, text, ...hangul });
        noteSelection();
        return;
      }
      if (hangul) finishInput();
      enqueue({ type: "change" });
    },
    selection(selection: TextRange) {
      caret = selection;
      if (hangul && (caret.start !== hangul.end || caret.end !== hangul.end)) {
        finishInput();
      }
      enqueue({ type: "selection" });
    },
    focus() {
      focused = true;
      enqueue({ type: "refresh" });
    },
    blur() {
      focused = false;
      finishInput();
      noteSelection();
    },
    destroy() {
      revision += 1;
      focused = false;
      stopWatching();
      listeners.clear();
    },
  };
}
