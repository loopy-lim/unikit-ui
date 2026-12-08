import {
  forwardRef,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  View,
  useColorScheme,
  type BridgeLayout,
  type BridgeViewRef,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";
import { ChartPath, ChartRect, ChartSurface, ChartText, ChartLine } from "@unikit-bridge/ui/chart/primitives";

import { cn } from "../../lib/utils";


import { classifyChartChildren, type AxisChildMeta, type PieChildMeta, type SeriesChildMeta } from "./children";
import {
  ChartContext,
  ChartFeedback,
  ChartFeedbackDispatch,
  DEFAULT_Y_AXIS_ID,
  INITIAL_DIMENSION,
  RESET_CHIP,
  firstCategoryKey,
  summarizeSeries,
  useChart,
  type ChartConfig,
  type ChartGestureDriver,
  type ChartContextValue,
} from "./context";
import { useChartInteraction, type ChartInteractionOptions } from "./interaction";
import {
  CHART_PADDING_AXIS_RIGHT,
  chartPlotBox,
  buildChartScale,
  computeBarStackOffsets,
  buildSelectionRect,
  pixelToBandIndex,
  seriesEffectiveRange,
  yPixelsToDomain,
  type ChartDatum,
  type ChartScale,
} from "./geometry";
import {
  buildPieArcs,
  buildRadarGeometry,
  nearestRadarIndex,
  pieIndexAtAngle,
  polarToAngle,
} from "./polar";
import {
  ChartBarSeries,
  ChartLineSeries,
  ChartAreaSeries,
  ChartPieSeries,
  ChartRadialSeries,
} from "./series";
import { ChartBrush, ChartYAxis, ChartZoom } from "./axes";
import { ChartTooltip, ChartLegend } from "./tooltip-legend";

export function ChartStyle(_props: { id?: string; config?: ChartConfig }) {
  return null;
}

export type ChartContainerProps = Omit<ViewProps, "children"> & {
  config: ChartConfig;
  gestureDriver?: ChartGestureDriver;
  data?: ChartDatum[];

  xKey?: string;

  width?: number | "fluid";

  height?: number | "fluid";

  accessibilityLabel?: string;
  children?: ReactNode;
};

function GestureSurface({ interaction, driver, ...props }: ViewProps & { interaction: ChartInteractionOptions; driver?: ChartGestureDriver }) {
  const { wrapperRef, dragHandlers, finish } = useChartInteraction(interaction);
  if (driver && interaction.interactive) {
    const { plotLeft, plotTop, plotWidth, plotHeight } = interaction.scale;
    return (
      <View {...props}>
        <driver.Surface plot={{ plotLeft, plotTop, plotWidth, plotHeight }} zoom={interaction.hasZoom} finish={finish}>
          {props.children}
        </driver.Surface>
      </View>
    );
  }
  return <View {...props} ref={wrapperRef} {...(interaction.interactive ? dragHandlers as ViewProps : {})} />;
}

const ChartBody = forwardRef<BridgeViewRef, ChartContainerProps>(
  (
    {
      config,
      gestureDriver,
      data = [],
      xKey,
      width = INITIAL_DIMENSION.width,
      height = INITIAL_DIMENSION.height,
      accessibilityLabel,
      className,
      children,
      onLayout,
      ...props
    },
    ref,
  ) => {
    const { setActiveIndex, setSelectionRect } = useContext(ChartFeedbackDispatch)!;
    const colorScheme = useColorScheme();

    const [fluidWidth, setFluidWidth] = useState(0);
    const [fluidHeight, setFluidHeight] = useState(0);
    const handleLayout =
      width === "fluid" || height === "fluid" || onLayout !== undefined
        ? (layout: BridgeLayout) => {
            if (width === "fluid") {
              const next = Math.round(layout.width);
              setFluidWidth((prev) =>
                Math.abs(prev - next) >= 1 ? next : prev,
              );
            }
            onLayout?.(layout);
          }
        : undefined;
    const canvasWidth =
      width === "fluid" ? fluidWidth || INITIAL_DIMENSION.width : width;
    const canvasHeight =
      height === "fluid" ? fluidHeight || INITIAL_DIMENSION.height : height;

    const {
      svgChildren,
      overlayChildren,
      flowChildren,
      seriesMeta,
      axisMeta,
      pieMeta,
      radarLevels,
      hasBrush,
      hasZoom,
    } = classifyChartChildren(children);

    const seriesKeys = seriesMeta.map((meta) => meta.dataKey);
    const resolvedXKey = xKey ?? firstCategoryKey(data);
    const polarMode = pieMeta ? "pie" : seriesMeta.some((m) => m.kind === "radial") ? "radar" : null;
    const interactive = hasBrush || hasZoom;

    const [brushWindow, setBrushWindow] = useState<[number, number] | null>(null);
    const [zoomDomain, setZoomDomain] = useState<{ min: number; max: number } | null>(null);
    const resetDomain = () => {
      setBrushWindow(null);
      setZoomDomain(null);
      setActiveIndex(null);
    };
    const zoomed = brushWindow != null || zoomDomain != null;

    const windowRange: [number, number] | null = brushWindow
      ? [
          Math.min(brushWindow[0], Math.max(data.length - 1, 0)),
          Math.min(brushWindow[1], Math.max(data.length - 1, 0)),
        ]
      : null;
    const viewData = useMemo(
      () =>
        windowRange
          ? data.slice(windowRange[0], windowRange[1] + 1)
          : data,

      [data, brushWindow],
    );

    const rightAxis = axisMeta.some((axis) => axis.orientation === "right");
    const effectivePadding = rightAxis ? { right: CHART_PADDING_AXIS_RIGHT } : undefined;

    const axisIds = Array.from(
      new Set([DEFAULT_Y_AXIS_ID, ...seriesMeta.map((m) => m.yAxisId ?? DEFAULT_Y_AXIS_ID), ...axisMeta.map((a) => a.id)]),
    );
    const scales = useMemo(() => {
      const result: Record<string, ChartScale> = {};
      for (const id of axisIds) {
        const members = seriesMeta.filter(
          (meta) => (meta.yAxisId ?? DEFAULT_Y_AXIS_ID) === id && meta.kind !== "pie" && meta.kind !== "radial",
        );
        result[id] = buildChartScale(
          viewData,
          members.map((meta) => meta.dataKey),
          canvasWidth,
          canvasHeight,
          {
            padding: effectivePadding,
            range: seriesEffectiveRange(viewData, members),
            yDomain: id === DEFAULT_Y_AXIS_ID ? zoomDomain ?? undefined : undefined,
          },
        );
      }
      return result;

    }, [children, viewData, canvasWidth, canvasHeight, zoomDomain]);
    const scale = scales[DEFAULT_Y_AXIS_ID];

    const barStacks = useMemo(
      () =>
        computeBarStackOffsets(
          viewData,
          seriesMeta
            .filter((meta) => meta.kind === "bar" && meta.stackId)
            .map((meta) => ({ dataKey: meta.dataKey, stackId: meta.stackId as string })),
        ),

      [children, viewData],
    );

    const pieGeometry = useMemo(() => {
      if (!pieMeta) return null;
      const box = chartPlotBox(canvasWidth, canvasHeight, effectivePadding);
      const cx = box.plotLeft + box.plotWidth / 2;
      const cy = box.plotTop + box.plotHeight / 2;
      const outerRadius = pieMeta.outerRadius ?? Math.min(box.plotWidth, box.plotHeight) / 2;
      return {
        dataKey: pieMeta.dataKey,
        cx,
        cy,
        outerRadius,
        arcs: buildPieArcs(viewData, pieMeta.dataKey, resolvedXKey, {
          cx,
          cy,
          outerRadius,
          innerRadius: pieMeta.innerRadius ?? 0,
        }),
      };

    }, [children, viewData, canvasWidth, canvasHeight]);

    const radarGeometry = useMemo(() => {
      const keys = seriesMeta.filter((meta) => meta.kind === "radial").map((meta) => meta.dataKey);
      if (!keys.length) return null;
      const box = chartPlotBox(canvasWidth, canvasHeight, effectivePadding);
      return buildRadarGeometry(viewData, keys, {
        cx: box.plotLeft + box.plotWidth / 2,
        cy: box.plotTop + box.plotHeight / 2,
        radius: Math.min(box.plotWidth, box.plotHeight) / 2,
        labelKey: resolvedXKey,
        levels: radarLevels,
      });

    }, [children, viewData, canvasWidth, canvasHeight]);

    const nearest = (x: number, y: number): number | null => {
      if (!viewData.length) return null;
      if (polarMode === "pie" && pieGeometry) {
        const { cx, cy, outerRadius } = pieGeometry;
        if (Math.hypot(x - cx, y - cy) > outerRadius + 8) return null;
        return pieIndexAtAngle(
          polarToAngle(cx, cy, x, y),
          viewData.map((datum) =>
            typeof datum[pieGeometry.dataKey] === "number"
              ? (datum[pieGeometry.dataKey] as number)
              : 0,
          ),
        );
      }
      if (polarMode === "radar") {
        return nearestRadarIndex(
          scale.plotLeft + scale.plotWidth / 2,
          scale.plotTop + scale.plotHeight / 2,
          x,
          y,
          viewData.length,
        );
      }
      return pixelToBandIndex(x, scale.plotLeft, scale.bandWidth, viewData.length);
    };

    const summary = useMemo(
      () =>
        accessibilityLabel ??
        summarizeSeries(config, viewData, resolvedXKey, seriesKeys),
      [accessibilityLabel, config, viewData, resolvedXKey, seriesKeys],
    );

    const chipX = scale.plotLeft + scale.plotWidth - RESET_CHIP.width - RESET_CHIP.offset;
    const chipY = scale.plotTop + RESET_CHIP.offset;

    const interaction = {
      interactive,
      zoomed,
      scale,
      viewData,
      dataLength: data.length,
      windowOffset: windowRange?.[0] ?? 0,
      hasZoom,
      chipX,
      chipY,
      nearest,
      setActiveIndex,
      setSelectionRect,
      setBrushWindow,
      setZoomDomain,
      resetDomain,
    } satisfies ChartInteractionOptions;

    return (
      <ChartContext.Provider
        value={{
          config,
          gestureDriver: interactive ? gestureDriver : undefined,
          data: viewData,
          xKey: resolvedXKey,
          scale,
          scales,
          barStacks,
          pie: pieGeometry,
          radar: radarGeometry,
          fullData: data,
          brushWindow: windowRange,
          zoomed,
          seriesKeys,
          width: canvasWidth,
          height: canvasHeight,
          colorScheme,
        }}
      >
        <View
          ref={ref}
          onLayout={handleLayout}
          className={cn(
            "relative flex-col items-center",

            width === "fluid" && "w-full min-w-0",
            className,
          )}
          {...props}
        >
          <GestureSurface
            interaction={interaction}
            driver={gestureDriver}
            className={cn(
              "relative",

              height === "fluid" && "flex-1 self-stretch min-h-0 overflow-hidden",
              interactive && "touch-none web:cursor-crosshair",
            )}
            onLayout={
              height === "fluid"
                ? (layout: BridgeLayout) => {

                    const next = Math.round(layout.height);
                    setFluidHeight((prev) =>
                      next >= 40 && Math.abs(prev - next) >= 1 ? next : prev,
                    );
                  }
                : undefined
            }
          >
            <ChartSurface
              width={canvasWidth}
              height={canvasHeight}
              accessibilityLabel={summary}
              onPointMove={(point) => setActiveIndex(nearest(point.x, point.y))}
              onPointLeave={() => setActiveIndex(null)}
            >

              {radarGeometry ? (
                <>
                  {radarGeometry.gridD.map((d, i) => (
                    <ChartPath
                      key={`grid-${i}`}
                      d={d}
                      fill="none"
                      strokeWidth={1}
                      className="stroke-border/50"
                    />
                  ))}
                  {radarGeometry.axes.map((axis) => (
                    <ChartLine
                      key={`axis-${axis.index}`}
                      x1={radarGeometry.cx}
                      y1={radarGeometry.cy}
                      x2={axis.x}
                      y2={axis.y}
                      strokeWidth={1}
                      className="stroke-border/50"
                    />
                  ))}
                  {radarGeometry.axes.map((axis) => (
                    <ChartText
                      key={`axis-label-${axis.index}`}
                      x={axis.labelX}
                      y={axis.labelY}
                      textAnchor={axis.labelAnchor}
                      fontSize={12}
                      className="fill-muted-foreground"
                    >
                      {axis.label}
                    </ChartText>
                  ))}
                </>
              ) : null}
              {svgChildren}
              {
                                                       }
              {!interactive ? (
                <ChartRect
                  x={0}
                  y={0}
                  width={canvasWidth}
                  height={canvasHeight}
                  fill="transparent"
                  onPress={(point) => {
                    const next = nearest(point.x, point.y);
                    setActiveIndex((prev) => (prev === next ? null : next));
                  }}
                />
              ) : null}

              {interactive && zoomed ? (
                <>
                  <ChartRect
                    x={chipX}
                    y={chipY}
                    width={RESET_CHIP.width}
                    height={RESET_CHIP.height}
                    rx={4}
                    className="fill-background stroke-border"
                  />
                  <ChartText
                    x={chipX + RESET_CHIP.width / 2}
                    y={chipY + 12}
                    textAnchor="middle"
                    fontSize={10}
                    className="fill-muted-foreground"
                  >
                    {RESET_CHIP.label}
                  </ChartText>
                </>
              ) : null}
            </ChartSurface>

            <View pointerEvents="box-none" className="absolute inset-0">
              {overlayChildren}
            </View>
          </GestureSurface>
          {flowChildren}
        </View>
      </ChartContext.Provider>
    );
  },
);
export const ChartContainer = forwardRef<BridgeViewRef, ChartContainerProps>((props, ref) => (
  <ChartFeedback><ChartBody {...props} ref={ref} /></ChartFeedback>
));

ChartContainer.displayName = "ChartContainer";
