// 성능 실험실 — 120Hz(프레임 예산 8.3ms)에서 제스처·스크롤 화면 갱신이 JS 스레드에서
// 벗어나 UI 스레드로 도는지 에뮬레이터(emulator-5554, -vsync-rate 120)에서 재는 화면.
// 각 행은 자동화(input swipe)를 위해 고정 좌표를 쓴다. 측정 절차는
// docs/sdd/113-implementation-evidence.md §3.
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text as RNText,
  View as RNView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Reanimated from "react-native-reanimated";
import { ScrollArea, ScrollBar, Slider } from "@unikit-bridge/ui";
import { Text as UkText } from "@unikit-bridge/ui/primitives";

const STALL_MS = 300;
const STALL_PERIOD_MS = 700;

function useJsStall(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      const end = Date.now() + STALL_MS;
      while (Date.now() < end) {
        // JS 스레드를 고정 시간동안 붙잡는다 — UI 스레드 구동 여부를 가른다.
      }
    }, STALL_PERIOD_MS);
    return () => clearInterval(id);
  }, [enabled]);
}

function NativeTouchRow() {
  const pageX = useRef(new Animated.Value(0)).current;
  const origin = useRef(new Animated.Value(0)).current;
  const translateX = useMemo(() => Animated.subtract(pageX, origin), [pageX, origin]);
  const [moveHandler] = useState(() =>
    Animated.event([{ nativeEvent: { pageX } }], { useNativeDriver: true }),
  );
  return (
    <Animated.View
      testID="perf-native-touch"
      className="rounded-2xl"
      onTouchStart={(event) => origin.setValue(event.nativeEvent.pageX - 32)}
      onTouchMove={moveHandler as never}
      style={[styles.box, { transform: [{ translateX }] }]}
    >
      <RNText style={styles.boxLabel}>A</RNText>
    </Animated.View>
  );
}

function NativeScrollRow() {
  const y = useRef(new Animated.Value(0)).current;
  const [scrollHandler] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true }),
  );
  return (
    <Animated.ScrollView
      testID="perf-native-scroll"
      onScroll={scrollHandler}
      scrollEventThrottle={16}
      style={styles.scroll}
    >
      <Animated.View style={[styles.thumb, { transform: [{ translateY: Animated.multiply(y, -0.2) }] }]} />
      <RNView style={styles.scrollContent} />
    </Animated.ScrollView>
  );
}

function PanResponderRow() {
  const offset = useRef(new Animated.Value(0)).current;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          pan.__origin = event.nativeEvent.pageX;
        },
        onPanResponderMove: (event) => {
          offset.setValue(event.nativeEvent.pageX - pan.__origin - 32);
        },
      }),
    [offset],
  ) as ReturnType<typeof PanResponder.create> & { __origin: number };
  return (
    <RNView style={styles.row} {...pan.panHandlers}>
      <Animated.View testID="perf-pan-responder" style={[styles.box, styles.boxJs, { transform: [{ translateX: offset }] }]}>
        <RNText style={styles.boxLabel}>B</RNText>
      </Animated.View>
    </RNView>
  );
}

function ArrayPathRow() {
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;
  const translateX = useMemo(() => Animated.subtract(a, b), [a, b]);
  const [onStart] = useState(() =>
    Animated.event(
      [{ nativeEvent: { pageX: b, touches: { 0: { pageX: a } } } }],
      { useNativeDriver: true },
    ),
  );
  const [onMove] = useState(() =>
    Animated.event([{ nativeEvent: { pageX: a } }], { useNativeDriver: true }),
  );
  return (
    <Animated.View
      testID="perf-array-path"
      onTouchStart={onStart as never}
      onTouchMove={onMove as never}
      style={[styles.box, styles.boxJs, { transform: [{ translateX }] }]}
    >
      <RNText style={styles.boxLabel}>T</RNText>
    </Animated.View>
  );
}

export default function PerfProbe() {
  const insets = useSafeAreaInsets();
  const [stall, setStall] = useState(false);
  useJsStall(stall);
  return (
    <RNView style={[styles.root, { paddingTop: insets.top }]}>
      <RNView style={styles.toolbar}>
        <RNText
          testID="perf-stall-toggle"
          onPress={() => setStall((prev) => !prev)}
          style={[styles.toggle, stall && styles.toggleOn]}
        >
          {stall ? `JS 멈춤 켬 (${STALL_MS}ms/${STALL_PERIOD_MS}ms)` : "JS 멈춤 끔"}
        </RNText>
      </RNView>
      <RNView style={styles.row}>
        <NativeTouchRow />
      </RNView>
      <PanResponderRow />
      <RNView style={{ height: 100 }}>
        <ArrayPathRow />
      </RNView>
      <RNView testID="perf-vertical-slider" style={{ height: 176, width: 200, paddingLeft: 24 }}>
        <Slider orientation="vertical" defaultValue={[40]} step={0.1} />
      </RNView>
      <RNView style={{ height: 60 }} />
      <MiniSliders />
      <HybridRow />
      <RNView style={{ height: 160 }}>
        <ScrollArea style={{ height: 160 }}>
          <RNView className="gap-2 p-4">
            {Array.from({ length: 30 }, (_, i) => (
              <UkText key={i} className="font-sans text-sm text-foreground">{`옵트인 막대 ${i + 1}`}</UkText>
            ))}
          </RNView>
          <ScrollBar orientation="vertical" />
        </ScrollArea>
      </RNView>
      <RNView style={styles.legend}>
        <RNText style={styles.legendText}>
          A: Animated.event 네이티브 드라이버 · B: PanResponder + setValue(JS)
        </RNText>
      </RNView>
    </RNView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#101014" },
  toolbar: { height: 56, justifyContent: "center", paddingHorizontal: 16 },
  toggle: {
    alignSelf: "flex-start",
    color: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#52525b",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  toggleOn: { backgroundColor: "#346bf1", borderColor: "#346bf1" },
  row: { height: 112, justifyContent: "center", paddingHorizontal: 16 },
  box: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: "#2dd4bf",
    alignItems: "center",
    justifyContent: "center",
  },
  boxJs: { backgroundColor: "#fb7185" },
  boxLabel: { color: "#0a0a0a", fontSize: 20, fontWeight: "700" },
  scroll: { height: 200, marginHorizontal: 16, backgroundColor: "#27272a" },
  scrollContent: { height: 2000 },
  thumb: { position: "absolute", top: 180, left: 0, width: 48, height: 48, borderRadius: 10, backgroundColor: "#fbbf24" },
  legend: { paddingHorizontal: 16 },
  legendText: { color: "#818181", fontSize: 12 },
  miniTrack: { height: 64, marginHorizontal: 24, justifyContent: "center" },
  miniThumb: { position: "absolute", width: 32, height: 32, borderRadius: 16, borderWidth: 1, backgroundColor: "#ffffff", top: 16 },
});

const TRACK_W = 342;

function MiniSlider({ mode, tint }: { mode: "left-a11y" | "left" | "translate" | "translate-a11y"; tint: string }) {
  const [pct, setPct] = useState(40);
  const widthRef = useRef(TRACK_W);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderMove: (event) => {
          const ratio = Math.min(1, Math.max(0, (event.nativeEvent.pageX - 24) / widthRef.current));
          setPct(ratio * 100);
        },
      }),
    [],
  );
  const px = (pct / 100) * widthRef.current;
  const thumbStyle =
    mode.startsWith("left")
      ? [{ left: `${pct}%` }, mode === "left-a11y" ? A11Y : null]
      : [{ left: -16, transform: [{ translateX: px }] }, mode === "translate-a11y" ? A11Y : null];
  return (
    <RNView
      style={styles.miniTrack}
      onLayout={(event) => (widthRef.current = event.nativeEvent.layout.width)}
      {...pan.panHandlers}
    >
      <RNView style={[StyleSheet.absoluteFill, { backgroundColor: "#e4e4e7", borderRadius: 6 }]} />
      <RNView style={[StyleSheet.absoluteFill, { backgroundColor: tint, borderRadius: 6, right: undefined, width: px }]} />
      <RNView
        testID={`perf-mini-${mode}`}
        focusable={mode.endsWith("a11y")}
        accessibilityRole={mode.endsWith("a11y") ? "adjustable" : undefined}
        accessibilityValue={mode.endsWith("a11y") ? { now: Math.round(pct), min: 0, max: 100 } : undefined}
        style={[styles.miniThumb, { borderColor: tint }, ...thumbStyle]}
      />
    </RNView>
  );
}

const A11Y = null;

export function MiniSliders() {
  return (
    <RNView>
      <MiniSlider mode="left-a11y" tint="#18181b" />
      <MiniSlider mode="left" tint="#2dd4bf" />
      <MiniSlider mode="translate" tint="#fb7185" />
      <MiniSlider mode="translate-a11y" tint="#a78bfa" />
    </RNView>
  );
}


function HybridRow() {
  const pageX = useRef(new Animated.Value(0)).current;
  const origin = useRef(new Animated.Value(0)).current;
  const translateX = useMemo(() => Animated.subtract(pageX, origin), [pageX, origin]);
  const [moveHandler] = useState(() =>
    Animated.event([{ nativeEvent: { pageX } }], { useNativeDriver: true }),
  );
  return (
    <ReanimatedAnimatedView
      testID="perf-hybrid"
      onTouchStart={(event) => origin.setValue(event.nativeEvent.pageX - 32)}
      onTouchMove={moveHandler as never}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => true}
      style={[styles.box, styles.boxJs, { transform: [{ translateX }] }]}
    >
      <RNText style={styles.boxLabel}>H</RNText>
    </ReanimatedAnimatedView>
  );
}
type HybridViewProps = Record<string, unknown> & {
  onTouchStart?: (event: { nativeEvent: { pageX: number } }) => void;
};

const ReanimatedAnimatedView = Reanimated.createAnimatedComponent(
  Animated.View as never,
) as unknown as ComponentType<HybridViewProps>;
