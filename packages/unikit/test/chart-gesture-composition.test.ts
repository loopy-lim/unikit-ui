import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ChartBarSeries,
  ChartBrush,
  ChartContainer,
  ChartGrid,
  ChartPieSeries,
  ChartRadialSeries,
  ChartReferenceLine,
  ChartXAxis,
  ChartYAxis,
  ChartZoom,
  buildChartScale,
  buildPieArcs,
  buildRadarGeometry,
  buildSelectionRect,
  pieIndexAtAngle,
  pixelToBandIndex,
  yPixelsToDomain,
  type ChartDatum,
  ChartDatum,
} from "../src/components/chart";

const chartData: ChartDatum[] = [
  { month: "1월", desktop: 100, mobile: 60, server: -20 },
  { month: "2월", desktop: 200, mobile: 40, server: -60 },
  { month: "3월", desktop: 300, mobile: 20, server: -10 },
];

const PLOT = { left: 48, top: 8, width: 264, height: 168, bottom: 176, right: 312 };

describe("제스처 도메인 매핑 — pixelToBandIndex·yPixelsToDomain·buildSelectionRect", () => {
  const scale = buildChartScale(chartData, ["desktop"], 320, 200);

  test("pixelToBandIndex — 밴드 중심 인덱스, 플롯 밖 클램프", () => {
    expect(pixelToBandIndex(48 + 44, scale.plotLeft, scale.bandWidth, 3)).toBe(0);
    expect(pixelToBandIndex(48 + 132, scale.plotLeft, scale.bandWidth, 3)).toBe(1);
    expect(pixelToBandIndex(48 + 220, scale.plotLeft, scale.bandWidth, 3)).toBe(2);
    expect(pixelToBandIndex(-50, scale.plotLeft, scale.bandWidth, 3)).toBe(0);
    expect(pixelToBandIndex(9999, scale.plotLeft, scale.bandWidth, 3)).toBe(2);
    expect(pixelToBandIndex(100, 48, 0, 3)).toBe(0);
  });

  test("yPixelsToDomain — 픽셀 y 구간 → 도메인 구간(플롯 밖 클램프)", () => {
    const domain = yPixelsToDomain(scale, PLOT.top, PLOT.bottom);
    expect(domain.max).toBeCloseTo(scale.yMax, 5);
    expect(domain.min).toBeCloseTo(scale.yMin, 5);
    const clamped = yPixelsToDomain(scale, -999, PLOT.top);
    expect(clamped.min).toBeCloseTo(scale.yMax, 5);
    expect(clamped.max).toBeCloseTo(scale.yMax, 5);
  });

  test("buildSelectionRect — band(브러시)는 플롯 전체 높이, rect(줌)는 양축 클램프", () => {
    const band = buildSelectionRect({ x: 0, y: 0 }, { x: 100, y: 50 }, scale, "band");
    expect(band.x).toBe(PLOT.left);
    expect(band.y).toBe(PLOT.top);
    expect(band.height).toBe(PLOT.height);
    expect(band.width).toBe(100 - PLOT.left);

    const rect = buildSelectionRect({ x: 0, y: -50 }, { x: 400, y: 500 }, scale, "rect");
    expect(rect.x).toBe(PLOT.left);
    expect(rect.y).toBe(PLOT.top);
    expect(rect.width).toBe(PLOT.width);
    expect(rect.height).toBe(PLOT.height);
  });
});

describe("chart 컴포지션 스모크(웹 정적 렌더)", () => {
  const config = {
    month: { label: "월" },
    desktop: { label: "데스크톱" },
    mobile: { label: "모바일" },
    value: { label: "값" },
    v: { label: "시리즈" },
  };

  test("스택 막대 + 이중 y축 + 참조선 — 분류·축 패딩·점선·라벨", () => {
    const markup = renderToStaticMarkup(
      createElement(
        ChartContainer,
        { config, data: chartData },
        createElement(ChartGrid),
        createElement(ChartXAxis),
        createElement(ChartYAxis),
        createElement(ChartYAxis, { yAxisId: "right", orientation: "right" }),
        createElement(ChartReferenceLine, { y: 200, label: "목표" }),
        createElement(ChartBarSeries, { dataKey: "desktop", stackId: "s" }),
        createElement(ChartBarSeries, { dataKey: "mobile", stackId: "s" }),
      ),
    );

    expect(markup).toContain('stroke-dasharray="4 4"');
    expect(markup).toContain("목표");

    expect((markup.match(/<rect/g) ?? []).length).toBe(7);

    expect(markup).toContain('text-anchor="start"');
  });

  test("파이 시리즈 — 조각 3개 경로 + 백분율 라벨 + 캡처 Rect", () => {
    const pieData: ChartDatum[] = [
      { name: "a", value: 60 },
      { name: "b", value: 30 },
      { name: "c", value: 10 },
    ];
    const markup = renderToStaticMarkup(
      createElement(
        ChartContainer,
        { config, data: pieData, xKey: "name" },
        createElement(ChartPieSeries, { dataKey: "value", label: true }),
      ),
    );
    expect((markup.match(/<path/g) ?? []).length).toBe(3);
    expect(markup).toContain("60%");
    expect(markup).toContain("30%");
    expect((markup.match(/<rect/g) ?? []).length).toBe(1);
  });

  test("레이더 시리즈 — 격자 4 + 축 4 + 라벨 + 시리즈 폴리곤", () => {
    const radarData: ChartDatum[] = [
      { axis: "축1", v: 100 },
      { axis: "축2", v: 50 },
      { axis: "축3", v: 25 },
      { axis: "축4", v: 75 },
    ];
    const markup = renderToStaticMarkup(
      createElement(
        ChartContainer,
        { config, data: radarData, xKey: "axis" },
        createElement(ChartRadialSeries, { dataKey: "v" }),
      ),
    );

    expect((markup.match(/<path/g) ?? []).length).toBe(6);
    expect((markup.match(/<line/g) ?? []).length).toBe(4);
    expect(markup).toContain("축1");
  });

  test("선택 드라이버는 기존 SVG 순서와 브러시·줌의 외관을 유지해요", () => {
    const markup = renderToStaticMarkup(createElement(ChartContainer, {
      config, data: chartData, gestureDriver: {
        Surface: ({ plot, zoom, children }) => createElement("div", { "data-test-plot": `${plot.plotLeft},${plot.plotWidth},${zoom}` }, children),
        Selection: ({ className, fill, rx }) => createElement("rect", { className, fill, rx }),
      },
    }, createElement(ChartBrush, { fill: "tomato" }), createElement(ChartZoom, { fill: "lime" })));
    expect(markup).toContain('data-test-plot="48,264,true"');
    expect(markup).toMatch(/<svg[^>]*>.*<rect class="fill-muted\/30" fill="tomato".*<rect class="fill-primary\/10 stroke-primary" fill="lime" rx="2".*<\/svg>/);
  });

  test("브러시·줌 구성 — 캡처 Rect가 제거되고(램퍼가 탭 인계) 제스처 핸들러가 붙는다", () => {
    const markup = renderToStaticMarkup(
      createElement(
        ChartContainer,
        { config, data: chartData },
        createElement(ChartGrid),
        createElement(ChartXAxis),
        createElement(ChartYAxis),
        createElement(ChartBarSeries, { dataKey: "desktop" }),
        createElement(ChartBrush),
        createElement(ChartZoom),
      ),
    );

    expect(markup).toContain("touch-none");
    expect(markup).toContain("cursor-crosshair");
    expect(markup).not.toContain('fill="transparent"');

    expect(markup).not.toContain("초기화");
  });
});

function seriesBarRects(markup: string) {
  return [...markup.matchAll(/<rect\b[^>]*>/g)]
    .filter((match) => match[0].includes('rx="4"'))
    .map((match) => {
      const attrs = match[0];
      const attr = (name: string) =>
        Number(attrs.match(new RegExp(`\\b${name}="([^"]+)"`))?.[1]);
      return { x: attr("x"), y: attr("y"), height: attr("height") };
    });
}

describe("리뷰 수정 회귀 — 비스택 음수 막대·비정상값·빈 데이터", () => {
  test("비스택 음수 막대 — 높이 0이 아니라 0 기준선 아래로 뻗는다", () => {
    const data: ChartDatum[] = [
      { month: "1월", v: -100 },
      { month: "2월", v: 50 },
    ];
    const scale = buildChartScale(data, ["v"], 320, 200);
    const zeroY = scale.yAt(0);
    const plotBottom = scale.plotTop + scale.plotHeight;
    const markup = renderToStaticMarkup(
      createElement(
        ChartContainer,
        { config: { month: { label: "월" }, v: { label: "값" } }, data },
        createElement(ChartBarSeries, { dataKey: "v" }),
      ),
    );
    const bars = seriesBarRects(markup);
    expect(bars).toHaveLength(2);
    const [negative, positive] = bars[0].x < bars[1].x ? bars : [bars[1], bars[0]];

    expect(negative.y).toBeCloseTo(zeroY, 6);
    expect(negative.height).toBeCloseTo(plotBottom - zeroY, 6);
    expect(negative.height).toBeGreaterThan(0);

    expect(positive.y).toBeCloseTo(scale.yAt(50), 6);
    expect(positive.y + positive.height).toBeCloseTo(zeroY, 6);
  });

  test("비스택 막대 — NaN·Infinity 값 행은 렌더에서 건너뛴다", () => {
    const data: ChartDatum[] = [
      { month: "1월", v: NaN },
      { month: "2월", v: 50 },
      { month: "3월", v: Infinity },
    ];
    const markup = renderToStaticMarkup(
      createElement(
        ChartContainer,
        { config: { month: { label: "월" }, v: { label: "값" } }, data },
        createElement(ChartBarSeries, { dataKey: "v" }),
      ),
    );
    const bars = seriesBarRects(markup);
    expect(bars).toHaveLength(1);
    for (const bar of bars) {
      expect(Number.isFinite(bar.y)).toBe(true);
      expect(Number.isFinite(bar.height)).toBe(true);
    }
  });

  test("buildPieArcs — NaN·±Infinity·음수 값은 조각이 되지 않는다", () => {
    const arcs = buildPieArcs(
      [
        { label: "inf", value: Infinity },
        { label: "nan", value: NaN },
        { label: "neg", value: -40 },
        { label: "ok", value: 60 },
      ],
      "value",
      "label",
      { cx: 100, cy: 100, outerRadius: 80 },
    );
    expect(arcs).toHaveLength(1);
    expect(arcs[0].index).toBe(3);
    expect(arcs[0].label).toBe("ok");
    expect(arcs[0].fraction).toBeCloseTo(1, 9);
    expect(arcs[0].d).not.toContain("NaN");
    expect(arcs[0].d).not.toContain("Infinity");
  });

  test("buildPieArcs — innerRadius ≥ outerRadius는 링 반전 없이 클램프된다", () => {
    const pieData: ChartDatum[] = [
      { label: "a", value: 60 },
      { label: "b", value: 30 },
      { label: "c", value: 10 },
    ];
    const arcs = buildPieArcs(pieData, "value", "label", {
      cx: 100,
      cy: 100,
      outerRadius: 40,
      innerRadius: 80,
    });
    expect(arcs).toHaveLength(3);
    for (const arc of arcs) {
      const radii = [...arc.d.matchAll(/A(\d+(?:\.\d+)?) /g)].map((m) => Number(m[1]));
      expect(radii.length).toBeGreaterThan(0);
      for (const radius of radii) {
        expect(radius).toBeLessThanOrEqual(40);
      }

      expect(arc.d).toContain("A39 39 0");
    }
  });

  test("buildPieArcs — 전체 원 파이 경로에서 중심 M 중복이 없다", () => {
    const arcs = buildPieArcs([{ label: "only", value: 100 }], "value", "label", {
      cx: 100,
      cy: 100,
      outerRadius: 80,
    });
    expect(arcs[0].d.startsWith("M100 100")).toBe(false);
    expect((arcs[0].d.match(/M/g) ?? []).length).toBe(1);
  });

  test("pieIndexAtAngle — 음수·NaN 항목은 스윕 커서를 오염시키지 않는다", () => {

    expect(pieIndexAtAngle(270, [60, -30, 10])).toBe(0);
    expect(pieIndexAtAngle(310, [60, -30, 10])).toBe(0);
    expect(pieIndexAtAngle(230, [60, -30, 10])).toBe(2);

    expect(pieIndexAtAngle(270, [NaN, 60, 10])).toBe(1);
    expect(pieIndexAtAngle(210, [NaN, 60, 10])).toBe(1);
    expect(pieIndexAtAngle(250, [NaN, 60, 10])).toBe(2);

    expect(pieIndexAtAngle(90, [0, -5, NaN])).toBeNull();
  });

  test("buildRadarGeometry — 빈 데이터는 격자 없음·빈 시리즈 경로", () => {
    const geometry = buildRadarGeometry([], ["v"], {
      cx: 100,
      cy: 100,
      radius: 60,
      labelKey: "axis",
    });
    expect(geometry.axes).toEqual([]);
    expect(geometry.gridD).toEqual([]);
    expect(geometry.seriesD.v).toBe("");
    expect(geometry.seriesPoints.v).toEqual([]);
  });

  test("빈 데이터 레이더 컨테이너 — 격자·시리즈 path가 렌더되지 않는다", () => {
    const markup = renderToStaticMarkup(
      createElement(
        ChartContainer,
        {
          config: { axis: { label: "축" }, v: { label: "시리즈" } },
          data: [],
          xKey: "axis",
        },
        createElement(ChartRadialSeries, { dataKey: "v" }),
      ),
    );
    expect(markup).not.toContain("<path");
  });
});
