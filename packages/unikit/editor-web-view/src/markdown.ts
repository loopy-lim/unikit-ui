import type { Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";

export function createMarkdownSnapshot(editor: Editor) {
  const blocks = new WeakMap<Node, string>();
  return () => {
    const doc = editor.state.doc;
    const manager = editor.markdown;
    if (!manager || doc.childCount < 64) return editor.getMarkdown();
    const parts: string[] = [];
    for (const block of doc.children) {
      let part = blocks.get(block);
      if (part === undefined) {
        if (!block.childCount || block.marks.length || (block.type.name !== "paragraph" && block.type.name !== "heading")) {
          return editor.getMarkdown();
        }
        part = manager.serialize({ type: "doc", content: [block.toJSON()] });
        if (!part) return editor.getMarkdown();
        blocks.set(block, part);
      }
      parts.push(part);
    }
    return parts.join("\n\n");
  };
}
