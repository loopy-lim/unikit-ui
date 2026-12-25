import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { createEditorStream, type EditorStreamRequest } from "../src/editor/stream";

const timeoutMs = 50;
let stream: ReturnType<typeof createEditorStream>;
let requests: EditorStreamRequest[];
const send = (request: EditorStreamRequest) => requests.push(request);

beforeEach(() => {
  jest.useFakeTimers();
  stream = createEditorStream(timeoutMs);
  requests = [];
});

afterEach(() => {
  stream.cancel();
  jest.useRealTimers();
});

test("an unavailable page is safe to leave only before any page accepted edits", async () => {
  expect(await stream.synchronize(undefined, send)).toBe(true);
  stream.pageReady();
  expect(await stream.synchronize(undefined, send)).toBe(false);
  expect(requests).toEqual([]);
});

test("only a matching acknowledgment settles a pending page synchronization", async () => {
  const result = stream.synchronize(4, send);
  expect(stream.synchronize(4, send)).toBe(result);
  expect(requests).toHaveLength(1);
  const { requestId } = requests[0]!;
  stream.acknowledge(5, requestId, false);
  stream.acknowledge(4, requestId - 1, false);
  stream.acknowledge(4, requestId, "false");
  stream.acknowledge(4, requestId, true);
  expect(await result).toBe(true);
});

test("timeout rejects the old request without letting a late acknowledgment approve a retry", async () => {
  const result = stream.synchronize(4, send);
  jest.advanceTimersByTime(timeoutMs);
  expect(await result).toBe(false);

  const retry = stream.synchronize(4, send);
  stream.acknowledge(4, requests[0]!.requestId, true);
  stream.acknowledge(4, requests[1]!.requestId, false);
  expect(await retry).toBe(false);
});

test("a page replacement or lifetime cancellation invalidates an outstanding request", async () => {
  const retiring = stream.synchronize(2, send);
  const replacement = stream.synchronize(3, send);
  expect(await retiring).toBe(false);
  stream.acknowledge(2, requests[0]!.requestId, true);
  stream.cancel();
  stream.acknowledge(3, requests[1]!.requestId, true);
  expect(await replacement).toBe(false);

  const resumed = stream.synchronize(3, send);
  stream.acknowledge(3, requests[2]!.requestId, true);
  expect(await resumed).toBe(true);
});

test("an injection failure reports unsuccessful synchronization immediately", async () => {
  expect(await stream.synchronize(4, () => { throw new Error("renderer disconnected"); })).toBe(false);
});
