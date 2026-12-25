import type { NativeTouchEvent, PanResponderCallbacks } from "react-native";
import {
  dispatchSdkDocumentEvent,
  fireSdkEvent,
  type SdkElement,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

const touchInit = (clientX: number, buttons = 1) => ({
  clientX,
  clientY: 10,
  pointerId: 1,
  pointerType: "touch" as const,
  button: 0,
  buttons,
  isPrimary: true,
});

type TouchPosition = Pick<NativeTouchEvent, "identifier" | "pageX">;
type TouchEvent = { nativeEvent: TouchPosition & { changedTouches: readonly TouchPosition[] } };

export function sliderTouchCallbacks(readControl: () => SdkElement | null) {
  let owner: { identifier: number; pageX: number } | null = null;

  const finish = (kind: "pointerup" | "pointercancel", x: number) => {
    owner = null;
    dispatchSdkDocumentEvent(kind, touchInit(x, 0));
    if (kind === "pointerup") dispatchSdkDocumentEvent("click", { detail: 1, pointerId: 1 });
  };

  return {
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: ({ nativeEvent }: TouchEvent) => {
      const element = readControl();
      if (!element) return;
      owner = { identifier: nativeEvent.identifier, pageX: nativeEvent.pageX };
      fireSdkEvent(element, "pointerdown", touchInit(owner.pageX));
    },
    onPanResponderMove: ({ nativeEvent }: TouchEvent) => {
      const activeTouch = owner;
      if (!activeTouch) return;
      const touch = nativeEvent.changedTouches.find(({ identifier }) => identifier === activeTouch.identifier);
      if (!touch) return;
      activeTouch.pageX = touch.pageX;
      dispatchSdkDocumentEvent("pointermove", touchInit(touch.pageX));
    },
    onPanResponderEnd: ({ nativeEvent }: TouchEvent) => {
      const endedOwner = owner;
      if (!endedOwner) return;
      const touch = nativeEvent.changedTouches.find(({ identifier }) => identifier === endedOwner.identifier);
      if (!touch) return;
      endedOwner.pageX = touch.pageX;
      queueMicrotask(() => {
        if (owner === endedOwner) finish("pointerup", endedOwner.pageX);
      });
    },
    onPanResponderRelease: () => {
      if (owner) finish("pointerup", owner.pageX);
    },
    onPanResponderTerminate: () => {
      if (owner) finish("pointercancel", owner.pageX);
    },
  } satisfies PanResponderCallbacks;
}
