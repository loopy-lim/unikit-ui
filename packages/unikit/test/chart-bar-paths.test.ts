import { expect, test } from "bun:test";
import { batchBarPaths } from "../src/chart/bar-paths";

const bars = Array.from({ length: 300 }, (_, index) => ({ index, x: index / 2, y: -2, height: index === 3 ? 0 : 8 }));
const props = { bars, width: 2, rx: 4, fill: "#18181b" };

test("밀집 막대는 각 행의 위치·타원 반경을 유지하고 겹치지 않는 막대만 같은 경로에 담는다", () => {
  const paths = batchBarPaths(props)!;
  expect(paths.length).toBe(8);
  const starts = paths.flatMap(path => {
    const positions = [...path.matchAll(/M([\d.]+) -2/g)].map(m => Number(m[1]) - 1);
    expect(positions.every((x, i) => !i || x >= positions[i - 1] + 4)).toBe(true);
    return positions;
  });
  expect(starts.sort((a, b) => a - b)).toEqual(bars.filter(b => b.height).map(b => b.x));
  expect(paths[0]).toContain("A1 4 0 0 1");
  expect(batchBarPaths({ ...props, rx: 0 })![0]).toStartWith("M0 -2H2V6H0Z");
});

test("투명도·스타일·작은 시리즈 및 비정상 좌표는 원래 Rect 렌더러에 맡긴다", () => {
  for (const overrides of [{ fill: "#0008" }, { fill: "url(#gradient)" }, { className: "opacity-50" }, { bars: bars.slice(0, 12) }, { rx: Infinity }, { bars: [...bars, { ...bars[0], x: NaN }] }]) {
    expect(batchBarPaths({ ...props, ...overrides })).toBeNull();
  }
});
