import * as React from "react";
import { Text, View, type GestureResponderEvent } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { resizable } from "@ui-sdk/core/resizable";
import {
  dispatchSdkDocumentEvent,
  installSdkEventGlobals,
  setSdkElementFocusMode,
  setSdkRect,
  useSdkPart,
  useSdkPrimitive,
  type SdkElement,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

installSdkEventGlobals();

function useBounds(el: SdkElement | null) {
  const ref = React.useRef<React.ComponentRef<typeof View>>(null);
  const [measured, setMeasured] = React.useState<SdkElement | null>(null);
  const measure = React.useCallback(() => {
    if (!el) return;
    ref.current?.measureInWindow((x, y, w, h) => {
      setSdkRect(el, x, y, w, h);
      if (w > 0 && h > 0) setMeasured(el);
    });
  }, [el]);
  React.useLayoutEffect(measure, [measure]);
  return { view: { ref, onLayout: measure, collapsable: false }, ready: el !== null && measured === el };
}

export default function ResizeCoverage() {
  React.useLayoutEffect(() => {
    setSdkElementFocusMode(true);
    return () => setSdkElementFocusMode(false);
  }, []);
  const [commit, setCommit] = React.useState("none");
  const instance = useSdkPrimitive(resizable, {
    onLayoutCommit: (sizes, details) =>
      setCommit(`${sizes.map(Math.round).join("/")} ${details.reason}`),
  });
  const left = useSdkPart(instance, "panel", {
    id: "left",
    minSize: 20,
    defaultSize: 50,
  });
  const handle = useSdkPart(instance, "handle", { id: "divider" });
  const right = useSdkPart(instance, "panel", { id: "right", minSize: 20 });
  const root = useSdkPart(instance, "root");
  const sizes = root.snapshot.layout as number[];
  const leftBounds = useBounds(left.sdkElement);
  const handleBounds = useBounds(handle.sdkElement);
  const rightBounds = useBounds(right.sdkElement);
  const ready = leftBounds.ready && handleBounds.ready && rightBounds.ready;
  const active = React.useRef<{ identifier: number; x: number; y: number } | null>(null);
  const dispatch = (type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel", { nativeEvent }: GestureResponderEvent) => {
    const el = handle.sdkElement;
    if (!el) return;
    if (type === "pointerdown") {
      active.current = {
        identifier: nativeEvent.identifier,
        x: el.rect.left + el.rect.width / 2 - nativeEvent.pageX,
        y: el.rect.top + el.rect.height / 2 - nativeEvent.pageY,
      };
    }
    const touch = active.current;
    if (!touch || (type === "pointermove" && nativeEvent.identifier !== touch.identifier)) return;
    const ended = type === "pointerup" || type === "pointercancel";
    if (ended) active.current = null;
    dispatchSdkDocumentEvent(type, {
      target: el,
      pointerType: "touch",
      pointerId: 1,
      isPrimary: true,
      button: 0,
      buttons: ended ? 0 : 1,
      clientX: nativeEvent.pageX + touch.x,
      clientY: nativeEvent.pageY + touch.y,
    });
  };
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "white", padding: 16, gap: 12 }}
    >
      <Text>Panels: {sizes.map(Math.round).join("/")}</Text>
      <Text>Commit: {commit}</Text>
      <Text>{ready ? "Divider ready" : "Measuring divider"}</Text>
      <View style={{ flexDirection: "row", height: 100 }}>
        <View
          {...leftBounds.view}
          style={{ flex: sizes[0] ?? 50, backgroundColor: "#aec5da" }}
        />
        <View
          {...handleBounds.view}
          testID="divider"
          accessible
          role="separator"
          accessibilityLabel="크기 조절"
          style={{ width: 32, backgroundColor: "#444" }}
          onStartShouldSetResponder={() => ready}
          onResponderGrant={(e) => dispatch("pointerdown", e)}
          onResponderMove={(e) => dispatch("pointermove", e)}
          onResponderRelease={(e) => dispatch("pointerup", e)}
          onResponderTerminate={(e) => dispatch("pointercancel", e)}
        />
        <View
          {...rightBounds.view}
          style={{ flex: sizes[1] ?? 50, backgroundColor: "#e7cdb4" }}
        />
      </View>
    </SafeAreaView>
  );
}
