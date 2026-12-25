// UniKit UI 소비자 사본 — packages/unikit/registry/ui/chart.tsx에서 재생성.
// shadcn 배포 모델: 이 파일의 소유권은 소비자 앱(apps/expo)에 있어요.
// 본문은 registry와 동일하고 cn import만 @unikit-bridge/ui 기준이에요.
// Chart — shadcn/ui（new-york-v4） chart.tsx 유니버설 포팅 （사이클 40, T-3a）.
// 원본: shadcn-ref/ui/chart.tsx — recharts 2.x 기반. ChartContainer가
// ResponsiveContainer으로 recharts 트리를 감쌌고 ChartTooltip/ChartLegend는
// recharts Primitive를 그대로 재수출했다.
//
// 포팅 판단（원본 대비 차이이유）:
// - recharts 제거. ChartContainer（config, children） 시그니처는 유지하되 children은
//   recharts 차트가 아니라 이 파일의 선언형 요소 조합으로 바뀌었다 — 시리즈
//   （ChartBarSeriesChartLineSeriesChartAreaSeriesChartPieSeries
//   ChartRadialSeries）, 보조（ChartGridChartXAxisChartYAxis
//   ChartReferenceLine）, 오버레이（ChartTooltip）, 범례（ChartLegend）, 제스처
//   （ChartBrushChartZoom）. 스케일틱 계산을 내장하고 형상은
//   @unikit-bridge/ui/chart 렌더러（ChartSurfaceChartPathChartRectChartLine
//   ChartTextChartCircle）가 그린다（골격 계약 그대로 — 극좌표·방사형도 새
//   프리미티브 없이 계산된 d 문자열의 ChartPath로 표현한다）.
// - 색상 전략（확정）: 시리즈 기본색은 getChartColor（index, kind）가 리터럴 토큰
//   클래스（fill-chart-1..5 / stroke-chart-1..5 / bg-chart-1..5, 5색 순환）를
//   반환하고 이를 className으로 싣는다. 웹은 소비자 앱 Tailwind v4가 소비자
//   globals.css의 --chart-N 변수（shadcn 차트 표준 토큰 — 값의 소유자는 소비자
//   앱）에서 유틸리티를 생성하고, 네이티브는 uniwind 테마에 --chart-N이 등록돼
//   있으면 적용된다（없으면 폐기 — 렌더러 골격의 "className 원칙, prop 폴백"
//   계약과 동일）. config［key］.color가 명시 문자열이면 그것이 우선해 fill/stroke
//   prop에 직접 전달된다（#hexhsl（）var（--chart-2） 모두 웹은 확실히 동작,
//   네이티브는 리터럴 색 확실var（）은 uniwind 의존）. config.theme{light,dark}는
//   컨테이너의 useColorScheme（） 조회로 활성 스킴 값을 전환해 쓴다（다크 전환
//   지원 — 사이클 90 브리지 스킴 계약）. 파이 슬라이스는 슬라이스 라벨（x 값
//   문자열）을 config 키로 조회하고, 없으면 슬라이스 순번 토큰 클래스를 쓴다.
// - ChartStyle은 원본 시그니처를 유지하되 no-op: CSS 변수 <style> 주입은
//   네이티브에서 불가능하고（RN은 <style>을 렌더할 수 없음） 위 전략은 JS 레벨
//   이라 --color-* 주입이 불필요하다.
// - 접근성: 원본 accessibilityLayer（recharts 옵션） 대신 ChartSurface에 시리즈
//   요약 accessibilityLabel（각 시리즈 라벨최소~최대항목 수）을 기본 제공하고
//   컨테이너 accessibilityLabel prop으로 덮어쓴다（설계 확정 사양）. 브러시·줌의
//   초기화 칩·더블탭은 포인터 조작 계열이라 스크린리더 경로는 이 요약 라벨이
//   담당한다（한계 — 칩에 별도 역할 부여는 로드맵）.
// - 툴팁 상호작용: 웹은 ChartSurface hover（렌더러 onPointMove）, 네이티브웹
//   공통으로 SVG 위 투명 오버레이 Rect 탭（렌더러 onPress — 같은 지점 재탭 시
//   닫기）. ChartTooltip은 SVG 밖 absolute 오버레이（pointerEvents 통과）로
//   렌더된다. ChartTooltipContent는 원본 props（indicatorlabelFormatter
//   formatternameKeylabelKey 등）를 유지하되 payloadactive은 recharts가
//   아니라 context（활성 데이터 행 + 시리즈）에서 얻는다. formatter 시그니처는
//   （value, name） 2인자로 단순화했다. 카드 폭은 onLayout 실측값으로 뷰포트
//   클램프한다（첫 측정 전만 min-w-32=128px 추정）.
// - 반응형 크기: 브리지 onLayout 계약（사이클 90 — 웹 ResizeObserver·네이티브
//   RN onLayout）으로 width="fluid"（컨테이너 폭 추종）와 height="fluid"（컨테이너
//   높이 추종 — 캔버스 래퍼 flex-1）를 지원한다. 뷰포트 비례 높이는 BridgeStyle
//   퍼센트 계약（width/height "N%" 문자열, 기준 부모 박스 — vh/vw는 RN 교집합
//   밖）로 소비자가 style={{height:"50%"}} 등을 주고 height="fluid"를 함께 쓰는
//   조합이다. 첫 측정 전엔 기본 320×200（원본 INITIAL_DIMENSION）으로 렌더해
//   전환한다. 원본의 data-slot/data-chart 속성recharts 자손 셀렉터 클래스
//   （［&_.recharts-*］）는 recharts 전용이라 삭제했다.
// - 참조선（ChartReferenceLine）: recharts ReferenceLine 대응 — x（범주 문자열,
//   세로선） 또는 y（수치, 가로선） 값에 점선（기본 "4 4"）과 라벨을 그린다.
//   네이밍은 원본 명칭을 유지했다（Chart 접두만 추가）.
// - 스택 막대: ChartBarSeries stackId — 같은 stackId끼리 양수는 0 위로음수는
//   0 아래로 누적한다（recharts stackOffset="none" 관습）. 축 스케일 도메인은
//   스택 그룹별 양/음 누적 합계로 확장된다. 툴팁툴팁 payload범례는 스택 멤버
//   각각을 그대로 나열한다（원본과 동일）. 라인/면 시리즈의 stackId는 미지원
//   （로드맵）.
// - 다중 y축: 시리즈 yAxisId（기본 축 id "left"） + ChartYAxis yAxisId·
//   orientation（"left"|"right"）. 축별 도메인틱 스케일을 독립 계산하고 우측
//   축이 구성되면 플롯 우측 패딩이 8→48로 늘어난다（ 좌측 라벨 여유와 대칭 —
//   고정 상수 CHART_PADDING_AXIS）. recharts 기본 축 id 0 대신 "left"를 쓴 건
//   이 카탈로그의 문자열 id 관행（토글 그룹 value 등）과의 정합이다.
// - 극좌표（ChartPieSeries）: dataKey 1개가 전체 행을 슬라이스로 소비한다（원본
//   Pie/PieChart를 시리즈 1개로 접은 네이밍）. innerRadius로 도넛. 중심각 시작은
//   화면 좌표 270°（위）부터 시계 방향（recharts startAngle 90과 같은 위상）.
//   hover탭 판정은 각도 기반（pieIndexAtAngle）으로 전환한다.
// - 방사형（ChartRadialSeries + 컨테이너 렌더 폴리곤 격자）: recharts
//   RadarChart/PolarGrid/Radar를 시리즈 컴포넌트 1개로 접었다 — 격자·축은
//   데이터 방향（행 수 = 축 수）이라 컨테이너가 한 번만 그린다. 값 반경은 전
//   시리즈 최댓값 기준 정규화. hover탭 판정은 축(스포크) 각도 기반
//   （nearestRadarIndex）. 파이와 레이더의 동시 구성은 미지원（파이가 우선）.
// - 브러시·줌（ChartBrushChartZoom）: 브리지 useDrag（웹 Pointer Events·
//   네이티브 PanResponder 동일 계약）로 플롯 위 드래그를 받는다. ChartBrush는
//   가로 밴드 선택 → x 도메인 윈도우（전체 데이터 인덱스 구간）, ChartZoom은
//   사각형 선택 → x 윈도우 + 기본(좌측) 축 y 도메인. 확정 후 상단 우측 "초기화"
//   칩 또는 더블탭으로 해제한다. 제스처가 구성된 경우에만 캔버스 래퍼가
//   dragHandlers를 받고（탭 판정도 래퍼가 인계 — 투명 Rect 탭은 제거）, 미구성
//   시 기존 hover탭 동작이 그대로 유지된다（비파괴）. 웹 휠 줌은 브리지 ViewProps에
//   휠 계약이 없어 미지원（로드맵）.
// - 미지원（recharts 대비, 로드맵）: 애니메이션, 라인/면 스택, 휠 줌. 음수 값은
//   지원한다（y 도메인 자동 확장）. x 라벨 겹침은 24px당 1라벨 스킵으로만 방지한다.
//   레이아웃 상수（패딩 좌48우8상8하24 — 우측 축 구성 시 우48, 틱 4구간）는
//   고정 — 좌 패딩은 "20,000"급 6자 라벨이 plotLeft-8 앵커에서 캔버스 밖으로
//   새지 않도록 40→48로 올렸다（2026-11-12 블록 검증）. 그보다 길면
//   tickFormat으로 줄인다.
// - 원본 임의값 클래스 정규화: min-w-［8rem］→min-w-32, rounded-［2px］→rounded-xs,
//   border-［1.5px］→border-2（스텝 근사）. shadow-xl은 웹 전용（web:）으로 내렸다.
//   dark: 변형은 없다（토큰이 스킴 단일값）. 원본 툴팁/범례 인디케이터의
//   ［&>svg］:* 자손 셀렉터（아이콘 크기）는 미지원 — icon 크기는 사용처가 지정한다.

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
