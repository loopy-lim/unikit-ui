import * as React from "react";
import { AccessibilityInfo, Button, Text, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { triggerMenu, type TriggerMenuApi } from "@ui-sdk/core/trigger-menu";
import {
  setSdkElementFocusMode,
  useSdkPart,
  useSdkPrimitive,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { imeComposition, tracksHangulKeys } from "../parts/uisdk-ime";
import { createImeTextEditor } from "../parts/uisdk-trigger-ime";

const items = [
  { value: "heading", label: "Heading" },
  { value: "note", label: "Note" },
  { value: "하나", label: "하나" },
];
const triggers = [
  {
    char: "/",
    items: (query: string) =>
      items.filter((item) => item.value.startsWith(query.toLowerCase())),
  },
];

function Option({
  instance,
  option,
}: {
  instance: SdkPrimitiveInstance;
  option: { value: string; label: string };
}) {
  const part = useSdkPart(instance, "item", option);
  return <Button title={option.label} onPress={part.press} />;
}

export default function TriggerCoverage() {
  React.useLayoutEffect(() => {
    setSdkElementFocusMode(true);
    return () => setSdkElementFocusMode(false);
  }, []);

  const field = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const [value, setValue] = React.useState("");
  const [picked, setPicked] = React.useState("없음");
  const [composing, setComposing] = React.useState(false);
  const [editor] = React.useState(() =>
    createImeTextEditor({
      composition: () => imeComposition(field.current),
      render: setValue,
      setSelection: (start, end) => field.current?.setSelection(start, end),
    }),
  );
  const instance = useSdkPrimitive(triggerMenu, {
    triggers,
    editor: editor.editor,
    onSelect: (key) => setPicked(String(key)),
  });
  React.useEffect(
    () =>
      editor.editor.subscribe((change) => {
        if (change.type === "compositionstart") {
          setComposing(true);
          (instance.api as TriggerMenuApi | undefined)?.close();
        } else if (change.type === "compositionend") {
          setComposing(false);
        }
      }),
    [editor, instance],
  );
  React.useEffect(() => () => editor.destroy(), [editor]);
  const status = useSdkPart(instance, "status");
  const { open, count } = status.snapshot;
  React.useEffect(() => {
    if (open === true && typeof count === "number") {
      AccessibilityInfo.announceForAccessibility(`추천 ${count}개`);
    }
  }, [open, count]);
  const content = useSdkPart(instance, "content");
  const options = content.snapshot.items as { value: string; label: string }[];
  return (
    <SafeAreaView
      style={{ flex: 1, gap: 8, padding: 16, backgroundColor: "white" }}
    >
      <TextInput
        ref={field}
        testID="message"
        accessibilityLabel="메시지"
        value={value}
        editable={Boolean(status.sdkElement)}
        autoCapitalize="none"
        autoCorrect={false}
        style={{ borderWidth: 1, padding: 8 }}
        onKeyPress={tracksHangulKeys ? (event) => editor.keyPress(event.nativeEvent.key) : undefined}
        onTouchEnd={tracksHangulKeys ? editor.touchEnd : undefined}
        onChangeText={editor.change}
        onSelectionChange={({ nativeEvent }) =>
          editor.selection(nativeEvent.selection)
        }
        onFocus={editor.focus}
        onBlur={editor.blur}
      />
      {content.snapshot.open === true &&
        options.map((option) => (
          <Option key={option.value} instance={instance} option={option} />
        ))}
      <Text>메시지: {value}</Text>
      <Text>선택: {picked}</Text>
      <Text>조합: {composing ? "진행" : "없음"}</Text>
    </SafeAreaView>
  );
}
