import { createContext, useContext, useMemo, useState, type Dispatch, type SetStateAction, type ComponentType, type ReactNode } from "react";
import type { BridgeColorScheme } from "@unikit-bridge/ui/primitives";

import { formatChartValue, type ChartDatum, type ChartScale } from "./geometry";
import type { ChartPieArc, RadarGeometry } from "./polar";

export type ChartConfig = Record<
  string,
  {
    label?: ReactNode;
    icon?: ComponentType;
  } & (
    | { color?: string; theme?: never }
    | { color?: never; theme: Record<"light" | "dark", string> }
  )
>;

export type ChartPoint = { x: number; y: number };
export type ChartGestureDriver = {
  Surface: ComponentType<{
    children: ReactNode;
    plot: Pick<ChartScale, "plotLeft" | "plotWidth" | "plotTop" | "plotHeight">;
    zoom: boolean;
    finish: (start: ChartPoint, end: ChartPoint, time: number) => void;
  }>;
  Selection: ComponentType<{ className: string; fill?: string; rx?: number }>;
};

export type ChartContextValue = {
  gestureDriver?: ChartGestureDriver;
  config: ChartConfig;
  data: ChartDatum[];
  xKey: string;
  scale: ChartScale;

  scales: Record<string, ChartScale>;

  barStacks: Record<string, Array<{ base: number; value: number } | null>>;

  pie: {
    dataKey: string;
    cx: number;
    cy: number;
    outerRadius: number;
    arcs: ChartPieArc[];
  } | null;

  radar: RadarGeometry | null;

  fullData: ChartDatum[];

  brushWindow: [number, number] | null;

  zoomed: boolean;

  seriesKeys: string[];
  width: number;
  height: number;
  colorScheme: BridgeColorScheme;
};

export type SelectionRect = { x: number; y: number; width: number; height: number } | null;
export const ActiveIndexContext = createContext<number | null>(null);
export const SelectionRectContext = createContext<SelectionRect>(null);
export type ChartFeedbackActions = {
  setActiveIndex: Dispatch<SetStateAction<number | null>>;
  setSelectionRect: Dispatch<SetStateAction<SelectionRect>>;
};
export const ChartFeedbackDispatch = createContext<ChartFeedbackActions | null>(null);

export function ChartFeedback({ children }: { children: ReactNode }) {
  const [active, setActiveIndex] = useState<number | null>(null);
  const [rect, setSelectionRect] = useState<SelectionRect>(null);
  const actions = useMemo(() => ({ setActiveIndex, setSelectionRect }), []);
  return (
    <ChartFeedbackDispatch.Provider value={actions}>
      <ActiveIndexContext.Provider value={active}>
        <SelectionRectContext.Provider value={rect}>{children}</SelectionRectContext.Provider>
      </ActiveIndexContext.Provider>
    </ChartFeedbackDispatch.Provider>
  );
}

export const ChartContext = createContext<ChartContextValue | null>(null);

export function useChart(component: string): ChartContextValue {
  const ctx = useContext(ChartContext);
  if (!ctx) {
    throw new Error(`<${component}>는 <ChartContainer> 안에서 사용해야 합니다.`);
  }
  return ctx;
}

const CHART_COLOR_CLASSES = {
  fill: ["fill-chart-1", "fill-chart-2", "fill-chart-3", "fill-chart-4", "fill-chart-5"],
  stroke: ["stroke-chart-1", "stroke-chart-2", "stroke-chart-3", "stroke-chart-4", "stroke-chart-5"],
  bg: ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"],
} as const;

type ChartColorKind = keyof typeof CHART_COLOR_CLASSES;

export function getChartColor(index: number, kind: ChartColorKind = "fill"): string {
  const classes = CHART_COLOR_CLASSES[kind];
  return classes[Math.abs(index) % classes.length];
}

type ResolvedSeriesColor = { className: string; color?: string };

export function resolveSeriesColor(
  config: ChartConfig,
  dataKey: string,
  index: number,
  kind: ChartColorKind,
  colorScheme: BridgeColorScheme = "light",
): ResolvedSeriesColor {
  const entry = config[dataKey];
  const explicit =
    entry?.color ?? entry?.theme?.[colorScheme] ?? entry?.theme?.light;
  return explicit
    ? { className: "", color: explicit }
    : { className: getChartColor(index, kind) };
}

export const INITIAL_DIMENSION = { width: 320, height: 200 } as const;

export const TOOLTIP_WIDTH = 128;

export const DEFAULT_Y_AXIS_ID = "left";

export const RESET_CHIP = { width: 48, height: 18, offset: 6, label: "초기화" } as const;

export const TAP_THRESHOLD = 8;

export const DOUBLE_TAP_WINDOW = 300;

export function firstCategoryKey(data: ChartDatum[]): string {
  const first = data[0];
  if (first) {
    for (const [key, value] of Object.entries(first)) {
      if (typeof value === "string") return key;
    }
  }
  return "x";
}

export function summarizeSeries(
  config: ChartConfig,
  data: ChartDatum[],
  xKey: string,
  seriesKeys: string[],
): string {
  const xLabel = config[xKey]?.label;
  const xName = typeof xLabel === "string" ? xLabel : xKey;
  if (!seriesKeys.length) return `차트(${xName}) — 시리즈 없음`;
  const parts = seriesKeys.map((key) => {
    const label = config[key]?.label;
    const name = typeof label === "string" ? label : key;
    let min = Infinity;
    let max = -Infinity;
    for (const datum of data) {
      const value = datum[key];
      if (typeof value === "number" && Number.isFinite(value)) {
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
    if (min === Infinity) return `${name}: 값 없음`;
    return `${name} 최소 ${formatChartValue(min)} 최대 ${formatChartValue(max)}`;
  });
  return `차트(${xName}) — ${parts.join(", ")} (${data.length}개 항목)`;

}

export function seriesIndex(ctx: ChartContextValue, dataKey: string): number {
  const index = ctx.seriesKeys.indexOf(dataKey);
  return index >= 0 ? index : 0;
}

export function seriesScale(ctx: ChartContextValue, yAxisId?: string): ChartScale {
  return (yAxisId && ctx.scales[yAxisId]) || ctx.scale;
}
