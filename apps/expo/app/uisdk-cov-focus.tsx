import * as React from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { timeline } from "@ui-sdk/core/timeline";
import { toolbar } from "@ui-sdk/core/toolbar";
import {
  useSdkPart,
  useSdkPrimitive,
  useSdkSnapshot,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { HardwareKeyPressable, hasIosHardwareKeys } from "../parts/uisdk-hwkeys-host";

const tabKey = ["Tab"] as const;
const focusOrder = ["draft", "review", "bold", "query"] as const;
type DemoFocus = (typeof focusOrder)[number];

function FocusButton({
  instance,
  slot,
  name,
  onFocus,
  moveFocus,
  requestedFocus,
  onNativeFocus,
}: {
  onFocus?: (stop: string) => void;
  instance: SdkPrimitiveInstance;
  slot: "item" | "button";
  name: Exclude<DemoFocus, "query">;
  moveFocus: (current: DemoFocus, reverse: boolean) => void;
  requestedFocus: DemoFocus | null;
  onNativeFocus: (focus: DemoFocus) => void;
}) {
  const part = useSdkPart(
    instance,
    slot,
    slot === "item" ? { value: name } : { id: name },
  );
  const props = {
    focusable: true,
    accessibilityRole: "button" as const,
    accessibilityLabel: name,
    testID: name,
    onFocus: () => {
      part.sdkElement?.focus();
      onFocus?.(String((instance.get() as { stop: string }).stop));
    },
    onBlur: () => part.sdkElement?.blur(),
    onPress: part.press,
    style: { padding: 12, backgroundColor: "#e5e7eb" },
  };
  const label = <Text>{name}</Text>;
  return hasIosHardwareKeys ? (
    <HardwareKeyPressable
      {...props}
      keys={tabKey}
      captureShiftTab={name !== focusOrder[0]}
      autoFocus={requestedFocus === name}
      onFocus={() => {
        props.onFocus();
        onNativeFocus(name);
      }}
      onKeyDown={({ shiftKey }) => moveFocus(name, shiftKey === true)}
    >
      {label}
    </HardwareKeyPressable>
  ) : (
    <Pressable {...props} accessible>{label}</Pressable>
  );
}

function FocusStop({
  instance,
  label,
}: {
  instance: SdkPrimitiveInstance;
  label: string;
}) {
  const stop = useSdkSnapshot(
    instance,
    (state) => (state as { stop?: string }).stop,
  );
  return (
    <Text>
      {label} stop: {stop ?? "none"}
    </Text>
  );
}

export default function FocusCoverage() {
  const steps = useSdkPrimitive(timeline, { feed: true });
  const tools = useSdkPrimitive(toolbar, {});
  useSdkPart(steps, "root");
  useSdkPart(tools, "root");
  const input = useSdkPart(tools, "input", { id: "query" });
  const [step, setStep] = React.useState("none");
  const [text, setText] = React.useState("");
  const [requestedFocus, setRequestedFocus] = React.useState<DemoFocus | null>(null);
  const queryRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const moveFocus = (current: DemoFocus, reverse: boolean) => {
    const index = focusOrder.indexOf(current) + (reverse ? -1 : 1);
    const next = focusOrder[index];
    if (!next) return;
    setRequestedFocus(next);
    if (next === "query") queryRef.current?.focus();
  };
  const focusProps = { moveFocus, requestedFocus, onNativeFocus: setRequestedFocus };
  return (
    <SafeAreaView
      style={{ flex: 1, padding: 16, gap: 12, backgroundColor: "white" }}
    >
      <Text>Timeline stop: {step}</Text>
      <FocusButton
        name="draft"
        slot="item"
        instance={steps}
        onFocus={setStep}
        {...focusProps}
      />
      <FocusButton
        name="review"
        slot="item"
        instance={steps}
        onFocus={setStep}
        {...focusProps}
      />
      <FocusStop label="Toolbar" instance={tools} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <FocusButton name="bold" slot="button" instance={tools} {...focusProps} />
        <TextInput
          ref={queryRef}
          testID="query"
          accessibilityLabel="찾기"
          value={text}
          onChangeText={setText}
          onFocus={() => {
            input.sdkElement?.focus();
            if (hasIosHardwareKeys) setRequestedFocus("query");
          }}
          onBlur={() => input.sdkElement?.blur()}
          style={{ width: 140, borderWidth: 1 }}
        />
      </View>
      <Text>찾기: {text}</Text>
    </SafeAreaView>
  );
}
