import * as React from "react";
import { Button, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { menubar } from "@ui-sdk/core/menubar";
import { menu } from "@ui-sdk/core/menu";
import {
  installSdkEventGlobals,
  useSdkPart,
  useSdkPrimitive,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

installSdkEventGlobals();

function Member({
  bar,
  label,
  action,
  onAction,
}: {
  bar: ReturnType<typeof menubar>;
  label: string;
  action: string;
  onAction: (action: string) => void;
}) {
  const instance = useSdkPrimitive(menu, {
    menubar: () => bar.api,
    onAction: (value) => onAction(String(value)),
  });
  const trigger = useSdkPart(instance, "trigger", { id: label });
  const content = useSdkPart(instance, "content");
  const item = useSdkPart(instance, "item", { value: action, label: action });
  const list = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  React.useLayoutEffect(() => {
    const el = item.sdkElement;
    if (!el) return;
    const scrollIntoView = () =>
      list.current?.scrollTo({ y: 0, animated: false });
    Object.assign(el, { scrollIntoView });
    return () => {
      Reflect.deleteProperty(el, "scrollIntoView");
    };
  }, [item.sdkElement]);
  return (
    <View style={{ gap: 8 }}>
      <Button
        title={label}
        onPress={() =>
          trigger.fire("click", { detail: 1, pointerType: "touch" })
        }
      />
      {content.snapshot.open === true && (
        <ScrollView ref={list} style={{ maxHeight: 48 }}>
          <Button
            title={action}
            onPress={() =>
              item.fire("click", { detail: 1, pointerType: "touch" })
            }
          />
        </ScrollView>
      )}
    </View>
  );
}

export default function MenubarCoverage() {
  const instance = useSdkPrimitive(menubar, {});
  useSdkPart(instance, "root");
  const [last, setLast] = React.useState("없음");
  return (
    <SafeAreaView
      style={{ flex: 1, padding: 16, gap: 12, backgroundColor: "white" }}
    >
      <View role="menubar" style={{ flexDirection: "row", gap: 12 }}>
        <Member
          bar={instance}
          label="파일 메뉴"
          action="새 문서"
          onAction={setLast}
        />
        <Member
          bar={instance}
          label="편집 메뉴"
          action="복사"
          onAction={setLast}
        />
      </View>
      <Text>선택: {last}</Text>
    </SafeAreaView>
  );
}
