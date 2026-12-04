export type ChartDatum = Record<string, string | number | null | undefined>;

export type ChartScale = {
  plotLeft: number;
  plotTop: number;
  plotWidth: number;
  plotHeight: number;

  bandWidth: number;
  yMin: number;
  yMax: number;
  xAt: (index: number) => number;
  yAt: (value: number) => number;

  yValueAt: (y: number) => number;
  ticksY: number[];
};

type ChartPadding = { top: number; right: number; bottom: number; left: number };

export const CHART_PADDING = { top: 8, right: 8, bottom: 24, left: 48 } as const;

export const CHART_PADDING_AXIS_RIGHT = 48;

export type ChartScaleOptions = {

  yDomain?: { min: number; max: number };

  range?: { min: number; max: number };

  padding?: Partial<ChartPadding>;
};

export function chartPlotBox(
  width: number,
  height: number,
  padding?: Partial<ChartPadding>,
): { plotLeft: number; plotTop: number; plotWidth: number; plotHeight: number } {
  const pad = { ...CHART_PADDING, ...padding };
  return {
    plotLeft: pad.left,
    plotTop: pad.top,
    plotWidth: Math.max(width - pad.left - pad.right, 1),
    plotHeight: Math.max(height - pad.top - pad.bottom, 1),
  };
}

function niceStep(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalized = value / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

function rawSeriesRange(
  data: ChartDatum[],
  seriesKeys: string[],
): { min: number; max: number } {
  let min = 0;
  let max = 0;
  for (const datum of data) {
    for (const key of seriesKeys) {
      const value = datum[key];
      if (typeof value === "number" && Number.isFinite(value)) {
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
  }
  return { min, max };
}

function domainTicks(min: number, max: number): number[] {
  const step = niceStep((max - min) / 4);
  const ticks: number[] = [];
  const first = Math.ceil(min / step) * step;
  for (let i = 0; i <= 64; i++) {
    const value = first + i * step;
    if (value > max + step * 1e-6) break;
    ticks.push(Number(value.toPrecision(10)));
  }
  return ticks.length ? ticks : [min];
}

export function buildChartScale(
  data: ChartDatum[],
  seriesKeys: string[],
  width: number,
  height: number,
  options?: ChartScaleOptions,
): ChartScale {
  const pad = { ...CHART_PADDING, ...options?.padding };
  const { plotLeft, plotTop, plotWidth, plotHeight } = chartPlotBox(width, height, pad);
  const count = data.length;
  const bandWidth = count > 0 ? plotWidth / count : plotWidth;
  const { min, max } = options?.range ?? rawSeriesRange(data, seriesKeys);

  let yMin = 0;
  let yMax: number;
  let ticksY: number[];
  if (options?.yDomain) {

    yMin = options.yDomain.min;
    yMax = options.yDomain.max;
    if (!Number.isFinite(yMin) || !Number.isFinite(yMax) || yMax <= yMin) {
      yMin = 0;
      yMax = 1;
    }
    ticksY = domainTicks(yMin, yMax);
  } else if (min < 0) {

    if (!Number.isFinite(max - min)) {
      yMin = 0;
      yMax = 1;
      ticksY = [0, 1];
    } else {
      const step = niceStep((max - min) / 4);
      yMin = Math.floor(min / step) * step;
      yMax = Math.max(Math.ceil(max / step) * step, yMin + step);
      const stepsCount = Math.max(1, Math.round((yMax - yMin) / step));
      ticksY = Array.from({ length: stepsCount + 1 }, (_, i) =>
        Number((yMin + step * i).toPrecision(10)),
      );
    }
  } else {
    const step = niceStep(max / 4);

    if (!Number.isFinite(step * 4)) {
      yMin = 0;
      yMax = 1;
      ticksY = [0, 1];
    } else {
      yMax = step * 4;
      ticksY = [0, step, step * 2, step * 3, step * 4];
    }
  }

  const span = Math.max(yMax - yMin, 1e-9);
  const plotBottom = plotTop + plotHeight;
  return {
    plotLeft,
    plotTop,
    plotWidth,
    plotHeight,
    bandWidth,
    yMin,
    yMax,
    xAt: (index) => plotLeft + bandWidth * (index + 0.5),
    yAt: (value) => plotTop + plotHeight - ((value - yMin) / span) * plotHeight,
    yValueAt: (y) => yMin + ((plotBottom - y) / plotHeight) * span,
    ticksY,
  };
}

export type ChartStackMember = { dataKey: string; stackId: string };

export function groupStacks(members: ChartStackMember[]): Map<string, string[]> {
  const groups = new Map<string, string[]>();
  for (const member of members) {
    const list = groups.get(member.stackId);
    if (list) list.push(member.dataKey);
    else groups.set(member.stackId, [member.dataKey]);
  }
  return groups;
}

export function computeBarStackOffsets(
  data: ChartDatum[],
  members: ChartStackMember[],
): Record<string, Array<{ base: number; value: number } | null>> {
  const offsets: Record<string, Array<{ base: number; value: number } | null>> = {};
  for (const member of members) offsets[member.dataKey] = data.map(() => null);

  const groupAcc = new Map<string, Array<{ pos: number; neg: number }>>();
  for (const member of members) {
    let acc = groupAcc.get(member.stackId);
    if (!acc) {
      acc = data.map(() => ({ pos: 0, neg: 0 }));
      groupAcc.set(member.stackId, acc);
    }
    data.forEach((datum, index) => {
      const value = datum[member.dataKey];
      if (typeof value === "number" && Number.isFinite(value)) {
        const slot = acc[index];
        offsets[member.dataKey][index] = {
          base: value >= 0 ? slot.pos : slot.neg,
          value,
        };
        if (value >= 0) slot.pos += value;
        else slot.neg += value;
      }
    });
  }
  return offsets;
}

export function stackedTotalsRange(
  data: ChartDatum[],
  groups: Map<string, string[]>,
): { min: number; max: number } {
  let min = 0;
  let max = 0;
  for (const datum of data) {
    for (const keys of groups.values()) {
      let pos = 0;
      let neg = 0;
      for (const key of keys) {
        const value = datum[key];
        if (typeof value === "number" && Number.isFinite(value)) {
          if (value >= 0) pos += value;
          else neg += value;
        }
      }
      if (pos > max) max = pos;
      if (neg < min) min = neg;
    }
  }
  return { min, max };
}

export function seriesEffectiveRange(
  data: ChartDatum[],
  series: Array<{ dataKey: string; stackId?: string }>,
): { min: number; max: number } {
  const plainKeys = series
    .filter((item) => !item.stackId)
    .map((item) => item.dataKey);
  const stacked = series
    .filter((item) => item.stackId)
    .map((item) => ({ dataKey: item.dataKey, stackId: item.stackId as string }));
  const raw = rawSeriesRange(data, plainKeys);
  const totals = stackedTotalsRange(data, groupStacks(stacked));
  return { min: Math.min(raw.min, totals.min), max: Math.max(raw.max, totals.max) };
}

export type ReferenceLineGeometry = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  labelX: number;
  labelY: number;
  labelAnchor: "start" | "middle" | "end";
};

export function buildReferenceLine(options: {
  axis: "x" | "y";
  value: string | number;
  scale: ChartScale;
  data: ChartDatum[];
  xKey: string;
  labelPosition?: "start" | "middle" | "end";
}): ReferenceLineGeometry | null {
  const { axis, value, scale, data, xKey } = options;
  const position = options.labelPosition ?? "end";
  const plotRight = scale.plotLeft + scale.plotWidth;
  const plotBottom = scale.plotTop + scale.plotHeight;
  if (axis === "x") {
    if (typeof value !== "string") return null;
    const index = data.findIndex((datum) => datum[xKey] === value);
    if (index < 0) return null;
    const x = scale.xAt(index);
    const labelY =
      position === "start"
        ? plotBottom - 6
        : position === "middle"
          ? (scale.plotTop + plotBottom) / 2
          : scale.plotTop + 12;
    return {
      x1: x,
      x2: x,
      y1: scale.plotTop,
      y2: plotBottom,
      labelX: x + 4,
      labelY,
      labelAnchor: "start",
    };
  }
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const y = scale.yAt(value);
  const labelX =
    position === "start"
      ? scale.plotLeft + 4
      : position === "middle"
        ? (scale.plotLeft + plotRight) / 2
        : plotRight - 4;
  return {
    x1: scale.plotLeft,
    x2: plotRight,
    y1: y,
    y2: y,
    labelX,
    labelY: y - 6,
    labelAnchor: position,
  };
}
export function pixelToBandIndex(
  x: number,
  plotLeft: number,
  bandWidth: number,
  count: number,
): number {
  if (count <= 0) return 0;
  if (bandWidth <= 0) return 0;
  const index = Math.round((x - plotLeft) / bandWidth - 0.5);
  return Math.min(count - 1, Math.max(0, index));
}

export function yPixelsToDomain(
  scale: ChartScale,
  y0: number,
  y1: number,
): { min: number; max: number } {
  const plotBottom = scale.plotTop + scale.plotHeight;
  const clampY = (y: number) =>
    Math.min(plotBottom, Math.max(scale.plotTop, y));
  return {
    min: scale.yValueAt(clampY(Math.max(y0, y1))),
    max: scale.yValueAt(clampY(Math.min(y0, y1))),
  };
}

export function buildSelectionRect(
  a: { x: number; y: number },
  b: { x: number; y: number },
  scale: Pick<ChartScale, "plotLeft" | "plotWidth" | "plotTop" | "plotHeight">,
  mode: "band" | "rect",
): { x: number; y: number; width: number; height: number } {
  "worklet";
  const plotRight = scale.plotLeft + scale.plotWidth;
  const plotBottom = scale.plotTop + scale.plotHeight;
  const clampX = (v: number) => Math.min(plotRight, Math.max(scale.plotLeft, v));
  const clampY = (v: number) => Math.min(plotBottom, Math.max(scale.plotTop, v));
  const x0 = clampX(Math.min(a.x, b.x));
  const x1 = clampX(Math.max(a.x, b.x));
  if (mode === "band") {
    return {
      x: x0,
      y: scale.plotTop,
      width: Math.max(1, x1 - x0),
      height: scale.plotHeight,
    };
  }
  const y0 = clampY(Math.min(a.y, b.y));
  const y1 = clampY(Math.max(a.y, b.y));
  return { x: x0, y: y0, width: Math.max(1, x1 - x0), height: Math.max(1, y1 - y0) };
}

export function formatChartValue(value: number): string {
  return value.toLocaleString();
}
