import { cleanup, signal, Text, View } from "nsh";
import {
  command,
  createRichEditor,
  redo,
  RichEditor,
  StarterKit,
  Toggle,
  Toolbar,
  undo,
  type RichEditorSession,
} from "nsh/base";
import { Bar, Grid, Line, Plot, PlotAxis } from "nsh/base/plot";
import { Action, Body, Card, control, Hint, row } from "./Primitives";

const formats: { label: string; node: string; command: string; args?: { level: number } }[] = [
  { label: "Bold", node: "bold", command: "toggleBold" },
  { label: "Italic", node: "italic", command: "toggleItalic" },
  { label: "Strike", node: "strike", command: "toggleStrike" },
  { label: "H1", node: "heading", command: "toggleHeading", args: { level: 1 } },
  { label: "H2", node: "heading", command: "toggleHeading", args: { level: 2 } },
  { label: "Bullets", node: "bulletList", command: "toggleBulletList" },
  { label: "Numbers", node: "orderedList", command: "toggleOrderedList" },
  { label: "Quote", node: "blockquote", command: "toggleBlockquote" },
  { label: "Code block", node: "codeBlock", command: "toggleCodeBlock" },
];
export function EditorToolbar(p: { editor: RichEditorSession }) {
  const editor = p.editor;
  const revision = signal(editor.revision);
  cleanup(editor.on("revision", ({ revision: next }) => revision.set(next)));
  const can = (cmd: ReturnType<typeof command>) => {
    revision();
    return editor.can(cmd);
  };
  const active = (f: (typeof formats)[number]) => {
    revision();
    return editor.isActive(f.node, f.args);
  };
  const run = (cmd: ReturnType<typeof command>) => {
    editor.run(cmd);
    editor.focus();
  };
  return (
    <Toolbar class={row} accessibilityLabel="Text formatting">
      {formats.map((f) => (
        <Toggle
          class={control + " aria-pressed:bg-accent"}
          pressed={active(f)}
          disabled={!can(command(f.command, f.args))}
          accessibilityLabel={f.label}
          onChange={() => run(command(f.command, f.args))}
        >
          <Body>{f.label}</Body>
        </Toggle>
      ))}
      <Action label="Undo" disabled={!can(undo())} onPress={() => run(undo())} />
      <Action label="Redo" disabled={!can(redo())} onPress={() => run(redo())} />
    </Toolbar>
  );
}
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
export type SamplePoint = { day: number; value: number; reviewed?: number };
export function Chart(p: { data: SamplePoint[]; label: string; bars?: boolean; showReviews?: boolean }) {
  const point = signal<number | null>(null);
  const description = (d: SamplePoint) => `Day ${d.day}: ${d.value} proofs${p.showReviews && d.reviewed != null ? ` · ${d.reviewed} reviewed` : ""}`;
  const readout = () => {
    const index = point();
    const d = index == null ? undefined : p.data[index];
    return d ? description(d) : p.data.map(description).join("; ");
  };
  return (
    <View class="gap-2">
      <View class={row} accessibilityLabel="Chart legend">
        <View class="size-3 rounded-full bg-chart-1" /><Body>Proofs</Body>
        {p.showReviews && <View class="size-3 rounded-full bg-chart-2" />}
        {p.showReviews && <Body>Reviewed</Body>}
      </View>
      <Hint>Count by day</Hint>
      <Plot
        class="ml-8 mr-2 mb-5 h-32"
        accessibilityLabel={p.label}
        accessibilityValue={{ text: readout() }}
        data={p.data}
        x="day"
        y="value"
        xScale={{ type: p.bars ? "band" : "point" }}
        yScale={{
          type: "linear",
          domain: [Math.min(0, ...p.data.map((d) => Math.min(d.value, p.showReviews ? d.reviewed ?? 0 : 0))), Math.max(1, ...p.data.map((d) => Math.max(d.value, p.showReviews ? d.reviewed ?? 0 : 0)))],
        }}
        onHoverChange={({ index }) => point.set(index)}
      >
        <Grid ticks={3} class="stroke-border" />
        {p.bars ? (
          <Bar value="value" class="fill-chart-1" />
        ) : (
          <Line
            y="value"
            class="stroke-chart-1"
            style={{ strokeWidth: 3 }}
            dot
            dotClass="size-2 rounded-full bg-chart-1"
          />
        )}
        {p.showReviews && (p.bars
          ? <Bar value="reviewed" class="fill-chart-2" />
          : <Line y="reviewed" class="stroke-chart-2 stroke-2" dot dotClass="size-2 rounded-full bg-chart-2" />)}
        <PlotAxis placement="left" ticks={3} labelClass="pr-1 text-xs text-muted-foreground" />
        <PlotAxis placement="bottom" format={(index) => `D${p.data[index]?.day ?? ""}`} labelClass="pt-1 text-xs text-muted-foreground" />
      </Plot>
      <Hint>{readout()}</Hint>
    </View>
  );
}
export function ChartSample() {
  const bars = signal(false);
  const reviewed = signal(true);
  const recent = signal(false);
  const rows = [
    { day: 1, value: 3, reviewed: 2 },
    { day: 2, value: 7, reviewed: 5 },
    { day: 3, value: 5, reviewed: 4 },
    { day: 4, value: 9, reviewed: 7 },
  ];
  return (
    <Card title="Proofs per day" detail="Compare submitted and reviewed proofs. Use the arrow keys on the chart to inspect a day.">
      <Chart label="Daily proof counts" data={recent() ? rows.slice(-2) : rows} bars={bars()} showReviews={reviewed()} />
      <Action label={reviewed() ? "Hide reviewed" : "Show reviewed"} onPress={() => reviewed.set(!reviewed())} />
      <Action label={recent() ? "Show all days" : "Show last two days"} onPress={() => recent.set(!recent())} />
      <Action label={bars() ? "Show line" : "Show bars"} onPress={() => bars.set(!bars())} />
    </Card>
  );
}
