import { expect, test, type Page } from "@playwright/test";
import editorHtml from "../../../packages/unikit/src/editor/editor-html";

declare global {
  interface Window {
    __mdReceive?: (raw: string) => void;
    ReactNativeWebView?: { postMessage: (data: string) => void };
    editorMessages: Array<{ type: string }>;
  }
}

const openEditor = async (page: Page, emptyLineIndex?: number) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.addInitScript(() => {
    window.editorMessages = [];
    window.ReactNativeWebView = { postMessage: (data) => window.editorMessages.push(JSON.parse(data)) };
  });
  await page.route("https://editor.test/", (route) =>
    route.fulfill({ contentType: "text/html", body: editorHtml }),
  );
  await page.goto("https://editor.test/");
  await expect.poll(() => page.evaluate(() => window.editorMessages.map((m) => m.type))).toContain("ready");
  const markdown = Array.from({ length: 40 }, (_, i) =>
    i === emptyLineIndex ? "<p></p>" : `Paragraph ${i + 1} text`,
  ).join("\n\n");
  await page.evaluate((content) => {
    window.__mdReceive?.(JSON.stringify({ type: "init", dark: false, markdown: content }));
  }, markdown);
};

test("WebView 테마 메시지는 문서를 다시 열지 않고 프리셋과 스킴을 바꾼다", async ({ page }) => {
  await openEditor(page);
  await page.evaluate(() => window.__mdReceive?.(JSON.stringify({ type: "theme", dark: true, preset: "blue" })));
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(2, 6, 23)");
  await expect(page.locator(".tiptap p").first()).toHaveText("Paragraph 1 text");
});

const gapBelowSelection = (page: Page) => page.evaluate(() => {
  const selection = window.getSelection();
  const viewport = document.querySelector("#editor")?.getBoundingClientRect();
  if (!selection?.rangeCount || !viewport) return null;
  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();
  const line = rect.height === 0 && range.startContainer instanceof Element
    ? range.startContainer.getBoundingClientRect()
    : rect;
  return viewport.bottom - line.bottom;
});

const changeCount = (page: Page) => page.evaluate(() =>
  window.editorMessages.filter(({ type }) => type === "change").length,
);

test("inline editor keeps an empty line visible after its viewport shrinks", async ({ page }) => {
  await openEditor(page, 18);
  const emptyParagraph = page.locator(".tiptap p").nth(18);
  await expect(emptyParagraph).toHaveText("");
  await emptyParagraph.click({ position: { x: 5, y: 12 } });
  await expect.poll(() => gapBelowSelection(page)).toBeGreaterThan(24);

  await page.setViewportSize({ width: 400, height: 300 });
  await expect.poll(async () => Math.round(await gapBelowSelection(page) ?? 0)).toBe(24);
  expect(await changeCount(page)).toBe(0);
});

test("inline editor leaves room below a short selection at the viewport edge", async ({ page }) => {
  await openEditor(page);
  await page.setViewportSize({ width: 400, height: 300 });
  const paragraph = page.locator(".tiptap p").nth(17);
  await paragraph.click({ position: { x: 40, y: 12 } });
  await paragraph.evaluate((p) => {
    const host = document.querySelector("#editor");
    const text = p.firstChild;
    if (!host || !text) throw new Error("Editor paragraph not found");
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 9);
    host.scrollTop += range.getBoundingClientRect().bottom - host.getBoundingClientRect().bottom + 6;
    window.getSelection()?.setBaseAndExtent(text, 0, text, 9);
  });
  await expect.poll(async () => Math.round(await gapBelowSelection(page) ?? 0)).toBe(36);
  expect(await changeCount(page)).toBe(0);
});

const heightMessages = (page: Page) => page.evaluate(() =>
  window.editorMessages
    .filter(({ type }) => type === "height")
    .map((message) => (message as { height?: number }).height ?? 0),
);

const send = (page: Page, message: Record<string, unknown>) => page.evaluate((payload) => {
  window.__mdReceive?.(JSON.stringify(payload));
}, message);

test("auto-height editor reports its content height, grows with the document and stops when switched off", async ({ page }) => {
  await openEditor(page);
  expect(await heightMessages(page)).toEqual([]);

  await send(page, { type: "autoHeight", autoHeight: true });
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("unikit-auto-height"))).toBe(true);
  await expect.poll(async () => (await heightMessages(page)).length).toBeGreaterThan(0);
  const reported = (await heightMessages(page)).at(-1) ?? 0;
  const hostHeight = await page.evaluate(() => document.querySelector("#editor")?.getBoundingClientRect().height ?? 0);
  expect(Math.abs(reported - hostHeight)).toBeLessThanOrEqual(1);
  const hostOverflow = await page.evaluate(() => getComputedStyle(document.querySelector("#editor")!).overflowY);
  expect(hostOverflow).toBe("visible");

  const longDocument = Array.from({ length: 80 }, (_, i) => `Row ${i + 1}`).join("\n\n");
  await send(page, { type: "set", markdown: longDocument });
  await expect.poll(async () => ((await heightMessages(page)).at(-1) ?? 0)).toBeGreaterThan(reported + 400);

  const before = (await heightMessages(page)).length;
  await send(page, { type: "autoHeight", autoHeight: false });
  await send(page, { type: "set", markdown: "Short" });
  await page.waitForTimeout(300);
  expect(await heightMessages(page)).toHaveLength(before);
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("unikit-auto-height"))).toBe(false);
});

test("긴 문서의 각 변경 메시지는 즉시 전체 Markdown 및 글자 수와 일치한다", async ({ page }) => {
  await openEditor(page);
  const paragraphs = Array.from({ length: 70 }, (_, i) => `문단 ${i} · **강조**와 [링크](https://example.org/)`);
  for (const tail of ["## 끝 😀", "- 하나\n- 둘", "```js\nconst x = 1\n```", "<p></p>\n\n<p></p>"]) {
    await send(page, { type: "set", markdown: [...paragraphs, tail].join("\n\n") });
    await page.locator(".tiptap p").first().click();
    const check = async (action: () => Promise<unknown>) => {
      const before = await changeCount(page);
      await action();
      expect(await changeCount(page)).toBe(before + 1);
      const { received, expected } = await page.evaluate(() => {
        const { editor } = document.querySelector(".tiptap") as HTMLElement & { editor: { getMarkdown(): string; state: { doc: { textContent: string } } } };
        return { received: window.editorMessages.filter(m => m.type === "change").at(-1), expected: { type: "change", markdown: editor.getMarkdown(), chars: editor.state.doc.textContent.length } };
      });
      expect(received).toEqual(expected);
    };
    await check(() => page.keyboard.insertText("수정😀"));
    await check(() => send(page, { type: "command", command: "undo" }));
    await check(() => send(page, { type: "command", command: "redo" }));
  }
});

test("full-height editor never reports content height", async ({ page }) => {
  await openEditor(page);
  await send(page, { type: "set", markdown: Array.from({ length: 80 }, (_, i) => `Row ${i + 1}`).join("\n\n") });
  await page.waitForTimeout(300);
  expect(await heightMessages(page)).toEqual([]);
});
