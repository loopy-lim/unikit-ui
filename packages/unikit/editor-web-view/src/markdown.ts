import type { Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";

const starterKitBlocks = new Set([
  "paragraph", "heading", "bulletList", "orderedList", "blockquote", "codeBlock", "horizontalRule",
]);
const documentRoot = { type: "doc" };
const emptyParagraph = { type: "paragraph" };
const afterEmptyParagraph = { ...documentRoot, content: [emptyParagraph] };

type BlockSnapshot = { markdown: string; hasContent: boolean; chars: number };

export function createMarkdownSnapshot(editor: Editor) {
  const blocks = new WeakMap<Node, BlockSnapshot>();
  const manager = editor.markdown;
  const repeatedEmptyParagraph = manager?.renderNodeToMarkdown(emptyParagraph, afterEmptyParagraph, 1) ?? "";

  const fullSnapshot = (doc: Node) => ({ markdown: editor.getMarkdown(), chars: doc.textContent.length });
  return () => {
    const doc = editor.state.doc;
    if (!manager || doc.childCount < 64) return fullSnapshot(doc);
    const parts: string[] = [];
    let chars = 0;
    let hasContent = false;
    let previousWasEmptyParagraph = false;

    for (const block of doc.children) {
      let cached = blocks.get(block);
      if (!cached) {
        if (block.marks.length || !starterKitBlocks.has(block.type.name)) return fullSnapshot(doc);
        const json = block.toJSON();
        const standalone = manager.serialize({ ...documentRoot, content: [json] });
        cached = {
          markdown: standalone || manager.renderNodeToMarkdown(json, documentRoot),
          hasContent: standalone !== "",
          chars: block.textContent.length,
        };
        blocks.set(block, cached);
      }

      const isEmptyParagraph = block.type.name === "paragraph" && !block.childCount;
      parts.push(isEmptyParagraph && previousWasEmptyParagraph ? repeatedEmptyParagraph : cached.markdown);
      previousWasEmptyParagraph = isEmptyParagraph;
      hasContent ||= cached.hasContent;
      chars += cached.chars;
    }

    return { markdown: hasContent ? parts.join("\n\n") : "", chars };
  };
}
