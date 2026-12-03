import { accordion } from "@ui-sdk/core/accordion";
import { collapsible } from "@ui-sdk/core/collapsible";
import {
  installSdkEventGlobals,
  useSdkPart,
  useSdkPrimitive,
  type SdkPartOutput,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { Pressable, ScrollView, Text, View } from "@unikit-bridge/ui/primitives";
import { useSafeAreaInsets } from "react-native-safe-area-context";

installSdkEventGlobals();

const ITEMS = [
  { props: { value: "sync" }, title: "기기 간 동기화", detail: "변경한 설정을 로그인한 기기에 반영해요." },
  { props: { value: "backup" }, title: "백업 주기", detail: "설정 백업은 하루에 한 번 저장돼요." },
  { props: { value: "restore", disabled: true }, title: "이전 설정 복원", detail: "저장된 백업이 필요해요." },
] as const;

function visiblePanelId(part: SdkPartOutput) {
  return part.showing && part.domAttrs.hidden === undefined ? part.domAttrs.id : undefined;
}

function DisclosureTrigger({ part, title, panel }: { part: SdkPartOutput; title: string; panel: SdkPartOutput }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      nativeID={part.domAttrs.id}
      aria-expanded={part.bridgeProps["aria-expanded"]}
      aria-controls={visiblePanelId(panel)}
      disabled={part.bridgeProps.disabled}
      onPress={part.press}
      className="min-h-12 flex-row items-center justify-between gap-3 px-4 py-3 active:bg-muted"
    >
      <Text className={part.bridgeProps.disabled ? "text-sm text-muted-foreground" : "text-sm font-medium text-foreground"}>{title}</Text>
      <Text aria-hidden className="text-sm text-muted-foreground">{part.bridgeProps["aria-expanded"] ? "−" : "+"}</Text>
    </Pressable>
  );
}

function DisclosurePanel({ part, detail }: { part: SdkPartOutput; detail: string }) {
  const id = visiblePanelId(part);
  if (!id) return null;
  return (
    <View nativeID={id} aria-labelledby={part.domAttrs["aria-labelledby"]} className="px-4 pb-4">
      <Text className="text-sm leading-5 text-muted-foreground">{detail}</Text>
    </View>
  );
}

function AccordionItem({ instance, item }: { instance: SdkPrimitiveInstance; item: typeof ITEMS[number] }) {
  const root = useSdkPart(instance, "item", item.props);
  const header = useSdkPart(instance, "header", item.props);
  const trigger = useSdkPart(instance, "trigger", item.props);
  const panel = useSdkPart(instance, "panel", item.props);
  if (!root.showing) return null;
  return (
    <View className="border-b border-border">
      {header.showing && <DisclosureTrigger part={trigger} title={item.title} panel={panel} />}
      <DisclosurePanel part={panel} detail={item.detail} />
    </View>
  );
}

function AccordionDemo() {
  const instance = useSdkPrimitive(accordion, { defaultValue: ["sync"] });
  const root = useSdkPart(instance, "root");
  if (!root.showing) return null;
  return (
    <View className="overflow-hidden rounded-xl border border-border bg-card">
      {ITEMS.map(item => <AccordionItem instance={instance} item={item} key={item.props.value} />)}
    </View>
  );
}

function CollapsibleDemo() {
  const instance = useSdkPrimitive(collapsible, {});
  const root = useSdkPart(instance, "root");
  const trigger = useSdkPart(instance, "trigger");
  const panel = useSdkPart(instance, "panel");
  if (!root.showing) return null;
  return (
    <View className="rounded-xl border border-border bg-card">
      <DisclosureTrigger part={trigger} title="동기화에 포함되는 설정" panel={panel} />
      <DisclosurePanel part={panel} detail="테마와 알림 설정을 동기화해요." />
    </View>
  );
}

export default function UisdkDisclosure() {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top, paddingBottom: bottom }}>
      <ScrollView className="flex-1">
        <View className="gap-5 px-6 py-5">
          <Text accessibilityRole="heading" className="text-xl font-semibold text-foreground">UI SDK · 열고 닫기</Text>
          <View className="gap-2">
            <Text accessibilityRole="heading" className="text-sm font-semibold text-foreground">Accordion</Text>
            <AccordionDemo />
          </View>
          <View className="gap-2">
            <Text accessibilityRole="heading" className="text-sm font-semibold text-foreground">Collapsible</Text>
            <CollapsibleDemo />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
