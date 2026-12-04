import * as React from "react";
import { AccessibilityInfo, Button, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { File } from "expo-file-system";
import { fileInput } from "@ui-sdk/core/file-input";
import {
  setSdkElementFormMode,
  useSdkPart,
  useSdkPrimitive,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

function PickedFile({
  instance,
  file,
}: {
  instance: SdkPrimitiveInstance;
  file: File;
}) {
  const remove = useSdkPart(instance, "item-remove", {
    file,
    value: file.name,
  });
  const [preview, setPreview] = React.useState("");
  React.useEffect(() => {
    let live = true;
    file.text().then(
      (text) => {
        if (live) setPreview(text.slice(0, 64).trim());
      },
      () => {
        if (live) setPreview("읽기 실패");
      },
    );
    return () => {
      live = false;
    };
  }, [file]);
  return (
    <>
      <Text>내용: {preview}</Text>
      <Button title="선택 제거" onPress={remove.press} />
    </>
  );
}

export default function FileCoverage() {
  React.useLayoutEffect(() => {
    setSdkElementFormMode(true);
    return () => setSdkElementFormMode(false);
  }, []);
  const [result, setResult] = React.useState("대기");
  const instance = useSdkPrimitive(fileInput, {
    maxSize: 4096,
    announcement: ({ added, removed }) => {
      AccessibilityInfo.announceForAccessibility(
        `파일 ${added.length}개 추가, ${removed.length}개 제거`,
      );
      return "";
    },
    onReject: () => setResult("4 KiB 이하의 텍스트 파일만 선택하세요"),
    onValueChange: (_, details) => setResult(details.reason),
  });
  const root = useSdkPart(instance, "root");
  const input = useSdkPart(instance, "input");
  const trigger = useSdkPart(instance, "trigger");
  const el = input.sdkElement;
  React.useEffect(() => {
    if (!el) return;
    let live = true;
    const pick = async () => {
      const picked = await File.pickFileAsync({ mimeTypes: ["text/plain"] });
      if (!live) return;
      if (picked.canceled) {
        setResult("선택 안 함");
        return;
      }
      Object.assign(el, { files: [picked.result] });
      input.fire("change");
    };
    el.click = () => {
      void pick().catch((error) => {
        if (live) setResult(String(error));
      });
    };
    return () => {
      live = false;
      Reflect.deleteProperty(el, "click");
    };
  }, [el, input.fire]);
  const files = root.snapshot.value as File[];
  return (
    <SafeAreaView
      style={{ flex: 1, padding: 16, gap: 12, backgroundColor: "white" }}
    >
      <Button title="텍스트 파일 선택" disabled={!el} onPress={trigger.press} />
      <Text>선택 수: {files.length}</Text>
      <Text>결과: {result}</Text>
      {files.map((file) => (
        <PickedFile key={file.uri} instance={instance} file={file} />
      ))}
    </SafeAreaView>
  );
}
