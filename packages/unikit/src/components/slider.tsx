import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ForwardedRef,
  type ReactNode,
} from "react";
import {
  View,
  createMotionValue,
  measureInWindow,
  motionAdd,
  motionDivide,
  motionMap,
  motionMultiply,
  motionSubtract,
  useDrag,
  type BridgeDragEvent,
  type BridgeKeyEvent,
  type BridgeLayout,
  type BridgeMotionValue,
  type BridgeStyle,
  type BridgeViewRef,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";

import { cn } from "../lib/utils";

export function nextThumbValue(
  key: string,
  current: number,
  min: number,
  max: number,
  step: number,
): number | null {
  const safeStep = step > 0 ? step : 1;
  switch (key) {
    case "ArrowLeft":
    case "ArrowDown":
      return current - safeStep;
    case "ArrowRight":
    case "ArrowUp":
      return current + safeStep;
    case "Home":
      return min;
    case "End":
      return max;
    default:
      return null;
  }
}

const UNMEASURED_LENGTH = 1;
const UNIT_RANGE = [0, 1];

type SliderTrackModel = {
  measured: boolean;
  length: number;
  onLayout: (layout: BridgeLayout) => void;
  gains: BridgeMotionValue[];
  sync: () => void;
  jumpTo: (index: number, value: number) => void;
  thumbStyle: (index: number) => BridgeStyle;
  fillStyle: () => BridgeStyle | undefined;
  coverStyle: () => BridgeStyle | undefined;
};

function useSliderTrack(options: {
  values: number[];
  min: number;
  max: number;
  vertical: boolean;
  dragging: boolean;
  offset: BridgeMotionValue | undefined;
}): SliderTrackModel {
  const { values, min, max, vertical, dragging, offset } = options;
  const count = values.length;
  const range = max > min ? max - min : 1;
  const [length, setLength] = useState(0);
  const trackLength = useMemo(() => createMotionValue(UNMEASURED_LENGTH), []);
  const positions = useMemo(
    () => Array.from({ length: count }, () => createMotionValue(0)),
    [count],
  );
  const gains = useMemo(
    () => Array.from({ length: count }, () => createMotionValue(0)),
    [count],
  );

  const locate = useCallback(
    (value: number, span = length || UNMEASURED_LENGTH) => ((value - min) / range) * span,
    [min, range, length],
  );
  const sync = useCallback(() => {
    values.forEach((value, index) => {
      positions[index]?.set(locate(value));
    });
  }, [values, locate, positions]);

  useEffect(() => {
    if (dragging) return;
    sync();
  }, [dragging, sync]);

  const centers = useMemo(
    () =>
      positions.map((position, index) => {
        const raw = offset
          ? motionAdd(position, motionMultiply(offset, gains[index]!))
          : position;
        const ratio = motionMap(motionDivide(raw, trackLength), UNIT_RANGE, UNIT_RANGE);
        return motionMultiply(ratio, trackLength);
      }),
    [offset, trackLength, count],
  );
  const high = count > 0 ? centers[count - 1] : undefined;
  const direction = vertical ? -1 : 1;
  const shifts = useMemo(
    () => ({
      thumbs: centers.map((center) => (vertical ? motionMultiply(center, -1) : center)),
      fill: high
        ? motionMultiply(motionSubtract(high, trackLength), direction)
        : undefined,
      cover:
        count > 1
          ? motionMultiply(motionSubtract(centers[0]!, trackLength), direction)
          : undefined,
    }),
    [centers, high, trackLength, direction, count, vertical],
  );
  const axisKey = vertical ? "translateY" : "translateX";
  const spanKey = vertical ? "height" : "width";
  const edgeKey = vertical ? "bottom" : "left";
  const thumbStyles = useMemo(
    () => shifts.thumbs.map((thumb) => ({ [edgeKey]: 0, [axisKey]: thumb }) as BridgeStyle),
    [shifts, edgeKey, axisKey],
  );
  const fillStyle = useMemo(
    () =>
      shifts.fill
        ? ({ [spanKey]: length, [axisKey]: shifts.fill } as BridgeStyle)
        : undefined,
    [length, spanKey, axisKey, shifts],
  );
  const coverStyle = useMemo(
    () =>
      shifts.cover
        ? ({ [spanKey]: length, [axisKey]: shifts.cover } as BridgeStyle)
        : undefined,
    [length, spanKey, axisKey, shifts],
  );
  return {
    measured: length > 0,
    length,
    onLayout: (layout) => {
      const next = vertical ? layout.height : layout.width;
      if (next <= 0 || Math.abs(length - next) < 0.5) return;
      trackLength.set(next);
      values.forEach((value, index) => {
        positions[index]?.set(locate(value, next));
      });
      setLength(next);
    },
    gains,
    sync,
    jumpTo: (index, value) => positions[index]?.set(locate(value)),
    thumbStyle: (index: number) => thumbStyles[index]!,
    fillStyle: () => fillStyle,
    coverStyle: () => coverStyle,
  };
}

export type SliderProps = Omit<
  ViewProps,
  "children" | "onKeyDown"
> & {

  value?: number[];

  defaultValue?: number[];

  onValueChange?: (value: number[]) => void;
  onValueCommit?: (value: number[]) => void;

  min?: number;

  max?: number;

  step?: number;

  orientation?: "horizontal" | "vertical";

  disabled?: boolean;

  children?: ReactNode;

  onKeyDown?: (event: BridgeKeyEvent) => void;
};

const Slider = forwardRef<BridgeViewRef, SliderProps>(
  (
    {
      className,
      value,
      defaultValue,
      onValueChange,
      onValueCommit,
      min = 0,
      max = 100,
      step = 1,
      orientation = "horizontal",
      disabled,
      accessibilityLabel,
      onKeyDown,
      onLayout,
      ...props
    },
    ref,
  ) => {
    const isVertical = orientation === "vertical";
    const gainDirection = isVertical ? -1 : 1;

    const [internal, setInternal] = useState<number[]>(defaultValue ?? [min]);
    const isControlled = value !== undefined;
    const values = isControlled ? value : internal;
    const count = values.length;

    const safeStep = step > 0 ? step : 1;
    const range = max > min ? max - min : 1;

    const stepPrecision = (String(safeStep).split(".")[1] ?? "").length;
    const snap = (raw: number) => {
      const clamped = Math.min(max, Math.max(min, raw));
      const stepped =
        Math.round((clamped - min) / safeStep) * safeStep + min;
      return Number((Math.min(max, Math.max(min, stepped))).toFixed(stepPrecision));
    };

    const gestureRef = useRef<{ initial: number[]; next: number[] } | null>(null);
    const activeRef = useRef<number>(0);
    const [activeIndex, setActiveIndex] = useState<number | null>(null);

    const trackRef = useRef<BridgeViewRef | null>(null);
    const rectRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
    const measureTrack = () => {
      measureInWindow(trackRef.current, (x, y, width, height, pageX, pageY) => {
        rectRef.current = { x: pageX ?? x, y: pageY ?? y, width, height };
      });
    };
    useEffect(measureTrack, [orientation]);

    const updateValue = (index: number, raw: number, gesture = gestureRef.current) => {
      const previous = gesture?.next ?? values;
      if (index < 0 || index >= previous.length) return;
      const snapped = snap(raw);
      const lower = index > 0 ? previous[index - 1]! : min;
      const upper = index < previous.length - 1 ? previous[index + 1]! : max;
      const next = Math.min(Math.max(snapped, lower), upper);
      activeRef.current = index;
      setActiveIndex(index);
      if (next === previous[index]) return;
      const updated = previous.slice();
      updated[index] = next;
      if (gesture) gesture.next = updated;
      if (!isControlled) setInternal(updated);
      onValueChange?.(updated);
      if (!gesture) onValueCommit?.(updated);
    };

    const { dragHandlers, dragTargetHandlers, dragging, offset } = useDrag({
      track: { axis: isVertical ? "y" : "x" },
      onBegin: () => {
        gestureRef.current = { initial: values, next: values };
        setActiveIndex(null);
        measureTrack();
        track.gains.forEach((gain) => gain.set(0));
      },
      onMove: handleMove,
      onEnd: (event, canceled) => {
        const gesture = gestureRef.current;
        if (!disabled && !canceled && event && event.dx === 0 && event.dy === 0 && gesture?.next === gesture?.initial) {
          handleMove(event);
        }
        gestureRef.current = null;
        setActiveIndex(null);
        track.sync();
        track.gains.forEach((gain) => gain.set(0));
        if (!disabled && !canceled && gesture && gesture.next.some((value, index) => value !== gesture.initial[index])) {
          onValueCommit?.(gesture.next);
        }
      },
    });

    const track = useSliderTrack({
      values,
      min,
      max,
      vertical: isVertical,
      dragging,
      offset,
    });

    const rawValueAt = (x: number, y: number) => {
      const rect = rectRef.current;
      if (!rect) return null;
      const axisSize = isVertical ? rect.height : rect.width;
      if (axisSize <= 0) return null;
      const pct = isVertical
        ? ((rect.y + rect.height - y) / rect.height) * 100
        : ((x - rect.x) / rect.width) * 100;
      return min + (Math.min(100, Math.max(0, pct)) / 100) * range;
    };

    function handleMove(event: BridgeDragEvent) {
      if (disabled) return;
      const raw = rawValueAt(event.x, event.y);
      if (raw === null) return;
      if (activeIndex === null) {
        const startX = event.origin?.x ?? event.x - event.dx;
        const startY = event.origin?.y ?? event.y - event.dy;
        const start = rawValueAt(startX, startY) ?? raw;
        let nearest = 0;
        let best = Infinity;
        values.forEach((v, i) => {
          const d = Math.abs(v - start);
          if (d < best) {
            best = d;
            nearest = i;
          }
        });
        activeRef.current = nearest;
        setActiveIndex(nearest);
        track.jumpTo(nearest, start);
        track.gains[nearest]?.set(gainDirection);
      }
      updateValue(activeRef.current, raw);
    }

    const applyThumbKey = (index: number, event: BridgeKeyEvent): boolean => {
      if (disabled) return false;

      const target = Math.min(index, values.length - 1);
      const current = values[target] ?? values[0] ?? min;
      const next = nextThumbValue(event.key, current, min, max, safeStep);
      if (next === null) return false;
      updateValue(target, next, null);
      return true;
    };

    const handleKeyDown = (event: BridgeKeyEvent) => {
      if (applyThumbKey(activeRef.current, event)) event.preventDefault();
      onKeyDown?.(event);
    };

    const handleThumbKeyDown = (index: number) => (event: BridgeKeyEvent) => {
      if (!applyThumbKey(index, event)) return;
      event.preventDefault();
      event.stopPropagation?.();
      onKeyDown?.(event);
    };

    const first = values[0] ?? min;
    const last = values[values.length - 1] ?? min;
    const pctOf = (v: number) => ((v - min) / range) * 100;
    const low = count > 1 ? first : min;
    const staticThumbStyle = (v: number) =>
      isVertical ? { bottom: `${pctOf(v)}%` } : { left: `${pctOf(v)}%` };
    const staticFillStyle = isVertical
      ? {
          bottom: `${pctOf(low)}%`,
          height: `${Math.max(0, pctOf(last) - pctOf(low))}%`,
        }
      : {
          left: `${pctOf(low)}%`,
          width: `${Math.max(0, pctOf(last) - pctOf(low))}%`,
        };

    const setRef = (node: BridgeViewRef | null) => {
      trackRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    };

    return (

      <View
        ref={setRef}
        accessibilityRole="group"
        onKeyDown={handleKeyDown}
        onLayout={(layout) => {
          track.onLayout(layout);
          onLayout?.(layout);
        }}
        className={cn(
          isVertical
            ? "relative flex h-44 w-4 touch-none flex-col items-center select-none"
            : "relative flex h-4 w-full touch-none flex-row items-center select-none",
          disabled && "web:pointer-events-none opacity-50",
          className,
        )}
        {...dragHandlers}
        {...props}
      >

        <View
          aria-hidden
          pointerEvents="none"
          className={cn(
            "relative grow overflow-hidden rounded-full bg-muted",
            isVertical ? "h-full w-1.5" : "h-1.5 w-full",
          )}
        >
          {track.measured ? (
            <>
              {track.fillStyle() ? (
                <View className={cn("absolute bg-primary", isVertical ? "left-0 right-0 top-0" : "inset-y-0 left-0")} style={track.fillStyle()!} />
              ) : null}
              {track.coverStyle() ? (
                <View className={cn("absolute bg-muted", isVertical ? "left-0 right-0 top-0" : "inset-y-0 left-0")} style={track.coverStyle()!} />
              ) : null}
            </>
          ) : (
            <View
              className={cn(
                "absolute bg-primary",
                isVertical ? "w-full" : "h-full",
              )}
              style={staticFillStyle}
            />
          )}
        </View>

        {values.map((v, index) => (
          <View
            key={index}
            focusable={!disabled}
            accessibilityRole="slider"
            accessibilityLabel={accessibilityLabel}
            onAccessibilityAdjust={disabled ? undefined : (direction) => {
              updateValue(index, v + (direction === "increment" ? safeStep : -safeStep), null);
            }}
            aria-valuenow={v}
            aria-valuemin={min}
            aria-valuemax={max}
            onKeyDown={handleThumbKeyDown(index)}
            className={cn(

              "absolute size-4 rounded-full border border-primary bg-white web:ring-ring/50 web:hover:ring-4 web:focus-visible:outline-none web:focus-visible:ring-4",
              isVertical ? "left-1/2 -mb-2 -ml-2" : "top-1/2 -mt-2 -ml-2",
              dragging &&
                index === (activeIndex ?? activeRef.current) &&
                "web:ring-4",
            )}
            style={track.measured ? track.thumbStyle(index) : staticThumbStyle(v)}
            {...dragTargetHandlers}
          />
        ))}
      </View>
    );
  },
);
Slider.displayName = "Slider";

export { Slider };
