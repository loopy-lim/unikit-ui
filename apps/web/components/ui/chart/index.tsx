// [소비자 사본] packages/unikit/registry/ui/chart.tsx를 apps/web으로 복사한 것
// (shadcn 배포 모델 — chart는 Metro 오염 방지를 위해 패키지 진입점에서 제외되고
// 소비자 앱이 이 파일을 소유한다. registry.json target = components/ui/chart.tsx).
// 조정: cn을 "../lib/utils" 대신 패키지 진입점 export에서 가져온다.
// 아래부터는 원본(사이클 40, T-3a) 머리주석 그대로.
// Chart — shadcn/ui(new-york-v4) chart.tsx 유니버설 포팅 (사이클 40, T-3a).
// 원본: shadcn-ref/ui/chart.tsx — recharts 2.x 기반. ChartContainer가
// ResponsiveContainer으로 recharts 트리를 감쌌고 ChartTooltip/ChartLegend는
// recharts Primitive를 그대로 재수출했다.
//
// 포팅 판단(원본 대비 차이·이유):
// - recharts 제거. ChartContainer(config, children) 시그니처는 유지하되 children은
//   recharts 차트가 아니라 이 파일의 선언형 요소 조합으로 바뀌었다 — 시리즈
//   (ChartBarSeries·ChartLineSeries·ChartAreaSeries), 보조(ChartGrid·ChartXAxis·
//   ChartYAxis), 오버레이(ChartTooltip), 범례(ChartLegend). 스케일·틱 계산을
//   내장하고 형상은 @unikit-bridge/ui/chart 렌더러(ChartSurface·ChartPath·
//   ChartRect·ChartLine·ChartText·ChartCircle)가 그린다(골격 계약 그대로).
// - 색상 전략(확정): 시리즈 기본색은 getChartColor(index, kind)가 리터럴 토큰
//   클래스(fill-chart-1..5 / stroke-chart-1..5 / bg-chart-1..5, 5색 순환)를
//   반환하고 이를 className으로 싣는다. 웹은 소비자 앱 Tailwind v4가 소비자
//   globals.css의 --chart-N 변수(shadcn 차트 표준 토큰 — 값의 소유자는 소비자
//   앱)에서 유틸리티를 생성하고, 네이티브는 uniwind 테마에 --chart-N이 등록돼
//   있으면 적용된다(없으면 폐기 — 렌더러 골격의 "className 원칙, prop 폴백"
//   계약과 동일). config[key].color가 명시 문자열이면 그것이 우선해 fill/stroke
//   prop에 직접 전달된다(#hex·hsl()·var(--chart-2) 모두 웹은 확실히 동작,
//   네이티브는 리터럴 색 확실·var()은 uniwind 의존). config.theme{light,dark}는
//   스킴 조회 계약이 없어 light 값을 쓴다(다크 전환 미지원 — 로드맵).
// - ChartStyle은 원본 시그니처를 유지하되 no-op: CSS 변수 <style> 주입은
//   네이티브에서 불가능하고(RN은 <style>을 렌더할 수 없음) 위 전략은 JS 레벨
//   이라 --color-* 주입이 불필요하다.
// - 접근성: 원본 accessibilityLayer(recharts 옵션) 대신 ChartSurface에 시리즈
//   요약 accessibilityLabel(각 시리즈 라벨·최소~최대·항목 수)을 기본 제공하고
//   컨테이너 accessibilityLabel prop으로 덮어쓴다(설계 확정 사양).
// - 툴팁 상호작용: 웹은 ChartSurface hover(렌더러 onPointMove), 네이티브·웹
//   공통으로 SVG 위 투명 오버레이 Rect 탭(렌더러 onPress — 같은 지점 재탭 시
//   닫기). ChartTooltip은 SVG 밖 absolute 오버레이(pointerEvents 통과)로
//   렌더된다. ChartTooltipContent는 원본 props(indicator·labelFormatter·
//   formatter·nameKey·labelKey 등)를 유지하되 payload·active은 recharts가
//   아니라 context(활성 데이터 행 + 시리즈)에서 얻는다. formatter 시그니처는
//   (value, name) 2인자로 단순화했다.
// - 반응형 크기 미지원: 브리지에 onLayout 계약이 없어 ResponsiveContainer을
//   대체하지 못한다. width/height props(기본 320×200 = 원본 INITIAL_DIMENSION)
//   로 명시 크기를 받는다(원본 initialDimension prop의 대체 API). 원본의
//   data-slot/data-chart 속성·recharts 자손 셀렉터 클래스([&_.recharts-*])는
//   recharts 전용이라 삭제했다.
// - 미지원(recharts 대비, 로드맵): 스택·극좌표·방사형·브러시·줌·참조선·
//   애니메이션·다중 y축·음수 값(y 도메인 0 고정). x 라벨 겹침은 24px당 1라벨
//   스킵으로만 방지한다. 레이아웃 상수(패딩 좌40·우8·상8·하24, 틱 4구간)는
//   고정 — y 틱 라벨이 길면 tickFormat으로 줄인다.
// - 원본 임의값 클래스 정규화: min-w-[8rem]→min-w-32, rounded-[2px]→rounded-xs,
//   border-[1.5px]→border-2(스텝 근사). shadow-xl은 웹 전용(web:)으로 내렸다.
//   dark: 변형은 없다(토큰이 스킴 단일값). 원본 툴팁/범례 인디케이터의
//   [&>svg]:* 자손 셀렉터(아이콘 크기)는 미지원 — icon 크기는 사용처가 지정한다.

export {
  buildChartScale,
  groupStacks,
  computeBarStackOffsets,
  stackedTotalsRange,
  seriesEffectiveRange,
  buildReferenceLine,
  pixelToBandIndex,
  yPixelsToDomain,
  buildSelectionRect,
  type ChartDatum,
  type ChartScale,
  type ChartScaleOptions,
  type ChartStackMember,
  type ReferenceLineGeometry,
} from "./geometry";
export {
  polarToAngle,
  buildPieArcs,
  pieIndexAtAngle,
  buildRadarGeometry,
  nearestRadarIndex,
  type ChartPieArc,
  type RadarAxisPoint,
  type RadarGeometry,
} from "./polar";
export { getChartColor, type ChartConfig, type ChartGestureDriver } from "./context";
export {
  ChartBarSeries,
  ChartLineSeries,
  ChartAreaSeries,
  ChartPieSeries,
  ChartRadialSeries,
  type ChartBarSeriesProps,
  type ChartLineSeriesProps,
  type ChartAreaSeriesProps,
  type ChartPieSeriesProps,
  type ChartRadialSeriesProps,
} from "./series";
export {
  ChartGrid,
  ChartXAxis,
  ChartYAxis,
  ChartReferenceLine,
  ChartBrush,
  ChartZoom,
  type ChartGridProps,
  type ChartXAxisProps,
  type ChartYAxisProps,
  type ChartReferenceLineProps,
  type ChartBrushProps,
  type ChartZoomProps,
} from "./axes";
export {
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartTooltipProps,
  type ChartTooltipFormatter,
  type ChartTooltipLabelFormatter,
  type ChartTooltipContentProps,
  type ChartLegendItem,
  type ChartLegendProps,
  type ChartLegendContentProps,
} from "./tooltip-legend";
export { ChartContainer, ChartStyle, type ChartContainerProps } from "./container";
