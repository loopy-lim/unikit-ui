import { useContext } from "react";
import { ChartLine, ChartRect, ChartText } from "@unikit-bridge/ui/chart/primitives";

import { cn } from "../../lib/utils";


import { SelectionRectContext, seriesScale, useChart } from "./context";
import { buildReferenceLine, formatChartValue } from "./geometry";

export type ChartGridProps = {
  className?: string;
};

export function ChartGrid({ className }: ChartGridProps) {
  const { scale } = useChart("ChartGrid");
  const x2 = scale.plotLeft + scale.plotWidth;
  return (
    <>
      {scale.ticksY.map((tick) => (
        <ChartLine
          key={tick}
          x1={scale.plotLeft}
          x2={x2}
          y1={scale.yAt(tick)}
          y2={scale.yAt(tick)}
          strokeWidth={1}
          className={cn("stroke-border/50", className)}
        />
      ))}
    </>
  );
}

export type ChartXAxisProps = {
  className?: string;

  tickFormat?: (value: string, index: number) => string;
};

export function ChartXAxis({ className, tickFormat }: ChartXAxisProps) {
  const ctx = useChart("ChartXAxis");
  const { scale, data, xKey } = ctx;
  const baseline = scale.plotTop + scale.plotHeight;

  const step = Math.max(1, Math.ceil((data.length * 24) / Math.max(scale.plotWidth, 1)));
  return (
    <>
      <ChartLine
        x1={scale.plotLeft}
        x2={scale.plotLeft + scale.plotWidth}
        y1={baseline}
        y2={baseline}
        strokeWidth={1}
        className={cn("stroke-border", className)}
      />
      {data.map((datum, index) => {
        if (index % step !== 0) return null;
        const raw = datum[xKey];
        const value = typeof raw === "string" ? raw : raw == null ? "" : String(raw);
        return (
          <ChartText
            key={index}
            x={scale.xAt(index)}
            y={baseline + 16}
            textAnchor="middle"
            fontSize={12}
            className={cn("fill-muted-foreground", className)}
          >
            {tickFormat ? tickFormat(value, index) : value}
          </ChartText>
        );
      })}
    </>
  );
}

export type ChartYAxisProps = {
  className?: string;

  tickFormat?: (value: number) => string;

  yAxisId?: string;

  orientation?: "left" | "right";
};

export function ChartYAxis({ className, tickFormat, yAxisId, orientation = "left" }: ChartYAxisProps) {
  const ctx = useChart("ChartYAxis");
  const scale = seriesScale(ctx, yAxisId);
  const right = orientation === "right";
  const axisX = right ? scale.plotLeft + scale.plotWidth : scale.plotLeft;
  return (
    <>
      <ChartLine
        x1={axisX}
        x2={axisX}
        y1={scale.plotTop}
        y2={scale.plotTop + scale.plotHeight}
        strokeWidth={1}
        className={cn("stroke-border", className)}
      />
      {scale.ticksY.map((tick) => (
        <ChartText
          key={tick}
          x={right ? axisX + 8 : axisX - 8}
          y={scale.yAt(tick) + 4}
          textAnchor={right ? "start" : "end"}
          fontSize={12}
          className={cn("fill-muted-foreground", className)}
        >
          {tickFormat ? tickFormat(tick) : formatChartValue(tick)}
        </ChartText>
      ))}
    </>
  );
}

export type ChartReferenceLineProps = {

  x?: string;

  y?: number;
  className?: string;

  stroke?: string;

  strokeDasharray?: string;

  label?: string;

  labelPosition?: "start" | "middle" | "end";
  labelClassName?: string;

  yAxisId?: string;
};

export function ChartReferenceLine({
  x,
  y,
  className,
  stroke,
  strokeDasharray = "4 4",
  label,
  labelPosition,
  labelClassName,
  yAxisId,
}: ChartReferenceLineProps) {
  const ctx = useChart("ChartReferenceLine");
  const scale = seriesScale(ctx, yAxisId);
  const axis = y !== undefined ? "y" : "x";
  const geometry = buildReferenceLine({
    axis,
    value: axis === "y" ? (y as number) : (x as string),
    scale,
    data: ctx.data,
    xKey: ctx.xKey,
    labelPosition,
  });
  if (!geometry) return null;
  return (
    <>
      <ChartLine
        x1={geometry.x1}
        y1={geometry.y1}
        x2={geometry.x2}
        y2={geometry.y2}
        strokeWidth={1}
        strokeDasharray={strokeDasharray}
        className={cn("stroke-border", className)}
        stroke={stroke}
      />
      {label != null ? (
        <ChartText
          x={geometry.labelX}
          y={geometry.labelY}
          textAnchor={geometry.labelAnchor}
          fontSize={11}
          className={cn("fill-muted-foreground", labelClassName)}
        >
          {label}
        </ChartText>
      ) : null}
    </>
  );

}

export type ChartBrushProps = {
  className?: string;

  fill?: string;
};

export function ChartBrush({ className, fill }: ChartBrushProps) {
  const ctx = useChart("ChartBrush");
  const { scale, brushWindow, fullData, gestureDriver } = ctx;
  const selectionRect = useContext(SelectionRectContext);
  const baseline = scale.plotTop + scale.plotHeight;
  const fullStep = fullData.length > 0 ? scale.plotWidth / fullData.length : scale.plotWidth;
  const bandX = (index: number) => scale.plotLeft + fullStep * index;
  return (
    <>
      {gestureDriver ? <gestureDriver.Selection className={cn("fill-muted/30", className)} fill={fill} /> : selectionRect ? (
        <ChartRect
          x={selectionRect.x}
          y={selectionRect.y}
          width={selectionRect.width}
          height={selectionRect.height}
          className={cn("fill-muted/30", className)}
          fill={fill}
        />
      ) : null}
      {brushWindow ? (

        <>
          <ChartRect
            x={scale.plotLeft}
            y={baseline - 4}
            width={scale.plotWidth}
            height={4}
            className="fill-muted/40"
          />
          <ChartRect
            x={bandX(brushWindow[0])}
            y={baseline - 5}
            width={Math.max(2, bandX(brushWindow[1] + 1) - bandX(brushWindow[0]))}
            height={6}
            rx={2}
            className={cn("fill-chart-1", className)}
          />
        </>
      ) : null}
    </>
  );
}

export type ChartZoomProps = {
  className?: string;

  fill?: string;
};

export function ChartZoom({ className, fill }: ChartZoomProps) {
  const { gestureDriver } = useChart("ChartZoom");
  const selectionRect = useContext(SelectionRectContext);
  if (gestureDriver) return <gestureDriver.Selection className={cn("fill-primary/10 stroke-primary", className)} fill={fill} rx={2} />;
  if (!selectionRect) return null;
  return (
    <ChartRect
      x={selectionRect.x}
      y={selectionRect.y}
      width={selectionRect.width}
      height={selectionRect.height}
      rx={2}
      className={cn("fill-primary/10 stroke-primary", className)}
      fill={fill}
    />
  );
}
