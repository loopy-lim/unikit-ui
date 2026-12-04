import * as React from "react";
import { Pressable, Text, View, type PointerEvent } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { hoverCard } from "@ui-sdk/core/hover-card";
import {
  useSdkPart,
  useSdkPrimitive,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

export default function HoverCoverage() {
  const instance = useSdkPrimitive(hoverCard, { delay: 100, closeDelay: 100 });
  const trigger = useSdkPart(instance, "trigger", { id: "profile" });
  const content = useSdkPart(instance, "content");
  const [pointer, setPointer] = React.useState("none");
  const [presses, setPresses] = React.useState(0);
  const forward = (
    type: "pointerenter" | "pointerleave",
    { nativeEvent }: PointerEvent,
  ) => {
    setPointer(`${nativeEvent.pointerType} ${type}`);
    trigger.fire(type, {
      pointerType: nativeEvent.pointerType,
      clientX: nativeEvent.clientX,
      clientY: nativeEvent.clientY,
    });
  };
  return (
    <SafeAreaView
      style={{ flex: 1, padding: 16, gap: 12, backgroundColor: "white" }}
    >
      <Pressable
        testID="profile"
        accessible
        focusable
        accessibilityLabel="프로필"
        onPointerEnter={(e) => forward("pointerenter", e)}
        onPointerLeave={(e) => forward("pointerleave", e)}
        onFocus={() => trigger.sdkElement?.focus()}
        onBlur={() => trigger.sdkElement?.blur()}
        onPress={() => {
          setPresses((n) => n + 1);
          trigger.press();
        }}
        style={{ padding: 16, backgroundColor: "#e5e7eb" }}
      >
        <Text>프로필</Text>
      </Pressable>
      <Text>입력: {pointer}</Text>
      <Text>누름: {presses}</Text>
      {content.snapshot.open === true && (
        <View>
          <Text>프로필 카드 열림</Text>
        </View>
      )}
      <Pressable
        accessible
        focusable
        accessibilityLabel="다음 항목"
        style={{ padding: 16 }}
      >
        <Text>다음 항목</Text>
      </Pressable>
    </SafeAreaView>
  );
}
