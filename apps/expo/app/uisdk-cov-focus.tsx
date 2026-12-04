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

function FocusButton({
  instance,
  slot,
  name,
  onFocus,
}: {
  onFocus?: (stop: string) => void;
  instance: SdkPrimitiveInstance;
  slot: "item" | "button";
  name: string;
}) {
  const part = useSdkPart(
    instance,
    slot,
    slot === "item" ? { value: name } : { id: name },
  );
  return (
    <Pressable
      accessible
      focusable
      accessibilityRole="button"
      accessibilityLabel={name}
      testID={name}
      onFocus={() => {
        part.sdkElement?.focus();
        onFocus?.(String((instance.get() as { stop: string }).stop));
      }}
      onBlur={() => part.sdkElement?.blur()}
      onPress={part.press}
      style={{ padding: 12, backgroundColor: "#e5e7eb" }}
    >
      <Text>{name}</Text>
    </Pressable>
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
      />
      <FocusButton
        name="review"
        slot="item"
        instance={steps}
        onFocus={setStep}
      />
      <FocusStop label="Toolbar" instance={tools} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <FocusButton name="bold" slot="button" instance={tools} />
        <TextInput
          testID="query"
          accessibilityLabel="찾기"
          value={text}
          onChangeText={setText}
          onFocus={() => input.sdkElement?.focus()}
          onBlur={() => input.sdkElement?.blur()}
          style={{ width: 140, borderWidth: 1 }}
        />
      </View>
      <Text>찾기: {text}</Text>
    </SafeAreaView>
  );
}
