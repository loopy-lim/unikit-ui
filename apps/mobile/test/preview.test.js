import { expect, test } from "bun:test";
import { readPreview } from "../lib/preview";

function source(text, chunkSize) {
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return {
    read: 0,
    closed: 0,
    async readBytes(length) {
      this.read++;
      const part = bytes.subarray(offset, offset + Math.min(length, chunkSize));
      offset += part.length;
      return part;
    },
    close() { this.closed++; },
  };
}

test("matches the first trimmed, de-headed line across UTF-8 boundaries", async () => {
  for (const text of [
    "", "\ufeff \r\n  ##\t\n　### 제목 🧑🏽‍🚀  \r\nbody",
    "# # keep this #\nsecond", "#".repeat(4097) + "\nend",
    "x" + " ".repeat(5000), "x" + " ".repeat(5000) + "y",
    "한".repeat(79) + "😀", "#\u2028foo\u00a0bar\n",
  ]) {
    const expected = text.split("\n").map((line) => line.trim().replace(/^#+\s*/, ""))
      .find(Boolean)?.slice(0, 80) ?? "";
    for (const size of [1, 7, 4096]) {
      const handle = source(text, size);
      expect(await readPreview(handle, () => false)).toBe(expected);
      expect(handle.closed).toBe(1);
    }
  }
});

test("does not read the rest of a document once a preview is known", async () => {
  for (const first of ["Title\n", "a".repeat(80)]) {
    const handle = source(first + "z".repeat(100000), Infinity);
    await readPreview(handle, () => false);
    expect(handle.read).toBe(1);
    expect(handle.closed).toBe(1);
  }
});

test("closes on cancellation and read failure", async () => {
  const handle = source("\n".repeat(9000), 4096);
  await readPreview(handle, () => handle.read > 0);
  expect(handle.read).toBe(1);
  expect(handle.closed).toBe(1);
  const broken = source("", 1);
  broken.readBytes = async () => { throw Error("read failed"); };
  await expect(readPreview(broken, () => false)).rejects.toThrow("read failed");
  expect(broken.closed).toBe(1);
});
