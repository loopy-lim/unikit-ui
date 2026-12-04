// 성능 실험실 — 120Hz(프레임 예산 8.3ms)에서 제스처·스크롤 화면 갱신이 JS 스레드에서
// 벗어나 UI 스레드로 도는지 에뮬레이터(emulator-5554, -vsync-rate 120)에서 재는 화면.
// 각 행은 자동화(input swipe)를 위해 고정 높이를 쓴다. 측정 절차와 결과는
// docs/sdd/113-implementation-evidence.md §3. 원리 검증 프로브는 /perf-probe.
import { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  Text as RNText,
  View as RNView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, View } from "@unikit-bridge/ui/primitives";
import {
  Button,
  Carousel,
  CarouselContent,
  CarouselItem,
  Drawer,
  DrawerClose,
  DrawerTrigger,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  ScrollArea,
  Slider,
  Toaster,
  toast,
} from "@unikit-bridge/ui";
import {
  ChartBarSeries,
  ChartBrush,
  ChartContainer,
  type ChartConfig,
  type ChartDatum,
} from "../components/ui/chart";
import { chartGestureDriver } from "../components/demo/chart-gesture-driver";

const STALL_MS = 300;
const STALL_PERIOD_MS = 700;

function useJsStall(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      const end = Date.now() + STALL_MS;
      while (Date.now() < end) {
        // JS 스레드를 고정 시간동안 붙잡는다 — 화면 갱신이 JS에 묶였는지를 가른다.
      }
    }, STALL_PERIOD_MS);
    return () => clearInterval(id);
  }, [enabled]);
}

const chartConfig = {
  month: { label: "월" },
  desktop: { label: "데스크톱", color: "#18181b" },
} satisfies ChartConfig;

const makeChartData = (length: number): ChartDatum[] => Array.from({ length }, (_, index) => ({
  month: `${index + 1}월`,
  desktop: 120 + ((index * 37) % 140),
}));

const chartData = makeChartData(12);
const denseChartData = makeChartData(2048);

const scrollRows = Array.from({ length: 40 }, (_, index) => `목록 항목 ${index + 1}`);
const slideColors = ["#2dd4bf", "#fb7185", "#fbbf24", "#a78bfa"];

export default function PerfLab() {
  const insets = useSafeAreaInsets();
  const [dense, setDense] = useState(false);
  const [stall, setStall] = useState(false);
  const [sliderValue, setSliderValue] = useState(40);
  const sliderMoves = useRef(0);
  useJsStall(stall);
  return (
    <RNView style={[styles.root, { paddingTop: insets.top }]}>
      <RNView style={styles.toolbar}>
        <RNText
          testID="perf-stall-toggle"
          onPress={() => setStall((prev) => !stall)}
          style={[styles.toggle, stall && styles.toggleOn]}
        >
          {stall ? `JS 멈춤 켬 ${STALL_MS}/${STALL_PERIOD_MS}ms` : "JS 멈춤 끔"}
        </RNText>
        <RNText testID="perf-chart-size" accessibilityRole="button" onPress={() => setDense(value => !value)} style={styles.toggle}>
          {dense ? "차트 2048행" : "차트 12행"}
        </RNText>
      </RNView>

      <RNView testID="perf-row-slider" style={styles.rowSlider}>
        <Slider
          defaultValue={[40]}
          step={0.1}
          accessibilityLabel="perf 슬라이더"
          onValueChange={([next]) => {
            sliderMoves.current += 1;
            setSliderValue(next ?? 0);
          }}
        />
        <RNText testID="perf-slider-value" style={styles.profiler}>{`값 ${sliderValue.toFixed(1)} · 이동 ${sliderMoves.current}`}</RNText>
      </RNView>

      <RNView style={styles.rowButtons}>
        <Drawer>
          <DrawerTrigger testID="perf-drawer-trigger" className="rounded-md border px-3 py-2">
            <Text>서랍 열기</Text>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>드래그로 닫기</DrawerTitle>
              <DrawerDescription>핸들을 아래로 끌면 닫혀요.</DrawerDescription>
            </DrawerHeader>
            <DrawerFooter>
              <DrawerClose className="gap-2">
                <Text>닫기</Text>
              </DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
        <Button variant="outline" onPress={() => toast("드래그로 닫기", { duration: 60000 })}>
          토스트 띄우기
        </Button>
      </RNView>

      <RNView testID="perf-row-chart" style={styles.rowChart}>
        <ChartContainer key={dense ? "dense" : "small"} config={chartConfig} data={dense ? denseChartData : chartData} width="fluid" height={176} gestureDriver={chartGestureDriver}>
          <ChartBarSeries dataKey="desktop" />
          <ChartBrush />
        </ChartContainer>
      </RNView>

      <RNView testID="perf-row-scroll" style={styles.rowScroll}>
        <ScrollArea style={styles.scrollArea}>
          <View className="gap-2 p-4">
            {scrollRows.map((label) => (
              <Text key={label} className="font-sans text-sm text-foreground">
                {label}
              </Text>
            ))}
          </View>
        </ScrollArea>
      </RNView>

      <RNView testID="perf-row-carousel" style={styles.rowCarousel}>
        <Carousel>
          <CarouselContent>
            {slideColors.map((color, index) => (
              <CarouselItem key={color}>
                <RNView style={[styles.slide, { backgroundColor: color }]}>
                  <RNText style={styles.slideLabel}>{index + 1}</RNText>
                </RNView>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </RNView>

      <Toaster position="top-center" />
    </RNView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#ffffff" },
  toolbar: { height: 56, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
  toggle: {
    color: "#18181b",
    borderWidth: 1,
    borderColor: "#71717b",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  toggleOn: { backgroundColor: "#346bf1", borderColor: "#346bf1", color: "#ffffff" },
  rowSlider: { height: 84, justifyContent: "center", paddingHorizontal: 24 },
  profiler: { height: 14, marginLeft: 24, fontSize: 11, color: "#71717b" },
  rowButtons: { height: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16 },
  rowChart: { height: 184, paddingHorizontal: 24 },
  rowScroll: { height: 220, paddingHorizontal: 24 },
  scrollArea: { height: 220, borderWidth: 1, borderColor: "#71717b", borderRadius: 8 },
  rowCarousel: { height: 150, paddingHorizontal: 16 },
  slide: { height: 120, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  slideLabel: { color: "#0a0a0a", fontSize: 28, fontWeight: "700" },
});
