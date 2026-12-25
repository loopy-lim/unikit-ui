import { useContext } from "react";
import { ChartBarRects, ChartCircle, ChartPath, ChartText } from "@unikit-bridge/ui/chart/primitives";
import type { BridgeColorScheme } from "@unikit-bridge/ui/primitives";

import { cn } from "../../lib/utils";


import {
  ActiveIndexContext,
  resolveSeriesColor,
  seriesIndex,
  seriesScale,
  useChart,
  type ChartContextValue,
} from "./context";
import type { ChartScale } from "./geometry";

type SeriesPoint = { index: number; value: number; x: number; y: number };

function seriesPoints(
  ctx: ChartContextValue,
  dataKey: string,
  scale: ChartScale,
): SeriesPoint[] {
  const points: SeriesPoint[] = [];
  ctx.data.forEach((datum, index) => {
    const value = datum[dataKey];
    if (typeof value === "number" && Number.isFinite(value)) {
      points.push({ index, value, x: scale.xAt(index), y: scale.yAt(value) });
    }
  });
  return points;
}

export type ChartBarSeriesProps = {
  dataKey: string;
  className?: string;

  radius?: number;

  stackId?: string;

  yAxisId?: string;
};

export function ChartBarSeries({ dataKey, className, radius = 4, stackId, yAxisId }: ChartBarSeriesProps) {
  const ctx = useChart("ChartBarSeries");
  const scale = seriesScale(ctx, yAxisId);
  const color = resolveSeriesColor(
    ctx.config,
    dataKey,
    seriesIndex(ctx, dataKey),
    "fill",
    ctx.colorScheme,
  );

  const barWidth = Math.max(2, scale.bandWidth * 0.6);

  const zeroValue = Math.max(scale.yMin, Math.min(scale.yMax, 0));
  const bars = [];
  for (let index = 0; index < ctx.data.length; index++) {
    const value = ctx.data[index][dataKey];
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    const segment = stackId ? ctx.barStacks[dataKey]?.[index] : null;
    if (stackId && !segment) continue;
    const base = segment?.base ?? zeroValue;
    const end = segment ? base + value : value;
    const y = scale.yAt(Math.max(base, end));
    const height = Math.max(0, scale.yAt(Math.min(base, end)) - y);
    bars.push({ index, x: scale.xAt(index) - barWidth / 2, y, height });
  }
  return <ChartBarRects bars={bars} width={barWidth} rx={radius} className={cn(color.className, className)} fill={color.color} />;
}

function ActiveMarker({ dataKey, scale, className, fill }: { dataKey: string; scale: ChartScale; className: string; fill?: string }) {
  const ctx = useChart("ActiveMarker");
  const index = useContext(ActiveIndexContext);
  if (index == null) return null;
  const value = ctx.data[index]?.[dataKey];
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return <ChartCircle cx={scale.xAt(index)} cy={scale.yAt(value)} r={4} className={className} fill={fill} />;
}

export type ChartLineSeriesProps = {
  dataKey: string;
  className?: string;
  strokeWidth?: number;

  yAxisId?: string;
};

export function ChartLineSeries({ dataKey, className, strokeWidth = 2, yAxisId }: ChartLineSeriesProps) {
  const ctx = useChart("ChartLineSeries");
  const scale = seriesScale(ctx, yAxisId);
  const points = seriesPoints(ctx, dataKey, scale);
  if (!points.length) return null;
  const index = seriesIndex(ctx, dataKey);
  const stroke = resolveSeriesColor(ctx.config, dataKey, index, "stroke", ctx.colorScheme);
  const dot = resolveSeriesColor(ctx.config, dataKey, index, "fill", ctx.colorScheme);
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");
  return (
    <>
      <ChartPath
        d={d}
        className={cn(stroke.className, className)}
        stroke={stroke.color}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <ActiveMarker dataKey={dataKey} scale={scale} className={dot.className} fill={dot.color} />
    </>
  );
}

export type ChartAreaSeriesProps = {
  dataKey: string;
  className?: string;
  strokeWidth?: number;

  yAxisId?: string;
};

export function ChartAreaSeries({ dataKey, className, strokeWidth = 2, yAxisId }: ChartAreaSeriesProps) {
  const ctx = useChart("ChartAreaSeries");
  const scale = seriesScale(ctx, yAxisId);
  const points = seriesPoints(ctx, dataKey, scale);
  if (!points.length) return null;
  const index = seriesIndex(ctx, dataKey);
  const fill = resolveSeriesColor(ctx.config, dataKey, index, "fill", ctx.colorScheme);
  const stroke = resolveSeriesColor(ctx.config, dataKey, index, "stroke", ctx.colorScheme);
  const baseline = scale.yAt(Math.max(scale.yMin, Math.min(scale.yMax, 0)));
  const first = points[0];
  const last = points[points.length - 1];
  const lineD = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");
  const areaD = `${lineD} L${last.x} ${baseline} L${first.x} ${baseline} Z`;
  return (
    <>

      <ChartPath
        d={areaD}
        className={cn(fill.className, "opacity-50", className)}
        fill={fill.color}
      />
      <ChartPath
        d={lineD}
        className={stroke.className}
        stroke={stroke.color}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <ActiveMarker dataKey={dataKey} scale={scale} className={dotOf(ctx, dataKey, ctx.colorScheme)} fill={stroke.color} />
    </>
  );
}

function dotOf(
  ctx: ChartContextValue,
  dataKey: string,
  colorScheme: BridgeColorScheme,
): string {
  return resolveSeriesColor(
    ctx.config,
    dataKey,
    seriesIndex(ctx, dataKey),
    "fill",
    colorScheme,
  ).className;
}

export type ChartPieSeriesProps = {
  dataKey: string;
  className?: string;

  innerRadius?: number;

  outerRadius?: number;

  label?: boolean;
};

export function ChartPieSeries({ dataKey, className, label = false }: ChartPieSeriesProps) {
  const ctx = useChart("ChartPieSeries");
  const pie = ctx.pie;
  if (!pie || pie.dataKey !== dataKey) return null;
  return (
    <>
      {pie.arcs.map((arc) => {
        const color = resolveSeriesColor(
          ctx.config,
          arc.label,
          arc.index,
          "fill",
          ctx.colorScheme,
        );
        return (
          <ChartPath
            key={arc.index}
            d={arc.d}
            className={cn(color.className, className)}
            fill={color.color}
          />
        );
      })}
      {label
        ? pie.arcs.map((arc) => (
            <ChartText
              key={`label-${arc.index}`}
              x={arc.centroid.x}
              y={arc.centroid.y + 4}
              textAnchor="middle"
              fontSize={11}
              className="fill-foreground"
            >
              {`${Math.round(arc.fraction * 100)}%`}
            </ChartText>
          ))
        : null}
    </>
  );
}

export type ChartRadialSeriesProps = {
  dataKey: string;
  className?: string;
  strokeWidth?: number;

  levels?: number;
};

export function ChartRadialSeries({ dataKey, className, strokeWidth = 2 }: ChartRadialSeriesProps) {
  const ctx = useChart("ChartRadialSeries");
  const activeIndex = useContext(ActiveIndexContext);
  const radar = ctx.radar;
  const d = radar?.seriesD[dataKey];
  if (!radar || !d) return null;
  const index = seriesIndex(ctx, dataKey);
  const fill = resolveSeriesColor(ctx.config, dataKey, index, "fill", ctx.colorScheme);
  const stroke = resolveSeriesColor(ctx.config, dataKey, index, "stroke", ctx.colorScheme);
  const active =
    activeIndex == null ? null : radar.seriesPoints[dataKey]?.[activeIndex] ?? null;
  return (
    <>

      <ChartPath
        d={d}
        className={cn(fill.className, "opacity-50", className)}
        fill={fill.color}
      />
      <ChartPath
        d={d}
        className={stroke.className}
        stroke={stroke.color}
        strokeWidth={strokeWidth}
        fill="none"
      />
      {active ? (
        <ChartCircle
          cx={active.x}
          cy={active.y}
          r={4}
          className={dotOf(ctx, dataKey, ctx.colorScheme)}
          fill={stroke.color}
        />
      ) : null}
    </>
  );
}
