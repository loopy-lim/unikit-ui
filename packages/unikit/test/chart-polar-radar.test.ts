import { describe, expect, test } from "bun:test";
import {
  buildPieArcs,
  buildRadarGeometry,
  nearestRadarIndex,
  pieIndexAtAngle,
  polarToAngle,
  ChartDatum,
} from "../src/components/chart";


describe("극좌표 — polarToAngle·buildPieArcs·pieIndexAtAngle", () => {
  const pieData: ChartDatum[] = [
    { label: "a", value: 60 },
    { label: "b", value: 30 },
    { label: "c", value: 10 },
  ];

  test("polarToAngle — 화면 좌표 도수(0=오른쪽, 90=아래, 180=왼쪽, 270=위)", () => {
    expect(polarToAngle(100, 100, 110, 100)).toBe(0);
    expect(polarToAngle(100, 100, 100, 110)).toBe(90);
    expect(polarToAngle(100, 100, 90, 100)).toBe(180);
    expect(polarToAngle(100, 100, 100, 90)).toBe(270);

    expect(polarToAngle(100, 100, 105, 95)).toBe(315);
  });

  test("buildPieArcs — 위(270°)부터 시계 방향, 분율 합 1, 조각 연속성", () => {
    const arcs = buildPieArcs(pieData, "value", "label", {
      cx: 100, cy: 100, outerRadius: 80,
    });
    expect(arcs).toHaveLength(3);
    expect(arcs[0].startAngle).toBe(270);
    expect(arcs.reduce((sum, arc) => sum + arc.fraction, 0)).toBeCloseTo(1, 9);
    for (let i = 1; i < arcs.length; i++) {
      expect(arcs[i].startAngle).toBeCloseTo(arcs[i - 1].endAngle, 9);
    }

    expect(arcs[0].d).toContain("A80 80 0 1 1");

    expect(arcs[0].d.startsWith("M100 100")).toBe(true);

    const r = 80 / 2;
    const mid = arcs[0];
    const midAngle = ((mid.startAngle + mid.endAngle) / 2) * (Math.PI / 180);
    expect(mid.centroid.x).toBeCloseTo(100 + r * Math.cos(midAngle), 5);
    expect(mid.centroid.y).toBeCloseTo(100 + r * Math.sin(midAngle), 5);
  });

  test("buildPieArcs — 도넛(innerRadius) 경로는 안쪽 호를 되돌아간다", () => {
    const arcs = buildPieArcs(pieData, "value", "label", {
      cx: 100, cy: 100, outerRadius: 80, innerRadius: 30,
    });
    expect(arcs[0].d).toContain("A80 80 0");
    expect(arcs[0].d).toContain("A30 30 0");
    expect(arcs[0].d.startsWith("M100 100")).toBe(false);
  });

  test("buildPieArcs — 단일 100% 조각은 두 반원 호로 퇴화하지 않는다", () => {
    const arcs = buildPieArcs([{ label: "only", value: 100 }], "value", "label", {
      cx: 100, cy: 100, outerRadius: 80,
    });
    expect(arcs).toHaveLength(1);
    expect(arcs[0].fraction).toBeCloseTo(1, 9);
    expect((arcs[0].d.match(/A80 80/g) ?? []).length).toBe(2);
  });

  test("buildPieArcs — 양수가 없으면 빈 배열", () => {
    expect(
      buildPieArcs([{ label: "a", value: 0 }], "value", "label", { cx: 0, cy: 0, outerRadius: 10 }),
    ).toEqual([]);
  });

  test("pieIndexAtAngle — 각도로 조각 인덱스(래핑 포함), 무효 입력 null", () => {
    const values = [60, 30, 10];
    expect(pieIndexAtAngle(270, values)).toBe(0);
    expect(pieIndexAtAngle(0, values)).toBe(0);
    expect(pieIndexAtAngle(200, values)).toBe(1);
    expect(pieIndexAtAngle(265, values)).toBe(2);
    expect(pieIndexAtAngle(90, [])).toBeNull();
    expect(pieIndexAtAngle(90, [0, 0])).toBeNull();
  });
});

describe("방사형 — buildRadarGeometry·nearestRadarIndex", () => {
  const radarData: ChartDatum[] = [
    { axis: "축1", v: 100 },
    { axis: "축2", v: 50 },
    { axis: "축3", v: 25 },
    { axis: "축4", v: 75 },
  ];
  const geometry = buildRadarGeometry(radarData, ["v"], {
    cx: 100, cy: 100, radius: 60, labelKey: "axis",
  });

  test("축 수 = 데이터 행 수, 시작 각도 270°(위), 값 정규화 valueMax", () => {
    expect(geometry.axes).toHaveLength(4);
    expect(geometry.valueMax).toBe(100);
    expect(geometry.axes[0].x).toBeCloseTo(100, 5);
    expect(geometry.axes[0].y).toBeCloseTo(40, 5);
  });

  test("격자 폴리곤 levels(기본 4) 단계 + 시리즈 폴리곤 반경 비례", () => {
    expect(geometry.gridD).toHaveLength(4);

    const point = geometry.seriesPoints.v[1];
    expect(point.x).toBeCloseTo(130, 5);
    expect(point.y).toBeCloseTo(100, 5);
    expect(geometry.seriesD.v).toContain("Z");
  });

  test("축 라벨 앵커 — 오른쪽 축 start, 왼쪽 end, 위/아래 middle", () => {
    expect(geometry.axes[1].labelAnchor).toBe("start");
    expect(geometry.axes[3].labelAnchor).toBe("end");
    expect(geometry.axes[0].labelAnchor).toBe("middle");
    expect(geometry.axes[1].label).toBe("축2");
  });

  test("nearestRadarIndex — 가장 가까운 축으로 반올림, count 0은 null", () => {
    expect(nearestRadarIndex(100, 100, 100, 40, 4)).toBe(0);
    expect(nearestRadarIndex(100, 100, 160, 100, 4)).toBe(1);
    expect(nearestRadarIndex(100, 100, 141.4, 58.6, 4)).toBe(1);
    expect(nearestRadarIndex(100, 100, 100, 160, 4)).toBe(2);
    expect(nearestRadarIndex(100, 100, 100, 100, 0)).toBeNull();
  });
});
