import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test";
import {
  MAX_UNREADY_REPLACEMENTS,
  READY_TIMEOUT_MS,
  createEditorRecovery,
  replacementDelayMs,
} from "../src/editor/recovery";

describe("editor recovery backoff", () => {
  test("replacement delay doubles from 1s and caps at 8s, first replacement is immediate", () => {
    expect(replacementDelayMs(0)).toBe(0);
    expect(replacementDelayMs(-1)).toBe(0);
    expect(replacementDelayMs(1)).toBe(1000);
    expect(replacementDelayMs(2)).toBe(2000);
    expect(replacementDelayMs(3)).toBe(4000);
    expect(replacementDelayMs(4)).toBe(8000);
    expect(replacementDelayMs(5)).toBe(8000);
    expect(replacementDelayMs(40)).toBe(8000);
  });
});

describe("editor recovery", () => {
  let replaced: number[];
  let recovery: ReturnType<typeof createEditorRecovery>;

  beforeEach(() => {
    jest.useFakeTimers();
    replaced = [];
    recovery = createEditorRecovery((key) => replaced.push(key));
  });

  afterEach(() => {
    recovery.dispose();
    jest.useRealTimers();
  });

  test("a ready page is never replaced and accepts ready only once", () => {
    jest.advanceTimersByTime(READY_TIMEOUT_MS - 1);
    expect(recovery.onPageReady(0)).toBe(true);
    expect(recovery.onPageReady(0)).toBe(false);
    jest.advanceTimersByTime(READY_TIMEOUT_MS * 20);

    expect(replaced).toHaveLength(0);
  });

  test("the ready deadline starts without waiting for a load event", () => {
    jest.advanceTimersByTime(READY_TIMEOUT_MS - 1);
    expect(replaced).toHaveLength(0);
    jest.advanceTimersByTime(1);

    expect(replaced).toHaveLength(1);
  });

  test("first loss is replaced at once and a ready replacement clears the backoff", () => {
    recovery.onPageReady(0);
    recovery.onPageLost(0);
    expect(replaced).toEqual([1]);

    recovery.onPageReady(1);
    recovery.onPageLost(1);
    expect(replaced).toEqual([1, 2]);
  });

  test("a retired page cannot acknowledge readiness, send edits, or trigger another loss", () => {
    jest.advanceTimersByTime(READY_TIMEOUT_MS);
    expect(replaced).toEqual([1]);
    expect(recovery.onPageReady(0)).toBe(false);
    expect(recovery.onPageLost(0)).toBe(false);
    expect(recovery.onPageReady(1)).toBe(true);
    expect(recovery.isPageReady(0)).toBe(false);
    expect(recovery.isPageReady(1)).toBe(true);
    jest.advanceTimersByTime(READY_TIMEOUT_MS * 2);
    expect(replaced).toEqual([1]);
  });

  test("unready replacements wait 1s, 2s, 4s, 8s, then give up until the app is active again", () => {
    let nowMs = 0;
    const advanceTo = (targetMs: number) => {
      jest.advanceTimersByTime(targetMs - nowMs);
      nowMs = targetMs;
    };

    advanceTo(READY_TIMEOUT_MS);
    expect(replaced).toHaveLength(1);

    advanceTo(READY_TIMEOUT_MS * 2);
    advanceTo(READY_TIMEOUT_MS * 2 + 999);
    expect(replaced).toHaveLength(1);
    advanceTo(READY_TIMEOUT_MS * 2 + 1000);
    expect(replaced).toHaveLength(2);

    advanceTo(READY_TIMEOUT_MS * 3 + 1000);
    advanceTo(READY_TIMEOUT_MS * 3 + 2999);
    expect(replaced).toHaveLength(2);
    advanceTo(READY_TIMEOUT_MS * 3 + 3000);
    expect(replaced).toHaveLength(3);

    advanceTo(READY_TIMEOUT_MS * 4 + 3000);
    advanceTo(READY_TIMEOUT_MS * 4 + 6999);
    expect(replaced).toHaveLength(3);
    advanceTo(READY_TIMEOUT_MS * 4 + 7000);
    expect(replaced).toHaveLength(4);

    advanceTo(READY_TIMEOUT_MS * 5 + 7000);
    advanceTo(READY_TIMEOUT_MS * 5 + 14999);
    expect(replaced).toHaveLength(4);
    advanceTo(READY_TIMEOUT_MS * 5 + 15000);
    expect(replaced).toHaveLength(5);

    advanceTo(READY_TIMEOUT_MS * 30);
    recovery.onPageLost(5);
    jest.advanceTimersByTime(60_000);
    expect(replaced).toHaveLength(MAX_UNREADY_REPLACEMENTS);

    recovery.onAppActive();
    expect(replaced).toHaveLength(MAX_UNREADY_REPLACEMENTS);
    recovery.onAppInactive();
    recovery.onAppActive();
    expect(replaced).toHaveLength(MAX_UNREADY_REPLACEMENTS + 1);

    recovery.onPageReady(6);
    jest.advanceTimersByTime(60_000);
    expect(replaced).toHaveLength(MAX_UNREADY_REPLACEMENTS + 1);
  });

  test("loss events arriving together for one incident replace the page once", () => {
    recovery.onPageReady(0);
    expect(recovery.onPageLost(0)).toBe(true);
    expect(recovery.onPageLost(0)).toBe(false);
    expect(recovery.onPageLost(0)).toBe(false);
    jest.advanceTimersByTime(READY_TIMEOUT_MS - 1);

    expect(replaced).toHaveLength(1);
  });

  test("a timed-out current page can still become ready before replacement", () => {
    recovery.onPageLost(0);
    jest.advanceTimersByTime(READY_TIMEOUT_MS + 500);
    expect(replaced).toEqual([1]);
    expect(recovery.onPageReady(1)).toBe(true);
    jest.advanceTimersByTime(30_000);
    expect(replaced).toEqual([1]);
  });

  test("a replacement can report loss before ready and retries once at its backoff deadline", () => {
    recovery.onPageReady(0);
    recovery.onPageLost(0);
    expect(recovery.onPageLost(1)).toBe(true);
    expect(recovery.onPageLost(1)).toBe(false);
    expect(recovery.onPageReady(1)).toBe(false);

    expect(replaced).toHaveLength(1);

    jest.advanceTimersByTime(999);
    expect(replaced).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(replaced).toHaveLength(2);
  });

  test("the ready timeout is suspended while the app is inactive and re-armed on return", () => {
    recovery.onAppInactive();
    jest.advanceTimersByTime(READY_TIMEOUT_MS * 3);

    expect(replaced).toHaveLength(0);

    recovery.onAppActive();
    jest.advanceTimersByTime(READY_TIMEOUT_MS - 1);
    expect(replaced).toHaveLength(0);
    jest.advanceTimersByTime(1);
    expect(replaced).toHaveLength(1);
  });

  test("a pending replacement restarts its backoff after the app returns", () => {
    recovery.onPageLost(0);
    recovery.onPageLost(1);
    jest.advanceTimersByTime(500);
    recovery.onAppInactive();
    jest.advanceTimersByTime(READY_TIMEOUT_MS * 3);
    expect(replaced).toHaveLength(1);

    recovery.onAppActive();
    jest.advanceTimersByTime(999);
    expect(replaced).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(replaced).toHaveLength(2);
  });

  test("a renderer lost in the background is replaced only on return", () => {
    recovery.onPageReady(0);
    recovery.onAppInactive();
    recovery.onPageLost(0);
    recovery.onPageLost(0);
    jest.advanceTimersByTime(READY_TIMEOUT_MS * 3);
    expect(replaced).toHaveLength(0);

    recovery.onAppActive();
    expect(replaced).toHaveLength(1);
  });

  test("a timed-out page can become ready during an inactive app's pending backoff", () => {
    recovery.onPageLost(0);
    jest.advanceTimersByTime(READY_TIMEOUT_MS + 500);
    recovery.onAppInactive();
    expect(recovery.onPageReady(1)).toBe(true);
    recovery.onAppActive();
    jest.advanceTimersByTime(READY_TIMEOUT_MS * 3);
    expect(replaced).toEqual([1]);
  });

  test("an initially inactive editor waits for the app to become active", () => {
    recovery.dispose();
    recovery = createEditorRecovery((key) => replaced.push(key), { initiallyActive: false });
    jest.advanceTimersByTime(READY_TIMEOUT_MS * 3);
    expect(replaced).toEqual([]);
    recovery.onAppActive();
    jest.advanceTimersByTime(READY_TIMEOUT_MS);
    expect(replaced).toEqual([1]);
  });

  test("dispose cancels every pending timer and ignores later events", () => {
    recovery.dispose();
    recovery.onPageLost(0);
    recovery.onAppActive();
    jest.advanceTimersByTime(120_000);

    expect(replaced).toHaveLength(0);
  });
});
