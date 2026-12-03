import { useContext, useState, type ReactNode } from "react";
import { Text, View } from "@unikit-bridge/ui/primitives";
import type { BridgeLayout } from "@unikit-bridge/ui/primitives";

import { cn } from "@unikit-bridge/ui";


import {
  ActiveIndexContext,
  TOOLTIP_WIDTH,
  getChartColor,
  resolveSeriesColor,
  seriesIndex,
  useChart,
  type ChartConfig,
  type ChartContextValue,
} from "./context";
import { formatChartValue, type ChartDatum } from "./geometry";

export type ChartTooltipProps = {

  content?: ReactNode;
};

export function ChartTooltip({ content }: ChartTooltipProps) {
  const ctx = useChart("ChartTooltip");

  const [cardWidth, setCardWidth] = useState(0);
  const active = useContext(ActiveIndexContext);
  if (active == null) return null;

  const pieArc = ctx.pie?.arcs.find((arc) => arc.index === active);
  const radarAxis = ctx.radar?.axes.find((axis) => axis.index === active);
  const x = pieArc ? pieArc.centroid.x : radarAxis ? radarAxis.x : ctx.scale.xAt(active);
  const width = cardWidth > 0 ? cardWidth : TOOLTIP_WIDTH;
  const left = Math.min(Math.max(x - width / 2, 0), Math.max(ctx.width - width, 0));
  return (
    <View pointerEvents="none" className="absolute" style={{ left: Math.round(left), top: 0 }}>
      <View
        onLayout={(layout: BridgeLayout) => {
          const next = Math.round(layout.width);
          setCardWidth((prev) => (Math.abs(prev - next) >= 1 ? next : prev));
        }}
      >
        {content ?? <ChartTooltipContent />}
      </View>
    </View>
  );
}

export type ChartTooltipFormatter = (value: string | number, name: string) => ReactNode;
export type ChartTooltipLabelFormatter = (label: string, datum: ChartDatum) => ReactNode;

export type ChartTooltipContentProps = {
  className?: string;
  hideLabel?: boolean;
  hideIndicator?: boolean;
  indicator?: "dot" | "line" | "dashed";
  labelFormatter?: ChartTooltipLabelFormatter;
  labelClassName?: string;
  formatter?: ChartTooltipFormatter;

  color?: string;

  nameKey?: string;

  labelKey?: string;
};

type TooltipItem = {
  key: string;
  value: string | number;
  itemConfig: ChartConfig[string] | undefined;
  colorClass: string;
  colorValue: string | undefined;
};

function tooltipItems(ctx: ChartContextValue, active: number): TooltipItem[] {
  const datum = ctx.data[active];
  if (!datum) return [];
  if (ctx.pie) {

    const label = datum[ctx.xKey];
    const labelText = label == null ? "" : String(label);
    const raw = datum[ctx.pie.dataKey];
    if (raw == null) return [];
    const value = typeof raw === "number" ? raw : String(raw);
    const resolved = resolveSeriesColor(
      ctx.config,
      labelText,
      active,
      "bg",
      ctx.colorScheme,
    );
    return [
      {
        key: labelText || ctx.pie.dataKey,
        value,
        itemConfig: ctx.config[labelText],
        colorClass: resolved.className,
        colorValue: resolved.color,
      },
    ];
  }
  return ctx.seriesKeys
    .map((key) => {
      const value = datum[key];
      if (value == null) return null;
      const itemConfig = ctx.config[key];
      const resolved = resolveSeriesColor(
        ctx.config,
        key,
        seriesIndex(ctx, key),
        "bg",
        ctx.colorScheme,
      );
      return { key, value, itemConfig, colorClass: resolved.className, colorValue: resolved.color };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

export function ChartTooltipContent({
  className,
  indicator = "dot",
  hideLabel = false,
  hideIndicator = false,
  labelFormatter,
  labelClassName,
  formatter,
  color,
  nameKey,
  labelKey,
}: ChartTooltipContentProps) {
  const ctx = useChart("ChartTooltipContent");
  const active = useContext(ActiveIndexContext);
  if (active == null) return null;
  const datum = ctx.data[active];
  if (!datum) return null;

  const rawLabel = labelKey ? datum[labelKey] : datum[ctx.xKey];
  const labelConfig = labelKey ? ctx.config[labelKey]?.label : ctx.config[ctx.xKey]?.label;
  const labelText =
    typeof labelConfig === "string" ? labelConfig : rawLabel == null ? "" : String(rawLabel);

  const items = tooltipItems(ctx, active);

  const nestLabel = items.length === 1 && indicator !== "dot";

  const tooltipLabel =
    hideLabel || !labelText ? null : (
      <View className={cn(labelClassName)}>
        {labelFormatter ? (
          labelFormatter(labelText, datum)
        ) : (
          <Text className="font-sans text-xs font-medium text-foreground">{labelText}</Text>
        )}
      </View>
    );

  return (
    <View
      className={cn(
        "grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 web:shadow-xl",
        className,
      )}
    >
      {!nestLabel ? tooltipLabel : null}
      <View className="grid gap-1.5">
        {items.map((item) => {
          const label = item.itemConfig?.label;
          const name = typeof label === "string" ? label : item.key;
          const indicatorColor = color ?? item.colorValue;
          return (
            <View
              key={item.key}
              className={cn(
                "flex w-full flex-row flex-wrap items-stretch gap-2",
                indicator === "dot" && "items-center",
              )}
            >
              {formatter && item.value !== undefined ? (
                formatter(item.value, name)
              ) : (
                <>
                  {item.itemConfig?.icon ? (
                    <item.itemConfig.icon />
                  ) : (
                    !hideIndicator && (
                      <View
                        className={cn(
                          "shrink-0 rounded-xs",
                          indicator === "dot" && "h-2.5 w-2.5",
                          indicator === "line" && "w-1",
                          indicator === "dashed" && "w-0 border-2 border-dashed bg-transparent",
                          nestLabel && indicator === "dashed" && "my-0.5",
                          !indicatorColor && item.colorClass,
                        )}
                        style={
                          indicatorColor
                            ? { backgroundColor: indicatorColor, borderColor: indicatorColor }
                            : undefined
                        }
                      />
                    )
                  )}
                  <View
                    className={cn(
                      "flex flex-1 flex-row justify-between leading-none",
                      nestLabel ? "items-end" : "items-center",
                    )}
                  >
                    <View className="grid gap-1.5">
                      {nestLabel ? tooltipLabel : null}
                      <Text className="text-xs text-muted-foreground">{name}</Text>
                    </View>
                    {item.value != null && (
                      <Text className="font-mono text-xs font-medium text-foreground tabular-nums">
                        {typeof item.value === "number"
                          ? formatChartValue(item.value)
                          : String(item.value)}
                      </Text>
                    )}
                  </View>
                </>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export type ChartLegendItem = {
  dataKey: string;

  color?: string;

  colorClassName?: string;
};

export type ChartLegendProps = {
  content?: ReactNode;
  verticalAlign?: "top" | "bottom";
  className?: string;
};

export function ChartLegend({ content, verticalAlign = "bottom", className }: ChartLegendProps) {
  const ctx = useChart("ChartLegend");
  if (content != null) return <>{content}</>;
  return (
    <ChartLegendContent
      payload={defaultLegendPayload(ctx)}
      verticalAlign={verticalAlign}
      className={className}
    />
  );
}

function defaultLegendPayload(ctx: ChartContextValue): ChartLegendItem[] {
  if (ctx.pie) {

    return ctx.pie.arcs.map((arc) => {
      const resolved = resolveSeriesColor(
        ctx.config,
        arc.label,
        arc.index,
        "bg",
        ctx.colorScheme,
      );
      return { dataKey: arc.label, color: resolved.color, colorClassName: resolved.className };
    });
  }
  return ctx.seriesKeys.map((key) => ({
    dataKey: key,
    color: resolveSeriesColor(
      ctx.config,
      key,
      seriesIndex(ctx, key),
      "bg",
      ctx.colorScheme,
    ).color,
  }));
}

export type ChartLegendContentProps = {
  className?: string;
  hideIcon?: boolean;
  payload?: ChartLegendItem[];
  verticalAlign?: "top" | "bottom";
  nameKey?: string;
};

export function ChartLegendContent({
  className,
  hideIcon = false,
  payload,
  verticalAlign = "bottom",
  nameKey,
}: ChartLegendContentProps) {
  const ctx = useChart("ChartLegendContent");
  const items = payload ?? defaultLegendPayload(ctx);
  if (!items.length) return null;
  return (
    <View
      className={cn(
        "w-full flex-row items-center justify-center gap-4",
        verticalAlign === "top" ? "pb-3" : "pt-3",
        className,
      )}
    >
      {items.map((item) => {
        const itemConfig = ctx.config[nameKey ?? item.dataKey] ?? ctx.config[item.dataKey];
        const label = itemConfig?.label;
        const colorClass = item.color
          ? ""
          : item.colorClassName ?? getChartColor(seriesIndex(ctx, item.dataKey), "bg");
        return (
          <View key={item.dataKey} className="flex-row items-center gap-1.5">
            {itemConfig?.icon && !hideIcon ? (
              <itemConfig.icon />
            ) : (
              <View
                className={cn("h-2 w-2 shrink-0 rounded-xs", colorClass)}
                style={item.color ? { backgroundColor: item.color } : undefined}
              />
            )}
            {typeof label === "string" ? (
              <Text className="text-xs text-foreground">{label}</Text>
            ) : label != null ? (
              label
            ) : (
              <Text className="text-xs text-foreground">{item.dataKey}</Text>
            )}
          </View>
        );
      })}
    </View>
  );
}
