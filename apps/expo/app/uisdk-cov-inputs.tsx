import * as React from "react";
import { Button, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  dateInput,
  type DateInputSegmentData,
  type DateInputState,
} from "@ui-sdk/core/date-input";
import { timeInput } from "@ui-sdk/core/time-input";
import {
  installSdkFormGlobals,
  useSdkPart,
  useSdkPrimitive,
  type SdkElement,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

installSdkFormGlobals();

type SegmentApi = {
  internal: { adopt: (type: string, el: SdkElement, text: string) => void };
  clear: () => void;
};

function Segment({
  instance,
  segment,
  field,
}: {
  instance: SdkPrimitiveInstance;
  segment: DateInputSegmentData;
  field: string;
}) {
  const props = React.useMemo(
    () => ({ id: `${field}-${segment.key}`, segment: { key: segment.key } }),
    [field, segment.key],
  );
  const part = useSdkPart(instance, "segment", props);
  const ref = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const el = part.sdkElement;
  React.useLayoutEffect(() => {
    if (!el) return;
    el.focusObserver = () => ref.current?.focus();
    return () => {
      el.focusObserver = undefined;
    };
  }, [el]);
  if (!segment.editable) return <Text>{segment.text}</Text>;
  return (
    <TextInput
      ref={ref}
      testID={`${field}-${segment.key}`}
      accessibilityLabel={segment.label}
      role="spinbutton"
      keyboardType="number-pad"
      selectTextOnFocus
      value={String(part.snapshot.text)}
      placeholder={part.domAttrs.placeholder}
      style={{ minWidth: 64, borderWidth: 1, textAlign: "center" }}
      onFocus={() => el?.focus()}
      onBlur={() => el?.blur()}
      onChangeText={(text) =>
        (instance.api as SegmentApi).internal.adopt(segment.type, el, text)
      }
    />
  );
}

function Field({
  instance,
  name,
}: {
  instance: SdkPrimitiveInstance;
  name: string;
}) {
  const { snapshot } = useSdkPart(instance, "root");
  const { value, segments } = snapshot as DateInputState;
  return (
    <View style={{ gap: 8 }}>
      <Text>
        {name}: {value ?? "empty"}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        {segments.map((segment) => (
          <Segment
            key={segment.key}
            segment={segment}
            instance={instance}
            field={name}
          />
        ))}
      </View>
      <Button
        testID={`${name}-clear`}
        title={`${name} 지우기`}
        onPress={() => (instance.api as SegmentApi).clear()}
      />
    </View>
  );
}

export default function SegmentCoverage() {
  const date = useSdkPrimitive(dateInput, { locale: "en-US" });
  const time = useSdkPrimitive(timeInput, { locale: "en-US", hourCycle: 24 });
  return (
    <SafeAreaView
      style={{ flex: 1, padding: 16, gap: 20, backgroundColor: "white" }}
    >
      <Field instance={date} name="date" />
      <Field instance={time} name="time" />
    </SafeAreaView>
  );
}
