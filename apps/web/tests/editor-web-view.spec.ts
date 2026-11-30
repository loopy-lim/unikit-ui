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
