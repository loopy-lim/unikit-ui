export const READY_TIMEOUT_MS = 10_000;
export const MAX_UNREADY_REPLACEMENTS = 5;
const REPLACEMENT_BACKOFF_MS = 1_000;
const MAX_REPLACEMENT_BACKOFF_MS = 8_000;

export type EditorRecovery = {
  onPageReady: (pageKey: number) => boolean;
  onPageLost: (pageKey: number) => boolean;
  isPageReady: (pageKey: number) => boolean;
  onAppActive: () => void;
  onAppInactive: () => void;
  dispose: () => void;
};

export const replacementDelayMs = (unreadyReplacements: number): number =>
  unreadyReplacements <= 0
    ? 0
    : Math.min(
        REPLACEMENT_BACKOFF_MS * 2 ** (unreadyReplacements - 1),
        MAX_REPLACEMENT_BACKOFF_MS,
      );

export const createEditorRecovery = (
  replacePage: (pageKey: number) => void,
  { initialPageKey = 0, initiallyActive = true } = {},
): EditorRecovery => {
  let disposed = false;
  let pageKey = initialPageKey;
  let status: "waiting" | "ready" | "timed-out" | "lost" = "waiting";
  let appActive = initiallyActive;
  let gaveUp = false;
  let unreadyReplacements = 0;
  let readyTimer: ReturnType<typeof setTimeout> | undefined;
  let replaceTimer: ReturnType<typeof setTimeout> | undefined;

  const clearReadyTimer = () => {
    clearTimeout(readyTimer);
    readyTimer = undefined;
  };

  const armReadyTimeout = () => {
    clearReadyTimer();
    if (!appActive) return;
    readyTimer = setTimeout(() => {
      readyTimer = undefined;
      status = "timed-out";
      scheduleReplacement();
    }, READY_TIMEOUT_MS);
  };

  const clearReplaceTimer = () => {
    clearTimeout(replaceTimer);
    replaceTimer = undefined;
  };

  const replaceNow = () => {
    replaceTimer = undefined;
    unreadyReplacements += 1;
    pageKey += 1;
    status = "waiting";
    armReadyTimeout();
    replacePage(pageKey);
  };

  const scheduleReplacement = () => {
    if (!appActive || replaceTimer !== undefined) return;
    if (unreadyReplacements >= MAX_UNREADY_REPLACEMENTS) {
      gaveUp = true;
      return;
    }
    const delayMs = replacementDelayMs(unreadyReplacements);
    if (delayMs === 0) replaceNow();
    else replaceTimer = setTimeout(replaceNow, delayMs);
  };

  armReadyTimeout();

  return {
    onPageReady(key) {
      if (disposed || key !== pageKey || (status !== "waiting" && status !== "timed-out")) {
        return false;
      }
      clearReadyTimer();
      clearReplaceTimer();
      unreadyReplacements = 0;
      gaveUp = false;
      status = "ready";
      return true;
    },
    onPageLost(key) {
      if (disposed || key !== pageKey || status === "lost") return false;
      status = "lost";
      clearReadyTimer();
      if (!gaveUp) scheduleReplacement();
      return true;
    },
    isPageReady: (key) => !disposed && key === pageKey && status === "ready",
    onAppActive() {
      if (disposed || appActive) return;
      appActive = true;
      if (gaveUp) {
        gaveUp = false;
        unreadyReplacements = 0;
      }
      if (status === "waiting") armReadyTimeout();
      else if (status !== "ready") scheduleReplacement();
    },
    onAppInactive() {
      if (disposed) return;
      appActive = false;
      clearReadyTimer();
      clearReplaceTimer();
    },
    dispose() {
      disposed = true;
      clearReadyTimer();
      clearReplaceTimer();
    },
  };
};
