import { expect, test, type Page } from "@playwright/test";
import editorHtml from "../../../packages/unikit/src/editor/editor-html";
import { editorNotebook } from "./fixtures/editor-notebook";

type ChangeMessage = { type: "change"; markdown: string; chars: number };

type EditorElement = HTMLElement & {
  editor: {
    getMarkdown(): string;
    state: { doc: { textContent: string } };
    commands: {
      setContent(content: { type: "doc"; content: Array<{ type: "paragraph" }> }): boolean;
    };
  };
};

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
  const editorHost = page.locator("#editor");
  await expect(editorHost).toHaveAttribute("inert", "");
  const markdown = Array.from({ length: 40 }, (_, i) =>
    i === emptyLineIndex ? "<p></p>" : `Paragraph ${i + 1} text`,
  ).join("\n\n");
  await page.evaluate((content) => {
    window.__mdReceive?.(JSON.stringify({ type: "init", dark: false, markdown: content }));
  }, markdown);
  await expect(editorHost).not.toHaveAttribute("inert");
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

const latestSnapshot = (page: Page) => page.evaluate(() => {
  const { editor } = document.querySelector(".tiptap") as EditorElement;
  const changes = window.editorMessages.filter((m): m is ChangeMessage => m.type === "change");
  return {
    count: changes.length,
    received: changes.at(-1),
    expected: { type: "change", markdown: editor.getMarkdown(), chars: editor.state.doc.textContent.length },
  };
});

const checkChange = async (page: Page, action: () => Promise<unknown>) => {
  const before = await changeCount(page);
  await action();
  const { count, received, expected } = await latestSnapshot(page);
  expect(count).toBe(before + 1);
  expect(received).toEqual(expected);
  return received!;
};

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
    await checkChange(page, () => page.keyboard.insertText("수정😀"));
    await checkChange(page, () => send(page, { type: "command", command: "undo" }));
    await checkChange(page, () => send(page, { type: "command", command: "redo" }));
  }
});

test("긴 작업 노트에서 입력마다 전체 스냅샷을 보내고 마지막 변경으로 다시 열 수 있다", async ({ page }) => {
  await openEditor(page);
  await page.setViewportSize({ width: 393, height: 560 });
  await send(page, { type: "set", markdown: editorNotebook(100) });
  expect(await changeCount(page)).toBe(0);
  await expect(page.locator(".tiptap h2")).toHaveCount(100);
  await expect(page.locator(".tiptap blockquote")).toHaveCount(100);
  await expect(page.locator(".tiptap pre")).toHaveCount(100);
  await expect(page.locator(".tiptap ul ul")).toHaveCount(100);
  await expect(page.locator(".tiptap ol[start='3']")).toHaveCount(100);

  const editAt = async (block: ReturnType<Page["locator"]>, text: string) => {
    await block.click({ position: { x: 10, y: 10 } });
    await page.keyboard.press("Home");
    for (const char of text) await checkChange(page, () => page.keyboard.insertText(char));
    await expect(block).toContainText(text);
  };
  await editAt(page.locator(".tiptap h2").nth(3), "draft 수정 🗒️ ");
  await editAt(page.locator(".tiptap blockquote p").nth(120), "review 실험 🌙 ");
  await editAt(page.locator(".tiptap pre code").last(), "// 확인 🧪 ");
  await checkChange(page, () => send(page, { type: "command", command: "undo" }));
  await checkChange(page, () => send(page, { type: "command", command: "redo" }));

  const nestedItem = page.locator(".tiptap ul ul li p").nth(80);
  await nestedItem.click({ position: { x: 10, y: 10 } });
  await page.keyboard.press("Home");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: "https://editor.test" });
  await page.evaluate(() => navigator.clipboard.writeText("붙여넣기 📝: "));
  await checkChange(page, () => page.keyboard.press("ControlOrMeta+v"));
  await expect(nestedItem).toContainText("붙여넣기 📝:");

  const lastHeading = page.locator(".tiptap h2").last();
  await lastHeading.click({ position: { x: 10, y: 10 } });
  await page.keyboard.press("Home");
  const ime = await page.context().newCDPSession(page);
  await ime.send("Input.imeSetComposition", { text: "ㅎ", selectionStart: 1, selectionEnd: 1 });
  await ime.send("Input.imeSetComposition", { text: "한", selectionStart: 1, selectionEnd: 1 });
  await ime.send("Input.insertText", { text: "한글 " });
  await expect(lastHeading).toHaveText("한글 현장 기록 100 · Release review 🗒️");
  const { received, expected } = await latestSnapshot(page);
  expect(received).toEqual(expected);
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.editorMessages.some(({ type }) => type === "ready"))).toBe(true);
  await send(page, { type: "init", dark: false, markdown: received!.markdown });
  await expect(lastHeading).toHaveText("한글 현장 기록 100 · Release review 🗒️");
  expect(await changeCount(page)).toBe(0);
});

test("긴 문서의 연속 빈 문단과 64개 블록 경계는 전체 직렬화 규칙을 유지한다", async ({ page }) => {
  await openEditor(page);
  const blanks = await checkChange(page, () => page.evaluate(() => {
    const { editor } = document.querySelector(".tiptap") as EditorElement;
    editor.commands.setContent({ type: "doc", content: Array.from({ length: 64 }, () => ({ type: "paragraph" })) });
  }));
  expect(blanks.markdown).toBe("");
  expect(blanks.chars).toBe(0);
  await page.locator(".tiptap p").nth(62).click({ position: { x: 5, y: 8 } });
  const marked = await checkChange(page, () => page.keyboard.insertText("경계😀"));
  expect(marked.markdown).toContain("&nbsp;\n\n경계😀\n\n");
  expect(marked.chars).toBe(4);
  await checkChange(page, () => page.keyboard.press("Enter"));
  await expect(page.locator(".tiptap p")).toHaveCount(65);
  await checkChange(page, () => page.keyboard.press("Backspace"));
  await expect(page.locator(".tiptap p")).toHaveCount(64);
  await page.keyboard.press("Home");
  await checkChange(page, () => page.keyboard.press("Backspace"));
  await expect(page.locator(".tiptap p")).toHaveCount(63);
});

test("synchronization drains a pending DOM edit before acknowledging the same stream", async ({ page }) => {
  await openEditor(page);
  const messages = await page.evaluate(() => {
    window.editorMessages.length = 0;
    const text = document.querySelector(".tiptap p")?.firstChild;
    if (!text) throw new Error("Editor paragraph not found");
    text.nodeValue += "z";
    window.__mdReceive?.(JSON.stringify({ type: "synchronize", requestId: 7 }));
    return window.editorMessages.filter(({ type }) => type === "change" || type === "synchronized");
  });
  expect(messages).toEqual([
    expect.objectContaining({ type: "change", markdown: expect.stringMatching(/^Paragraph 1 textz\n\n/) }),
    { type: "synchronized", requestId: 7, ok: true },
  ]);
  const before = await changeCount(page);
  await send(page, { type: "synchronize", requestId: 8 });
  expect(await changeCount(page)).toBe(before);
});

test("synchronization does not acknowledge an active IME composition as committed", async ({ page }) => {
  await openEditor(page);
  const paragraph = page.locator(".tiptap p").first();
  await paragraph.click();
  await page.keyboard.press("End");
  const ime = await page.context().newCDPSession(page);
  await ime.send("Input.imeSetComposition", { text: "ㅎ", selectionStart: 1, selectionEnd: 1 });
  await send(page, { type: "synchronize", requestId: 1 });
  expect(await page.evaluate(() => window.editorMessages.at(-1))).toEqual({
    type: "synchronized", requestId: 1, ok: false,
  });
  await ime.send("Input.insertText", { text: "한" });
  await send(page, { type: "synchronize", requestId: 2 });
  expect(await page.evaluate(() => window.editorMessages.at(-1))).toEqual({
    type: "synchronized", requestId: 2, ok: true,
  });
  expect((await latestSnapshot(page)).received?.markdown).toMatch(/^Paragraph 1 text한\n\n/);
});

test("full-height editor never reports content height", async ({ page }) => {
  await openEditor(page);
  await send(page, { type: "set", markdown: Array.from({ length: 80 }, (_, i) => `Row ${i + 1}`).join("\n\n") });
  await page.waitForTimeout(300);
  expect(await heightMessages(page)).toEqual([]);
});
