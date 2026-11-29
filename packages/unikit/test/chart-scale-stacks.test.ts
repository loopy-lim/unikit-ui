import { describe, expect, test } from "bun:test";
import {
  buildChartScale,
  buildReferenceLine,
  computeBarStackOffsets,
  groupStacks,
  seriesEffectiveRange,
  stackedTotalsRange,
  ChartDatum,
} from "../src/components/chart";

const chartData: ChartDatum[] = [
  { month: "1월", desktop: 100, mobile: 60, server: -20 },
  { month: "2월", desktop: 200, mobile: 40, server: -60 },
  { month: "3월", desktop: 300, mobile: 20, server: -10 },
];

const PLOT = { left: 48, top: 8, width: 264, height: 168, bottom: 176, right: 312 };

describe("buildChartScale — 옵션 확장(우측 축 패딩·y 도메인 줌·실효 범위)", () => {
  test("옵션 미지정 시 기존 계약 유지(0 기준 nice 틱 4구간)", () => {
    const scale = buildChartScale(chartData, ["desktop"], 320, 200);
    expect(scale.plotLeft).toBe(PLOT.left);
    expect(scale.plotWidth).toBe(PLOT.width);
    expect(scale.yMin).toBe(0);
    expect(scale.yMax).toBe(400);
    expect(scale.ticksY).toEqual([0, 100, 200, 300, 400]);
  });

  test("padding 오버라이드 — 우측 y축 라벨 여유(8→48)만 플롯 폭이 줄어든다", () => {
    const scale = buildChartScale(chartData, ["desktop"], 320, 200, {
      padding: { right: 48 },
    });
    expect(scale.plotLeft).toBe(PLOT.left);
    expect(scale.plotWidth).toBe(320 - 48 - 48);
  });

  test("yDomain 오버라이드 — 줌 확정 구간을 그대로 도메인으로 쓰고 틱은 내부 nice 간격", () => {
    const scale = buildChartScale(chartData, ["desktop"], 320, 200, {
      yDomain: { min: 100, max: 300 },
    });
    expect(scale.yMin).toBe(100);
    expect(scale.yMax).toBe(300);
    expect(scale.ticksY).toEqual([100, 150, 200, 250, 300]);
    expect(scale.yAt(100)).toBeCloseTo(PLOT.bottom, 5);
    expect(scale.yAt(300)).toBeCloseTo(PLOT.top, 5);
  });

  test("yDomain ulp 수준 폭 — 틱이 유계하게 계산된다(무한 루프 회귀, 리뷰 후속)", () => {

    const base = 1.6e12;
    const scale = buildChartScale([{ x: "a", desktop: base }], ["desktop"], 320, 200, {
      yDomain: { min: base, max: base + 1e-7 },
    });
    expect(scale.ticksY.length).toBeLessThanOrEqual(65);
    for (const tick of scale.ticksY) expect(Number.isFinite(tick)).toBe(true);
  });

  test("yDomain 역순/비정상 구간은 폴백 도메인으로 정규화된다", () => {
    const scale = buildChartScale(chartData, ["desktop"], 320, 200, {
      yDomain: { min: 300, max: 100 },
    });
    expect(scale.yMax).toBeGreaterThan(scale.yMin);
  });

  test("스팬 오버플로 극단값 — RangeError 없이 폴백 도메인으로 내려간다(리뷰 후속)", () => {

    const negative = buildChartScale(
      [
        { x: "a", desktop: -1e308 },
        { x: "b", desktop: 1e308 },
      ],
      ["desktop"],
      320,
      200,
    );
    expect(Number.isFinite(negative.yMin)).toBe(true);
    expect(Number.isFinite(negative.yMax)).toBe(true);
    expect(negative.ticksY.every(Number.isFinite)).toBe(true);

    const positive = buildChartScale([{ x: "a", desktop: 9e307 }], ["desktop"], 320, 200);
    expect(Number.isFinite(positive.yMax)).toBe(true);
    expect(positive.ticksY.every(Number.isFinite)).toBe(true);
  });

  test("range 오버라이드 — 스택 누적 합계를 실효 최댓값으로 반영한다", () => {
    const plain = buildChartScale(chartData, ["desktop"], 320, 200);
    const stacked = buildChartScale(chartData, ["desktop"], 320, 200, {
      range: { min: 0, max: 500 },
    });
    expect(stacked.yMax).toBeGreaterThan(plain.yMax);
    expect(stacked.yMax).toBe(800);
  });

  test("yValueAt — yAt의 역매핑(줌 y 도메인 확정용)", () => {
    const scale = buildChartScale(chartData, ["desktop"], 320, 200);
    expect(scale.yValueAt(PLOT.bottom)).toBeCloseTo(scale.yMin, 5);
    expect(scale.yValueAt(PLOT.top)).toBeCloseTo(scale.yMax, 5);
    for (const value of [0, 137, 289, 400]) {
      expect(scale.yValueAt(scale.yAt(value))).toBeCloseTo(value, 5);
    }
  });
});

describe("스택 누적 — groupStacks·computeBarStackOffsets·범위", () => {
  const stackData: ChartDatum[] = [
    { label: "a", x: 10, y: 5 },
    { label: "b", x: 20, y: -5 },
    { label: "c", x: null, y: 5 },
  ];
  const members = [
    { dataKey: "x", stackId: "s" },
    { dataKey: "y", stackId: "s" },
  ];

  test("groupStacks — stackId별 등장 순서 보존 그룹화", () => {
    const groups = groupStacks([
      { dataKey: "a", stackId: "1" },
      { dataKey: "b", stackId: "2" },
      { dataKey: "c", stackId: "1" },
    ]);
    expect([...groups.keys()]).toEqual(["1", "2"]);
    expect(groups.get("1")).toEqual(["a", "c"]);
    expect(groups.get("2")).toEqual(["b"]);
  });

  test("computeBarStackOffsets — 양수는 위로, 음수는 아래로, 값 없는 행은 null", () => {
    const offsets = computeBarStackOffsets(stackData, members);
    expect(offsets.x).toEqual([
      { base: 0, value: 10 },
      { base: 0, value: 20 },
      null,
    ]);

    expect(offsets.y).toEqual([
      { base: 10, value: 5 },
      { base: 0, value: -5 },
      { base: 0, value: 5 },
    ]);
  });

  test("computeBarStackOffsets — 서로 다른 stackId는 따로 쌓인다", () => {
    const offsets = computeBarStackOffsets(stackData, [
      { dataKey: "x", stackId: "s1" },
      { dataKey: "y", stackId: "s2" },
    ]);
    expect(offsets.y[0]).toEqual({ base: 0, value: 5 });
  });

  test("stackedTotalsRange — 그룹별 양수 합 최대/음수 합 최소", () => {
    const range = stackedTotalsRange(
      stackData,
      new Map([["s", ["x", "y"]]]),
    );
    expect(range.max).toBe(20);
    expect(range.min).toBe(-5);
  });

  test("seriesEffectiveRange — 비스택 원값과 스택 누적 합계를 결합", () => {
    const range = seriesEffectiveRange(chartData, [
      { dataKey: "desktop", stackId: "s" },
      { dataKey: "mobile", stackId: "s" },
      { dataKey: "server" },
    ]);
    expect(range.max).toBe(320);
    expect(range.min).toBe(-60);
  });
});

describe("buildReferenceLine — 참조선 위치", () => {
  const scale = buildChartScale(chartData, ["desktop"], 320, 200);

  test("x(범주) — 세로선이 해당 밴드 중심에, 라벨 기본 end(위)", () => {
    const geometry = buildReferenceLine({
      axis: "x",
      value: "2월",
      scale,
      data: chartData,
      xKey: "month",
    });
    expect(geometry).not.toBeNull();
    const x = scale.xAt(1);
    expect(geometry?.x1).toBe(x);
    expect(geometry?.x2).toBe(x);
    expect(geometry?.y1).toBe(PLOT.top);
    expect(geometry?.y2).toBe(PLOT.bottom);
    expect(geometry?.labelY).toBe(PLOT.top + 12);
    expect(geometry?.labelAnchor).toBe("start");
  });

  test("x(범주) — 데이터에 없는 값은 null", () => {
    expect(
      buildReferenceLine({ axis: "x", value: "없는달", scale, data: chartData, xKey: "month" }),
    ).toBeNull();
  });

  test("y(수치) — 가로선이 값 위치에, 라벨 위치 start/middle/end", () => {
    const geometry = buildReferenceLine({
      axis: "y",
      value: 200,
      scale,
      data: chartData,
      xKey: "month",
    });
    expect(geometry?.y1).toBe(scale.yAt(200));
    expect(geometry?.x1).toBe(PLOT.left);
    expect(geometry?.x2).toBe(PLOT.right);

    expect(geometry?.labelX).toBe(PLOT.right - 4);
    expect(geometry?.labelAnchor).toBe("end");
    expect(geometry?.labelY).toBe(scale.yAt(200) - 6);

    const start = buildReferenceLine({
      axis: "y", value: 200, scale, data: chartData, xKey: "month", labelPosition: "start",
    });
    expect(start?.labelX).toBe(PLOT.left + 4);
    expect(start?.labelAnchor).toBe("start");

    const middle = buildReferenceLine({
      axis: "y", value: 200, scale, data: chartData, xKey: "month", labelPosition: "middle",
    });
    expect(middle?.labelX).toBe((PLOT.left + PLOT.right) / 2);
    expect(middle?.labelAnchor).toBe("middle");
  });
});
