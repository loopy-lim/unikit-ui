import "@unikit-bridge/ui/editor-prose.css";
import { Editor } from "@tiptap/core";
import { EditorState } from "@tiptap/pm/state";
import { Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { createMarkdownSnapshot } from "./markdown";

type RnToWebViewMessage =
  | { type: "init"; markdown: string; dark: boolean; preset?: string; placeholder?: string; autoHeight?: boolean }
  | { type: "set"; markdown: string }
  | { type: "theme"; dark: boolean; preset?: string }
  | { type: "placeholder"; placeholder: string }
  | { type: "autoHeight"; autoHeight: boolean }
  | { type: "format"; format: string }
  | { type: "command"; command: "undo" | "redo" };

type WebViewToRnMessage =
  | { type: "ready" }
  | { type: "change"; markdown: string; chars: number }
  | { type: "state"; formats: string[]; canUndo: boolean; canRedo: boolean; chars: number }
  | { type: "height"; height: number };

const AUTO_HEIGHT_CLASS = "unikit-auto-height";

type ScrollInsets = Record<"top" | "right" | "bottom" | "left", number>;

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage(data: string): void };
    __mdReceive?: (raw: string) => void;
  }
}

const DEFAULT_PLACEHOLDER = "여기에 마크다운으로 적어 봐";
const PROSEMIRROR_DEFAULT_SCROLL_MARGIN_PX = 5;
const CARET_BOTTOM_GAP_PX = 24;
const SELECTION_BOTTOM_GAP_PX = 36;
const caretScrollThreshold: ScrollInsets = {
  top: 0,
  right: 0,
  bottom: CARET_BOTTOM_GAP_PX,
  left: 0,
};
const caretScrollMargin: ScrollInsets = {
  top: PROSEMIRROR_DEFAULT_SCROLL_MARGIN_PX,
  right: PROSEMIRROR_DEFAULT_SCROLL_MARGIN_PX,
  bottom: CARET_BOTTOM_GAP_PX,
  left: PROSEMIRROR_DEFAULT_SCROLL_MARGIN_PX,
};

const post = (msg: WebViewToRnMessage) => {
  window.ReactNativeWebView?.postMessage(JSON.stringify(msg));
};

let placeholderText = DEFAULT_PLACEHOLDER;
const setPlaceholder = (text: string): boolean => {
  if (!text || text === placeholderText) return false;
  placeholderText = text;
  return true;
};

const editorHost = document.getElementById("editor")!;

const editor = new Editor({
  element: editorHost,
  editorProps: { scrollThreshold: caretScrollThreshold, scrollMargin: caretScrollMargin },
  extensions: [
    StarterKit.configure({
      link: {
        openOnClick: false,
        markdownLinks: true,
      },
    }),
    Markdown,
    Placeholder.configure({ placeholder: () => placeholderText }),
  ],
  content: "",
});

const FORMAT_CHECKS: [string, () => boolean][] = [
  ["bold", () => editor.isActive("bold")],
  ["italic", () => editor.isActive("italic")],
  ["strike", () => editor.isActive("strike")],
  ["h1", () => editor.isActive("heading", { level: 1 })],
  ["h2", () => editor.isActive("heading", { level: 2 })],
  ["bulletList", () => editor.isActive("bulletList")],
  ["orderedList", () => editor.isActive("orderedList")],
  ["quote", () => editor.isActive("blockquote")],
  ["code", () => editor.isActive("codeBlock")],
];

const stateFormats = () =>
  FORMAT_CHECKS.filter(([, on]) => on()).map(([name]) => name);

let lastStateKey: string | null = null;
const buildStateSnapshot = () => {
  const formats = stateFormats();
  const canUndo = editor.can().undo();
  const canRedo = editor.can().redo();
  const key = `${formats.join(",")}|${Number(canUndo)}|${Number(canRedo)}`;
  return { formats, canUndo, canRedo, key };
};

const sendStateIfChanged = () => {
  const { formats, canUndo, canRedo, key } = buildStateSnapshot();
  if (key === lastStateKey) return;
  lastStateKey = key;
  post({
    type: "state",
    formats,
    canUndo,
    canRedo,
    chars: editor.state.doc.textContent.length,
  });
};

const sendState = () => {
  lastStateKey = null;
  sendStateIfChanged();
};

const markdownSnapshot = createMarkdownSnapshot(editor);
editor.on("update", () => {
  post({
    type: "change",
    markdown: markdownSnapshot(),
    chars: editor.state.doc.textContent.length,
  });
});
editor.on("transaction", sendStateIfChanged);

let revealFrame: number | null = null;
const revealSelection = () => {
  revealFrame = null;
  const selection = window.getSelection();
  if (!editor.isFocused || !selection || selection.rangeCount === 0) return;
  const range = selection.getRangeAt(0);
  if (!editorHost.contains(range.commonAncestorContainer)) return;
  const viewport = editorHost.getBoundingClientRect();
  if (!range.collapsed) {
    const selected = range.getBoundingClientRect();
    const shift = selected.bottom - (viewport.bottom - SELECTION_BOTTOM_GAP_PX);
    if (shift > 0 && selected.bottom <= viewport.bottom && selected.top - shift >= viewport.top) {
      editorHost.scrollTop += shift;
    }
    return;
  }
  const caret = range.getBoundingClientRect();
  const line = caret.height === 0 && range.startContainer instanceof Element
    ? range.startContainer.getBoundingClientRect()
    : caret;
  if (line.height === 0) return;
  const lowestVisibleCaretBottom = viewport.bottom - CARET_BOTTOM_GAP_PX;
  if (line.bottom > lowestVisibleCaretBottom) {
    editorHost.scrollTop += line.bottom - lowestVisibleCaretBottom;
  } else if (line.top < viewport.top) {
    editorHost.scrollTop -= viewport.top - line.top;
  }
};
const scheduleSelectionReveal = () => {
  if (revealFrame !== null) cancelAnimationFrame(revealFrame);
  revealFrame = requestAnimationFrame(revealSelection);
};
window.addEventListener("resize", scheduleSelectionReveal);
editorHost.addEventListener("input", scheduleSelectionReveal);
editorHost.addEventListener("compositionend", scheduleSelectionReveal);
document.addEventListener("selectionchange", () => {
  if (window.getSelection()?.isCollapsed === false) scheduleSelectionReveal();
});

const runFormat = (format: string) => {
  const chain = editor.chain().focus();
  switch (format) {
    case "bold":
      chain.toggleBold().run();
      break;
    case "italic":
      chain.toggleItalic().run();
      break;
    case "strike":
      chain.toggleStrike().run();
      break;
    case "h1":
      chain.toggleHeading({ level: 1 }).run();
      break;
    case "h2":
      chain.toggleHeading({ level: 2 }).run();
      break;
    case "bulletList":
      chain.toggleBulletList().run();
      break;
    case "orderedList":
      chain.toggleOrderedList().run();
      break;
    case "quote":
      chain.toggleBlockquote().run();
      break;
    case "code":
      chain.toggleCodeBlock().run();
      break;
  }
};

const runCommand = (command: "undo" | "redo") => {
  const chain = editor.chain().focus();
  if (command === "undo") chain.undo().run();
  else chain.redo().run();
};

const replaceDocAndResetHistory = (markdown: string) => {
  try {
    editor.commands.setContent(markdown, { contentType: "markdown", emitUpdate: false });
  } catch (error) {
    console.warn("Markdown could not be parsed; showing the source as text.", error);
    editor.commands.setContent({
      type: "doc",
      content: [{ type: "codeBlock", content: markdown ? [{ type: "text", text: markdown }] : [] }],
    }, { emitUpdate: false });
  }
  editor.view.updateState(
    EditorState.create({ doc: editor.state.doc, plugins: editor.state.plugins }),
  );
};

const applyTheme = ({ dark, preset }: { dark?: boolean; preset?: string }) => {
  document.documentElement.dataset.preset = typeof preset === "string" ? preset : "zinc";
  document.documentElement.classList.toggle("dark", dark);
};

let reportedHeight = 0;
const reportContentHeight = () => {
  if (!document.documentElement.classList.contains(AUTO_HEIGHT_CLASS)) return;
  const height = Math.ceil(editorHost.getBoundingClientRect().height);
  if (height === reportedHeight || height <= 0) return;
  reportedHeight = height;
  post({ type: "height", height });
};

const applyAutoHeight = (autoHeight: boolean) => {
  document.documentElement.classList.toggle(AUTO_HEIGHT_CLASS, autoHeight);
  reportedHeight = 0;
  reportContentHeight();
};

if (typeof ResizeObserver === "function") {
  new ResizeObserver(reportContentHeight).observe(editorHost);
}
window.addEventListener("resize", reportContentHeight);
editor.on("update", reportContentHeight);

const redrawPlaceholder = () => {
  editor.view.dispatch(editor.state.tr);
};

let initialized = false;
window.__mdReceive = (raw: string) => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return;
  }
  if (!parsed || typeof parsed !== "object") return;
  const msg = parsed as Partial<RnToWebViewMessage>;
  switch (msg.type) {
    case "init": {
      if (typeof msg.dark !== "boolean") return;
      initialized = true;
      applyTheme(msg);
      const placeholderChanged =
        typeof msg.placeholder === "string" && setPlaceholder(msg.placeholder);
      const shouldRestore =
        typeof msg.markdown === "string" && (msg.markdown.length > 0 || !editor.isEmpty);
      if (placeholderChanged || shouldRestore) {
        replaceDocAndResetHistory(typeof msg.markdown === "string" ? msg.markdown : "");
      }
      if (typeof msg.autoHeight === "boolean") applyAutoHeight(msg.autoHeight);
      sendState();
      break;
    }
    case "autoHeight":
      if (initialized && typeof msg.autoHeight === "boolean") {
        applyAutoHeight(msg.autoHeight);
      }
      break;
    case "set":
      if (initialized && typeof msg.markdown === "string") {
        replaceDocAndResetHistory(msg.markdown);
        sendState();
      }
      break;
    case "theme":
      if (typeof msg.dark === "boolean") {
        applyTheme(msg);
      }
      break;
    case "placeholder":
      if (initialized && typeof msg.placeholder === "string" && setPlaceholder(msg.placeholder)) {
        redrawPlaceholder();
      }
      break;
    case "format":
      if (initialized && typeof msg.format === "string") {
        runFormat(msg.format);
      }
      break;
    case "command":
      if (initialized && (msg.command === "undo" || msg.command === "redo")) {
        runCommand(msg.command);
      }
      break;
  }
};

post({ type: "ready" });
