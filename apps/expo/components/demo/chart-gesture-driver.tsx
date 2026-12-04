import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, type ComponentProps } from "react";
import { Platform, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedProps, useSharedValue, type SharedValue } from "react-native-reanimated";
import { Rect } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { buildSelectionRect, type ChartGestureDriver } from "../ui/chart";

type Point = { x: number; y: number };
type Box = ReturnType<typeof buildSelectionRect>;
const empty = { x: 0, y: 0, width: 0, height: 0 };
const SelectionBox = createContext<SharedValue<Box> | null>(null);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

function Selection({ className, fill, rx }: ComponentProps<ChartGestureDriver["Selection"]>) {
  const box = useContext(SelectionBox)!;
  const animatedProps = useAnimatedProps(() => ({ ...box.value }));
  return <AnimatedRect {...{ className }} fill={fill} rx={rx} animatedProps={animatedProps} />;
}

function Surface({ children, plot, zoom, finish }: ComponentProps<ChartGestureDriver["Surface"]>) {
  const start = useSharedValue<(Point & { id: number }) | null>(null);
  const release = useSharedValue<(Point & { time: number }) | null>(null);
  const box = useSharedValue<Box>({ ...empty });
  const handler = useRef<typeof finish | null>(null);
  useLayoutEffect(() => {
    handler.current = finish;
    return () => { handler.current = null; };
  }, [finish]);
  const complete = useCallback((a: Point, b: Point, time: number) => handler.current?.(a, b, time), []);
  const { plotLeft, plotTop, plotWidth, plotHeight } = plot;
  const gesture = useMemo(() => Gesture.Manual().shouldCancelWhenOutside(false)
    .onTouchesDown((event, manager) => {
      "worklet";
      const finger = event.changedTouches[0];
      if (!finger || event.numberOfTouches !== 1 || start.value) {
        start.value = null;
        box.value = { ...empty };
        manager.fail();
        return;
      }
      start.value = { id: finger.id, x: finger.x, y: finger.y };
      manager.activate();
    })
    .onTouchesMove(event => {
      "worklet";
      const a = start.value;
      const b = event.changedTouches[0];
      if (!a || !b || b.id !== a.id) return;
      if (!box.value.width && Math.abs(b.x - a.x) < 3 && Math.abs(b.y - a.y) < 3) return;
      box.value = buildSelectionRect(a, b, { plotLeft, plotTop, plotWidth, plotHeight }, zoom ? "rect" : "band");
    })
    .onTouchesUp((event, manager) => {
      "worklet";
      const a = start.value;
      const b = event.changedTouches[0];
      box.value = { ...empty };
      if (!a || !b || b.id !== a.id) { manager.fail(); return; }
      release.value = { x: b.x, y: b.y, time: performance.now() };
      manager.end();
    })
    .onTouchesCancelled((_event, manager) => {
      "worklet";
      start.value = null;
      box.value = { ...empty };
      manager.fail();
    })
    .onFinalize((_event, success) => {
      "worklet";
      const a = start.value;
      const b = release.value;
      if (success && a && b) scheduleOnRN(complete, { x: a.x, y: a.y }, { x: b.x, y: b.y }, b.time);
      start.value = null;
      release.value = null;
      box.value = { ...empty };
    }), [box, start, release, complete, plotLeft, plotTop, plotWidth, plotHeight, zoom]);
  return (
    <GestureHandlerRootView style={{ alignSelf: "stretch" }}>
      <GestureDetector gesture={gesture}>
        <View collapsable={false}><SelectionBox.Provider value={box}>{children}</SelectionBox.Provider></View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

export const chartGestureDriver: ChartGestureDriver | undefined = Platform.OS === "web" ? undefined : { Surface, Selection };
