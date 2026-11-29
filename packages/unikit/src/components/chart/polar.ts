import type { ChartDatum } from "./geometry";

export function polarToAngle(cx: number, cy: number, x: number, y: number): number {
  const angle = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
  return ((angle % 360) + 360) % 360;
}

function polarPoint(cx: number, cy: number, r: number, degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  return { x: cx + r * Math.cos(radians), y: cy + r * Math.sin(radians) };
}

export type ChartPieArc = {

  index: number;
  label: string;
  value: number;

  fraction: number;
  startAngle: number;
  endAngle: number;

  d: string;
  centroid: { x: number; y: number };
};

export function buildPieArcs(
  data: ChartDatum[],
  dataKey: string,
  labelKey: string,
  options: {
    cx: number;
    cy: number;
    outerRadius: number;
    innerRadius?: number;
    startAngle?: number;
  },
): ChartPieArc[] {
  const { cx, cy, outerRadius } = options;

  const innerRadius = Math.min(
    Math.max(options.innerRadius ?? 0, 0),
    Math.max(outerRadius - 1, 0),
  );
  const startAngle = options.startAngle ?? 270;
  const slices = data
    .map((datum, index) => {
      const raw = datum[dataKey];
      return {
        index,
        label: String(datum[labelKey] ?? ""),

        value: typeof raw === "number" && Number.isFinite(raw) ? raw : 0,
      };
    })
    .filter((slice) => slice.value > 0);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (total <= 0 || outerRadius <= 0) return [];

  const arcs: ChartPieArc[] = [];
  let cursor = startAngle;
  for (const slice of slices) {
    const fraction = slice.value / total;
    const start = cursor;
    const end = start + fraction * 360;
    cursor = end;
    const largeArc = fraction > 0.5 ? 1 : 0;
    const o1 = polarPoint(cx, cy, outerRadius, start);
    const o2 = polarPoint(cx, cy, outerRadius, end);
    let d: string;
    if (fraction >= 0.9999) {

      const oh = polarPoint(cx, cy, outerRadius, start + 180);
      const outerRing = `M${o1.x} ${o1.y} A${outerRadius} ${outerRadius} 0 1 1 ${oh.x} ${oh.y} A${outerRadius} ${outerRadius} 0 1 1 ${o1.x} ${o1.y}`;
      if (innerRadius > 0) {
        const i1 = polarPoint(cx, cy, innerRadius, start);
        const ih = polarPoint(cx, cy, innerRadius, start + 180);
        d = `${outerRing} M${i1.x} ${i1.y} A${innerRadius} ${innerRadius} 0 1 0 ${ih.x} ${ih.y} A${innerRadius} ${innerRadius} 0 1 0 ${i1.x} ${i1.y} Z`;
      } else {

        d = `${outerRing} Z`;
      }
    } else if (innerRadius > 0) {
      const i1 = polarPoint(cx, cy, innerRadius, end);
      const i2 = polarPoint(cx, cy, innerRadius, start);
      d = `M${o1.x} ${o1.y} A${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${o2.x} ${o2.y} L${i1.x} ${i1.y} A${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${i2.x} ${i2.y} Z`;
    } else {
      d = `M${cx} ${cy} L${o1.x} ${o1.y} A${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${o2.x} ${o2.y} Z`;
    }
    const midAngle = (start + end) / 2;
    arcs.push({
      index: slice.index,
      label: slice.label,
      value: slice.value,
      fraction,
      startAngle: start,
      endAngle: end,
      d,
      centroid: polarPoint(cx, cy, innerRadius + (outerRadius - innerRadius) / 2, midAngle),
    });
  }
  return arcs;
}

export function pieIndexAtAngle(
  angle: number,
  values: number[],
  startAngle = 270,
): number | null {
  if (!values.length) return null;

  const weights = values.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const total = weights.reduce((sum, v) => sum + v, 0);
  if (total <= 0) return null;
  const rel = (((angle - startAngle) % 360) + 360) % 360;
  let cursor = 0;
  let lastPositive = -1;
  for (let i = 0; i < weights.length; i++) {
    const sweep = (weights[i] / total) * 360;
    if (sweep > 0) {
      lastPositive = i;
      if (rel < cursor + sweep) return i;
    }
    cursor += sweep;
  }

  return lastPositive >= 0 ? lastPositive : null;
}

export type RadarAxisPoint = {
  index: number;

  x: number;
  y: number;
  labelX: number;
  labelY: number;
  labelAnchor: "start" | "middle" | "end";
  label: string;
};

export type RadarGeometry = {
  cx: number;
  cy: number;
  radius: number;

  valueMax: number;
  axes: RadarAxisPoint[];

  gridD: string[];
  seriesD: Record<string, string>;
  seriesPoints: Record<string, Array<{ x: number; y: number }>>;
};

export function buildRadarGeometry(
  data: ChartDatum[],
  seriesKeys: string[],
  options: {
    cx: number;
    cy: number;
    radius: number;
    labelKey: string;
    levels?: number;
    startAngle?: number;
  },
): RadarGeometry {
  const { cx, cy, radius, labelKey } = options;
  const levels = Math.max(1, options.levels ?? 4);
  const startAngle = options.startAngle ?? 270;
  const count = data.length;
  const angleAt = (index: number) => startAngle + (index * 360) / Math.max(count, 1);
  let valueMax = 0;
  for (const datum of data) {
    for (const key of seriesKeys) {
      const value = datum[key];
      if (typeof value === "number" && Number.isFinite(value) && value > valueMax) {
        valueMax = value;
      }
    }
  }
  if (valueMax <= 0) valueMax = 1;

  const axes: RadarAxisPoint[] = data.map((datum, index) => {
    const angle = angleAt(index);
    const vertex = polarPoint(cx, cy, radius, angle);
    const labelPoint = polarPoint(cx, cy, radius + 14, angle);
    const cos = Math.cos((angle * Math.PI) / 180);
    const labelAnchor = Math.abs(cos) < 0.35 ? "middle" : cos > 0 ? "start" : "end";
    return {
      index,
      x: vertex.x,
      y: vertex.y,
      labelX: labelPoint.x,
      labelY: labelPoint.y + 4,
      labelAnchor,
      label: String(datum[labelKey] ?? ""),
    };
  });

  const gridD: string[] = [];
  if (count > 0) {
    for (let level = 1; level <= levels; level++) {
      const r = (radius * level) / levels;
      const points = data.map((_, index) => polarPoint(cx, cy, r, angleAt(index)));
      gridD.push(points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ") + " Z");
    }
  }

  const seriesD: Record<string, string> = {};
  const seriesPoints: Record<string, Array<{ x: number; y: number }>> = {};
  for (const key of seriesKeys) {
    const points = data.map((datum, index) => {
      const value = datum[key];
      const numeric = typeof value === "number" && Number.isFinite(value) ? value : 0;
      const r = (Math.max(numeric, 0) / valueMax) * radius;
      return polarPoint(cx, cy, r, angleAt(index));
    });
    seriesPoints[key] = points;

    seriesD[key] = points.length
      ? `${points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ")} Z`
      : "";
  }

  return { cx, cy, radius, valueMax, axes, gridD, seriesD, seriesPoints };
}

export function nearestRadarIndex(
  cx: number,
  cy: number,
  x: number,
  y: number,
  count: number,
  startAngle = 270,
): number | null {
  if (count <= 0) return null;
  const rel = (((polarToAngle(cx, cy, x, y) - startAngle) % 360) + 360) % 360;
  return Math.round(rel / (360 / count)) % count;
}
