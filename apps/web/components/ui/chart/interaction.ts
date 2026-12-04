import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";

import {
  measureInWindow,
  useDrag,
  type BridgeDragEvent,
  type BridgeViewRef,
} from "@unikit-bridge/ui/primitives";

import { DOUBLE_TAP_WINDOW, RESET_CHIP, TAP_THRESHOLD } from "./context";
import {
  buildSelectionRect,
  pixelToBandIndex,
  yPixelsToDomain,
  type ChartDatum,
  type ChartScale,
} from "./geometry";
import type { SelectionRect } from "./context";

export type ChartInteractionOptions = {
  interactive: boolean;
  zoomed: boolean;
  scale: ChartScale;
  viewData: ChartDatum[];
  dataLength: number;
  windowOffset: number;
  hasZoom: boolean;
  chipX: number;
  chipY: number;
  nearest: (x: number, y: number) => number | null;
  setActiveIndex: Dispatch<SetStateAction<number | null>>;
  setSelectionRect: Dispatch<SetStateAction<SelectionRect>>;
  setBrushWindow: Dispatch<SetStateAction<[number, number] | null>>;
  setZoomDomain: Dispatch<SetStateAction<{ min: number; max: number } | null>>;
  resetDomain: () => void;
};

export function useChartInteraction(options: ChartInteractionOptions) {
  const {
    interactive,
    zoomed,
    scale,
    viewData,
    dataLength,
    windowOffset,
    hasZoom,
    chipX,
    chipY,
    nearest,
    setActiveIndex,
    setSelectionRect,
    setBrushWindow,
    setZoomDomain,
    resetDomain,
  } = options;
  const wrapperRef = useRef<BridgeViewRef | null>(null);
  const wrapperOriginRef = useRef<{ x: number; y: number } | null>(null);
  const gestureStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const measureWrapper = () => {
    measureInWindow(wrapperRef.current, (x, y, _w, _h, pageX, pageY) => {
      wrapperOriginRef.current = { x: pageX ?? x, y: pageY ?? y };
    });
  };
  useEffect(() => {
    if (interactive) measureWrapper();

  }, [interactive]);

  const handleTap = (local: { x: number; y: number }, now = Date.now()) => {
    if (
      zoomed &&
      local.x >= chipX &&
      local.x <= chipX + RESET_CHIP.width &&
      local.y >= chipY &&
      local.y <= chipY + RESET_CHIP.height
    ) {
      resetDomain();
      return;
    }
    const last = lastTapRef.current;
    if (
      last &&
      now - last.t <= DOUBLE_TAP_WINDOW &&
      Math.hypot(local.x - last.x, local.y - last.y) <= 32
    ) {

      lastTapRef.current = null;
      resetDomain();
      return;
    }
    lastTapRef.current = { x: local.x, y: local.y, t: now };
    const next = nearest(local.x, local.y);
    setActiveIndex((prev) => (prev === next ? null : next));
  };

  const commitSelection = (start: { x: number; y: number }, end: { x: number; y: number }) => {
    const a = pixelToBandIndex(Math.min(start.x, end.x), scale.plotLeft, scale.bandWidth, viewData.length);
    const b = pixelToBandIndex(Math.max(start.x, end.x), scale.plotLeft, scale.bandWidth, viewData.length);
    const lo = windowOffset + Math.min(a, b);
    const hi = windowOffset + Math.max(a, b);

    if (hi - lo >= 1) {
      setBrushWindow(lo <= 0 && hi >= dataLength - 1 ? null : [lo, hi]);
    }
    if (hasZoom && Math.abs(end.y - start.y) >= TAP_THRESHOLD) {
      const domain = yPixelsToDomain(scale, start.y, end.y);

      if (domain.max > domain.min) setZoomDomain(domain);
    }
    setActiveIndex(null);
  };

  const { dragHandlers } = useDrag({
    onBegin: () => {
      measureWrapper();
      gestureStartRef.current = null;
    },
    onMove: (event: BridgeDragEvent) => {
      const origin = wrapperOriginRef.current;
      if (!origin) return;
      const local = { x: event.x - origin.x, y: event.y - origin.y };
      if (!gestureStartRef.current) {
        if (Math.abs(event.dx) < 3 && Math.abs(event.dy) < 3) return;

        gestureStartRef.current = { x: local.x - event.dx, y: local.y - event.dy };
      }
      setSelectionRect(
        buildSelectionRect(gestureStartRef.current, local, scale, hasZoom ? "rect" : "band"),
      );
    },
    onEnd: (event, cancelled) => {
      const start = gestureStartRef.current;
      gestureStartRef.current = null;
      setSelectionRect(null);
      const origin = wrapperOriginRef.current;
      if (cancelled || !origin || !event) return;
      const local = { x: event.x - origin.x, y: event.y - origin.y };
      const tiny = Math.abs(event.dx) < TAP_THRESHOLD && Math.abs(event.dy) < TAP_THRESHOLD;
      if (!start || tiny) {
        handleTap(local);
        return;
      }
      commitSelection(start, local);
    },
  });

  const finish = (start: { x: number; y: number }, end: { x: number; y: number }, time: number) => {
    if (Math.abs(end.x - start.x) < TAP_THRESHOLD && Math.abs(end.y - start.y) < TAP_THRESHOLD) handleTap(end, time);
    else commitSelection(start, end);
  };

  return { wrapperRef, dragHandlers, finish };
}
