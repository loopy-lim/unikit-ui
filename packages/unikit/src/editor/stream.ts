import type { RnToWebViewMessage, WebViewToRnMessage } from "../components/editor-toolbar";

export type EditorStreamRequest = { type: "synchronize"; requestId: number };
export type EditorStreamAck = { type: "synchronized"; requestId: number; ok: boolean };
export type EditorStreamToWeb = RnToWebViewMessage | EditorStreamRequest;
export type EditorStreamFromWeb = WebViewToRnMessage | EditorStreamAck;

const SYNC_TIMEOUT_MS = 2_000;

export function createEditorStream(timeoutMs = SYNC_TIMEOUT_MS) {
  let nextRequestId = 0;
  let hadReadyPage = false;
  let pending: {
    pageKey: number;
    requestId: number;
    deadline: number;
    finish: (ok: boolean) => void;
    result: Promise<boolean>;
  } | undefined;

  return {
    pageReady() {
      hadReadyPage = true;
    },
    synchronize(pageKey: number | undefined, send: (request: EditorStreamRequest) => void): Promise<boolean> {
      if (pageKey === undefined) return Promise.resolve(!hadReadyPage);
      if (pending?.pageKey === pageKey) return pending.result;
      pending?.finish(false);
      const requestId = ++nextRequestId;
      let finish!: (ok: boolean) => void;
      const result = new Promise<boolean>((resolve) => {
        finish = (ok) => {
          clearTimeout(timer);
          if (pending?.requestId === requestId) pending = undefined;
          resolve(ok);
        };
        const timer = setTimeout(() => finish(false), timeoutMs);
      });
      pending = { pageKey, requestId, deadline: Date.now() + timeoutMs, finish, result };
      try {
        send({ type: "synchronize", requestId });
      } catch {
        finish(false);
      }
      return result;
    },
    acknowledge(pageKey: number, requestId: unknown, ok: unknown) {
      if (pending?.pageKey === pageKey && pending.requestId === requestId && typeof ok === "boolean") {
        pending.finish(ok && Date.now() < pending.deadline);
      }
    },
    cancel() {
      pending?.finish(false);
    },
  };
}
