import { cleanup, signal, Text } from "nsh";
import { createRichEditor, RichEditor, StarterKit } from "nsh/base";
import { Action, Card, Hint, Chart, EditorToolbar } from "@unikit-bridge/ui/nsh";

export function EditorSample() {
  const editor = createRichEditor({ extensions: [StarterKit], content: "First proof", format: "markdown" });
  const source = signal(editor.getMarkdown());
  editor.on("revision", () => source.set(editor.getMarkdown()));
  cleanup(() => editor.dispose());
  return (
    <Card title="Proof editor" detail="Editor toolbar · nine format commands plus undo and redo">
      <EditorToolbar editor={editor} />
      <RichEditor
        editor={editor}
        class="min-h-28 rounded-(--radius) border border-input p-3"
        accessibilityLabel="Proof text"
        classes={{
          content: "text-foreground",
          nodes: { heading: "text-xl font-semibold", codeBlock: "bg-muted font-mono" },
          marks: { bold: "font-bold", italic: "italic", strike: "line-through" },
        }}
      />
      <Hint>Markdown output</Hint>
      <Text class="font-mono text-sm text-muted-foreground">{source()}</Text>
    </Card>
  );
}
export function ChartSample() {
  const bars = signal(false);
  const reviewed = signal(true);
  const recent = signal(false);
  const rows = [
    { x: 1, value: 3, secondary: 2 },
    { x: 2, value: 7, secondary: 5 },
    { x: 3, value: 5, secondary: 4 },
    { x: 4, value: 9, secondary: 7 },
  ];
  return (
    <Card title="Proofs per day" detail="Compare submitted and reviewed proofs. Use the arrow keys on the chart to inspect a day.">
      <Chart
        label="Daily proof counts"
        data={recent() ? rows.slice(-2) : rows}
        bars={bars()}
        series="Proofs"
        secondarySeries={reviewed() ? "Reviewed" : undefined}
        describe={(d) => `Day ${d.x}: ${d.value} proofs${reviewed() ? ` · ${d.secondary} reviewed` : ""}`}
      />
      <Action label={reviewed() ? "Hide reviewed" : "Show reviewed"} onPress={() => reviewed.set(!reviewed())} />
      <Action label={recent() ? "Show all days" : "Show last two days"} onPress={() => recent.set(!recent())} />
      <Action label={bars() ? "Show line" : "Show bars"} onPress={() => bars.set(!bars())} />
    </Card>
  );
}
