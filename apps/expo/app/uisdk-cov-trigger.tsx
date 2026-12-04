import * as React from "react";
import { AccessibilityInfo, Button, Text, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  triggerMenu,
  type EditorChange,
  type TextEditorAdapter,
  type TextRange,
} from "@ui-sdk/core/trigger-menu";
import {
  setSdkElementFocusMode,
  useSdkPart,
  useSdkPrimitive,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

const items = [
  { value: "heading", label: "Heading" },
  { value: "note", label: "Note" },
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
  const text = React.useRef("");
  const caret = React.useRef<TextRange>({ start: 0, end: 0 });
  const [value, setValue] = React.useState("");
  const [picked, setPicked] = React.useState("없음");
  const [listeners] = React.useState(
    () => new Set<(change: EditorChange) => void>(),
  );
  const emit = (change: EditorChange) =>
    listeners.forEach((listener) => listener(change));
  const [editor] = React.useState<TextEditorAdapter>(() => ({
    element: undefined,
    selection: () => (field.current?.isFocused() ? caret.current : null),
    textBefore: (length) => {
      const end = caret.current.start;
      const offset = Math.max(0, end - length);
      return { offset, text: text.current.slice(offset, end) };
    },
    replace: (range, content) => {
      const replacement = typeof content === "string" ? content : content.label;
      text.current =
        text.current.slice(0, range.start) +
        replacement +
        text.current.slice(range.end);
      const end = range.start + replacement.length;
      caret.current = { start: end, end };
      setValue(text.current);
      field.current?.setSelection(end, end);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    rectAt: () => null,
    composing: () => false,
  }));
  const instance = useSdkPrimitive(triggerMenu, {
    triggers,
    editor,
    onSelect: (key) => setPicked(String(key)),
  });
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
        onSelectionChange={({ nativeEvent }) => {
          caret.current = nativeEvent.selection;
          emit({ type: "selection" });
        }}
        onChangeText={(next) => {
          const previous = text.current;
          let start = 0,
            from = previous.length,
            to = next.length;
          while (start < from && start < to && previous[start] === next[start])
            start++;
          while (
            from > start &&
            to > start &&
            previous[from - 1] === next[to - 1]
          ) {
            from--;
            to--;
          }
          text.current = next;
          caret.current = { start: to, end: to };
          setValue(next);
          emit({
            type: "input",
            inserted: next.slice(start, to),
            range: { start, end: from },
            user: true,
          });
        }}
      />
      {content.snapshot.open === true &&
        options.map((option) => (
          <Option key={option.value} instance={instance} option={option} />
        ))}
      <Text>메시지: {value}</Text>
      <Text>선택: {picked}</Text>
    </SafeAreaView>
  );
}
