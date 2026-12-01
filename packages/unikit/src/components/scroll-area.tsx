import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  Platform,
  ScrollView,
  View,
  createMotionValue,
  motionMap,
  type BridgeLayout,
  type BridgeMotionValue,
  type BridgeScrollEvent,
  type BridgeScrollViewRef,
  type BridgeViewRef,
  type ScrollLayoutSize,
  type ScrollViewProps,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";

import { cn } from "../lib/utils";

const MIN_NATIVE_THUMB = 24;

type ScrollAreaContextValue = {
  subscribe: (listener: (event: BridgeScrollEvent) => void) => () => void;
  offsetX: BridgeMotionValue;
  offsetY: BridgeMotionValue;
  contentSize: ScrollLayoutSize;
  viewportSize: ScrollLayoutSize;
};

const ScrollAreaContext = createContext<ScrollAreaContextValue | null>(null);

const sameSize = (a: ScrollLayoutSize, b: ScrollLayoutSize) =>
  a.width === b.width && a.height === b.height;

export type ScrollAreaProps = ScrollViewProps;

const ScrollArea = forwardRef<BridgeScrollViewRef, ScrollAreaProps>(
  (
    {
      className,
      style,
      children,
      onScroll,
      onLayout,
      onContentSizeChange,
      showsVerticalScrollIndicator,
      showsHorizontalScrollIndicator,
      ...props
    },
    ref,
  ) => {
    const isWeb = Platform.OS === "web";
    const listenersRef = useRef(
      new Set<(event: BridgeScrollEvent) => void>(),
    );
    const offsetX = useMemo(() => createMotionValue(0), []);
    const offsetY = useMemo(() => createMotionValue(0), []);
    const [contentSize, setContentSize] = useState<ScrollLayoutSize>({ width: 0, height: 0 });
    const [viewportSize, setViewportSize] = useState<ScrollLayoutSize>({ width: 0, height: 0 });

    const handleScroll = useCallback(
      (event: BridgeScrollEvent) => {
        offsetX.set(event.contentOffset.x);
        offsetY.set(event.contentOffset.y);
        for (const listener of listenersRef.current) listener(event);
        onScroll?.(event);
      },
      [onScroll, offsetX, offsetY],
    );
    const subscribe = useCallback((listener: (event: BridgeScrollEvent) => void) => {
      listenersRef.current.add(listener);
      return () => {
        listenersRef.current.delete(listener);
      };
    }, []);
    const contextValue = useMemo<ScrollAreaContextValue>(
      () => ({ subscribe, offsetX, offsetY, contentSize, viewportSize }),
      [subscribe, offsetX, offsetY, contentSize, viewportSize],
    );

    const isScrollBar = (child: ReactNode) =>
      isValidElement(child) && child.type === ScrollBar;
    const items = Children.toArray(children);
    const bars = items.filter(isScrollBar);
    const content = items.filter((child) => !isScrollBar(child));

    const hasOwnVerticalBar = bars.some(
      (bar) =>
        isValidElement(bar) &&
        ((bar as ReactElement<{ orientation?: string }>).props.orientation ??
          "vertical") === "vertical",
    );
    const hasOwnHorizontalBar = bars.some(
      (bar) =>
        isValidElement(bar) &&
        (bar as ReactElement<{ orientation?: string }>).props.orientation === "horizontal",
    );
    const nativeOwnVerticalBar = !isWeb && hasOwnVerticalBar;
    const nativeOwnHorizontalBar = !isWeb && hasOwnHorizontalBar;

    return (
      <ScrollAreaContext.Provider value={contextValue}>
        <View
          className={cn("relative flex flex-col overflow-hidden", className)}
          style={style}
          onLayout={(layout: BridgeLayout) => {
            const next = { width: layout.width, height: layout.height };
            setViewportSize((prev) => (sameSize(prev, next) ? prev : next));
            onLayout?.(layout);
          }}
        >
          <ScrollView
            ref={ref}
            className="w-full flex-1 min-h-0"

            style={isWeb ? { scrollbarWidth: "none" } : undefined}
            onScroll={handleScroll}
            onContentSizeChange={(width: number, height: number) => {
              const next = { width, height };
              setContentSize((prev) => (sameSize(prev, next) ? prev : next));
              onContentSizeChange?.(width, height);
            }}
            showsVerticalScrollIndicator={
              showsVerticalScrollIndicator ?? (nativeOwnVerticalBar ? false : undefined)
            }
            showsHorizontalScrollIndicator={
              showsHorizontalScrollIndicator ?? (nativeOwnHorizontalBar ? false : undefined)
            }
            {...props}
          >
            {content}
          </ScrollView>
          {isWeb && !hasOwnVerticalBar ? <ScrollBar orientation="vertical" /> : null}
          {bars}
        </View>
      </ScrollAreaContext.Provider>
    );
  },
);
ScrollArea.displayName = "ScrollArea";

export type ScrollBarProps = ViewProps & {

  orientation?: "vertical" | "horizontal";
};

const ScrollBar = forwardRef<BridgeViewRef, ScrollBarProps>(
  ({ className, orientation = "vertical", ...props }, ref) => {
    const area = useContext(ScrollAreaContext);
    const [event, setEvent] = useState<BridgeScrollEvent | null>(null);
    const [trackLength, setTrackLength] = useState(0);
    const isWeb = Platform.OS === "web";

    useEffect(() => {
      if (!area || !isWeb) return;
      return area.subscribe(setEvent);
    }, [area, isWeb]);

    if (!area) return null;
    const vertical = orientation === "vertical";
    const trackClassName = cn(

      "absolute touch-none p-px web:select-none",
      vertical
        ? "top-0 bottom-0 right-0 w-2.5 border-l border-l-transparent"
        : "left-0 right-0 bottom-0 h-2.5 border-t border-t-transparent",
      className,
    );

    if (!isWeb) {
      const content = vertical ? area.contentSize.height : area.contentSize.width;
      const viewport = vertical ? area.viewportSize.height : area.viewportSize.width;
      const offset = vertical ? area.offsetY : area.offsetX;
      const scrollable = content - viewport > 1;
      const ratio = content > 0 ? Math.min(1, viewport / content) : 1;
      const thumbLength = Math.max(
        Math.min(trackLength, MIN_NATIVE_THUMB),
        Math.round(trackLength * ratio),
      );
      const travel = Math.max(0, trackLength - thumbLength);
      const max = Math.max(1, content - viewport);
      const thumbOffset = offset ? motionMap(offset, [0, max], [0, travel]) : undefined;
      return (
        <View
          ref={ref}
          aria-hidden
          pointerEvents="none"
          className={trackClassName}
          onLayout={(layout: BridgeLayout) => {
            const next = vertical ? layout.height : layout.width;
            setTrackLength((prev) => (Math.abs(prev - next) >= 0.5 ? next : prev));
          }}
          {...props}
        >
          {scrollable && trackLength > 0 ? (
            <View
              className={cn(
                "absolute rounded-full bg-border",
                vertical ? "left-1 right-1" : "top-1 bottom-1",
              )}
              style={
                vertical
                  ? { top: 0, height: thumbLength, translateY: thumbOffset }
                  : { left: 0, width: thumbLength, translateX: thumbOffset }
              }
            />
          ) : null}
        </View>
      );
    }

    const axis = vertical ? "y" : "x";
    const offset = event?.contentOffset[axis] ?? 0;
    const contentSize =
      vertical
        ? (event?.contentSize.height ?? 0)
        : (event?.contentSize.width ?? 0);
    const viewportSize =
      vertical
        ? (event?.layoutMeasurement.height ?? 0)
        : (event?.layoutMeasurement.width ?? 0);
    const scrollable = contentSize - viewportSize > 1;
    const length = scrollable && contentSize > 0
      ? (viewportSize / contentSize) * 100
      : 0;
    const rawPosition =
      scrollable && contentSize > 0 ? (offset / contentSize) * 100 : 0;
    const position = Math.min(Math.max(rawPosition, 0), 100 - length);
    return (
      <View
        ref={ref}
        aria-hidden
        pointerEvents="none"
        className={trackClassName}
        {...props}
      >
        <View
          className="absolute rounded-full bg-border"
          style={
            orientation === "vertical"
              ? { top: `${position}%`, height: `${length}%`, left: 1, right: 1 }
              : { left: `${position}%`, width: `${length}%`, top: 1, bottom: 1 }
          }
        />
      </View>
    );
  },
);
ScrollBar.displayName = "ScrollBar";

export { ScrollArea, ScrollBar };
