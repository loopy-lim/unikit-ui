import type { ChartBarRectsProps } from "./types";

export function batchBarPaths({ bars, width, rx, className, fill }: ChartBarRectsProps): string[] | null {
  if (bars.length < 256 || className || !/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(fill ?? "") || !Number.isFinite(width) || width <= 0 || !Number.isFinite(rx) || rx < 0) return null;
  let first = 0;
  let lanes = 1;
  for (let i = 0; i < bars.length; i++) {
    const { x, y, height } = bars[i];
    if (!Number.isFinite(x + width) || !Number.isFinite(y + height) || height < 0 || (i > 0 && x < bars[i - 1].x)) return null;
    while (first < i && bars[first].x + width + 2 <= bars[i].x) first++;
    lanes = Math.max(lanes, i - first + 1);
  }
  if (lanes > bars.length / 2) return null;
  const paths = Array.from({ length: lanes }, () => [] as string[]);
  for (const [i, bar] of bars.entries()) {
    const { x, y, height } = bar;
    if (!height) continue;
    const right = x + width;
    const bottom = y + height;
    const a = Math.min(width / 2, rx);
    const b = Math.min(height / 2, rx);
    const arc = `A${a} ${b} 0 0 1 `;
    const d = a && b
      ? `M${x + a} ${y}H${right - a}${arc}${right} ${y + b}V${bottom - b}${arc}${right - a} ${bottom}H${x + a}${arc}${x} ${bottom - b}V${y + b}${arc}${x + a} ${y}Z`
      : `M${x} ${y}H${right}V${bottom}H${x}Z`;
    paths[i % lanes].push(d);
  }
  return paths.filter(parts => parts.length).map(parts => parts.join(""));
}
