import { Children, isValidElement, type ReactNode } from "react";

import { DEFAULT_Y_AXIS_ID } from "./context";
import {
  ChartAreaSeries,
  ChartBarSeries,
  ChartLineSeries,
  ChartPieSeries,
  ChartRadialSeries,
} from "./series";
import { ChartBrush, ChartYAxis, ChartZoom } from "./axes";
import { ChartLegend, ChartTooltip } from "./tooltip-legend";

export type SeriesChildMeta = {
  dataKey: string;
  kind: "bar" | "line" | "area" | "pie" | "radial";
  stackId?: string;
  yAxisId?: string;
};

export type PieChildMeta = {
  dataKey: string;
  innerRadius?: number;
  outerRadius?: number;
};

export type AxisChildMeta = { id: string; orientation: "left" | "right" };

export type ChartChildrenPlan = {
  svgChildren: ReactNode[];
  overlayChildren: ReactNode[];
  flowChildren: ReactNode[];
  seriesMeta: SeriesChildMeta[];
  axisMeta: AxisChildMeta[];
  pieMeta: PieChildMeta | null;
  radarLevels: number;
  hasBrush: boolean;
  hasZoom: boolean;
};

export function classifyChartChildren(children: ReactNode): ChartChildrenPlan {
  const svgChildren: ReactNode[] = [];
  const overlayChildren: ReactNode[] = [];
  const flowChildren: ReactNode[] = [];
  const seriesMeta: SeriesChildMeta[] = [];
  const axisMeta: AxisChildMeta[] = [];
  let pieMeta: PieChildMeta | null = null;
  let radarLevels = 4;
  let hasBrush = false;
  let hasZoom = false;
  Children.forEach(children, (child) => {
    if (isValidElement(child)) {
      if (child.type === ChartTooltip) {
        overlayChildren.push(child);
        return;
      }
      if (child.type === ChartLegend) {
        flowChildren.push(child);
        return;
      }
      const seriesProps = child.props as {
        dataKey?: string;
        stackId?: string;
        yAxisId?: string;
        innerRadius?: number;
        outerRadius?: number;
        levels?: number;
        orientation?: "left" | "right";
      };
      if (
        child.type === ChartBarSeries ||
        child.type === ChartLineSeries ||
        child.type === ChartAreaSeries ||
        child.type === ChartPieSeries ||
        child.type === ChartRadialSeries
      ) {
        if (typeof seriesProps.dataKey === "string") {
          const kind =
            child.type === ChartBarSeries
              ? "bar"
              : child.type === ChartLineSeries
                ? "line"
                : child.type === ChartAreaSeries
                  ? "area"
                  : child.type === ChartPieSeries
                    ? "pie"
                    : "radial";
          seriesMeta.push({
            dataKey: seriesProps.dataKey,
            kind,
            stackId: kind === "bar" ? seriesProps.stackId : undefined,
            yAxisId: seriesProps.yAxisId,
          });
          if (kind === "pie" && !pieMeta) {
            pieMeta = {
              dataKey: seriesProps.dataKey,
              innerRadius: seriesProps.innerRadius,
              outerRadius: seriesProps.outerRadius,
            };
          }
          if (kind === "radial" && typeof seriesProps.levels === "number") {
            radarLevels = seriesProps.levels;
          }
        }
      } else if (child.type === ChartYAxis) {
        axisMeta.push({
          id: seriesProps.yAxisId ?? DEFAULT_Y_AXIS_ID,
          orientation: seriesProps.orientation ?? "left",
        });
      } else if (child.type === ChartBrush) {
        hasBrush = true;
      } else if (child.type === ChartZoom) {
        hasZoom = true;
      }
    }
    svgChildren.push(child);
  });
  return { svgChildren, overlayChildren, flowChildren, seriesMeta, axisMeta, pieMeta, radarLevels, hasBrush, hasZoom };
}
