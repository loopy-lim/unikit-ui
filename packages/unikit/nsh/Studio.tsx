import { cleanup, signal, View } from "nsh";
import { command, redo, Toggle, Toolbar, undo, type RichEditorSession } from "nsh/base";
import { Bar, Grid, Line, Plot, PlotAxis } from "nsh/base/plot";
import { Action, Body, control, Hint, row } from "./Primitives";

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

export type ChartPoint = { x: number; value: number; secondary?: number };
export function Chart(p: {
  data: ChartPoint[];
  label: string;
  series: string;
  secondarySeries?: string;
  bars?: boolean;
  describe?: (point: ChartPoint) => string;
}) {
  const point = signal<number | null>(null);
  const description = (d: ChartPoint) => p.describe?.(d) ??
    `${d.x}: ${d.value} ${p.series}${p.secondarySeries && d.secondary != null ? ` · ${d.secondary} ${p.secondarySeries}` : ""}`;
  const domain = (): [number, number] => {
    let min = 0;
    let max = 1;
    for (const d of p.data) {
      const other = p.secondarySeries ? d.secondary ?? 0 : 0;
      min = Math.min(min, d.value, other);
      max = Math.max(max, d.value, other);
    }
    return [min, max];
  };
  const readout = () => {
    const index = point();
    const d = index == null ? undefined : p.data[index];
    return d ? description(d) : p.data.map(description).join("; ");
  };
  return (
    <View class="gap-2">
      <View class={row} accessibilityLabel="Chart legend">
        <View class="size-3 rounded-full bg-chart-1" /><Body>{p.series}</Body>
        {!!p.secondarySeries && <View class="size-3 rounded-full bg-chart-2" />}
        {!!p.secondarySeries && <Body>{p.secondarySeries}</Body>}
      </View>
      <Hint>{p.label}</Hint>
      <Plot
        class="ml-8 mr-2 mb-5 h-32"
        accessibilityLabel={p.label}
        accessibilityValue={{ text: readout() }}
        data={p.data}
        x="x"
        y="value"
        xScale={{ type: p.bars ? "band" : "point" }}
        yScale={{
          type: "linear",
          domain: domain(),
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
        {!!p.secondarySeries && (p.bars
          ? <Bar value="secondary" class="fill-chart-2" />
          : <Line y="secondary" class="stroke-chart-2 stroke-2" dot dotClass="size-2 rounded-full bg-chart-2" />)}
        <PlotAxis placement="left" ticks={3} labelClass="pr-1 text-xs text-muted-foreground" />
        <PlotAxis placement="bottom" format={(index) => String(p.data[index]?.x ?? "")} labelClass="pt-1 text-xs text-muted-foreground" />
      </Plot>
      <Hint>{readout()}</Hint>
    </View>
  );
}
