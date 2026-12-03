import * as React from "react";
import { AccessibilityInfo, Image, PanResponder, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colorPicker } from "@ui-sdk/core/color-picker";
import { label } from "@ui-sdk/core/label";
import { scrollArea } from "@ui-sdk/core/scroll-area";
import { createOverlays } from "@ui-sdk/core/overlays";
import { createToaster, toastRegion } from "@ui-sdk/core/toast";
import {
  SdkDocument,
  SdkElement,
  dispatchSdkDocumentEvent,
  fireSdkEvent,
  installSdkEventGlobals,
  sdkCanvasDataUri,
  setSdkRect,
  setSdkScrollContent,
  setSdkScrollOffset,
  useSdkPart,
  useSdkPrimitive,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { Pressable, ScrollView, Text, View, type BridgeScrollViewRef } from "@unikit-bridge/ui/primitives";

installSdkEventGlobals();

const axes = { x: "chroma", y: "lightness" };
const vertical = { orientation: "vertical" };
const sections = ["색상", "스크롤", "토스트", "라벨"] as const;

function Action({ label, onPress, selected }: { label: string; onPress: () => void; selected?: boolean }) {
  return (
    <Pressable accessibilityRole="button" aria-pressed={selected} onPress={onPress} className={`min-h-11 items-center justify-center rounded-md border border-border px-3 active:bg-muted ${selected ? "bg-muted" : "bg-card"}`}>
      <Text className="text-sm font-medium text-foreground">{label}</Text>
    </Pressable>
  );
}

function ColorPickerDemo() {
  const instance = useSdkPrimitive(colorPicker, { space: "oklch", defaultValue: "#4f46e5" });
  const root = useSdkPart(instance, "root");
  const area = useSdkPart(instance, "area", axes);
  const canvas = useSdkPart(instance, "area-canvas", axes, "canvas");
  const [uri, setUri] = React.useState<string>();
  const [loaded, setLoaded] = React.useState(false);
  React.useEffect(() => canvas.sdkElement?.canvas?.subscribe(frame => setUri(sdkCanvasDataUri(frame))), [canvas.sdkElement]);
  const tracking = React.useRef({ element: area.sdkElement, x: 0, y: 0 });
  tracking.current.element = area.sdkElement;
  const [pan] = React.useState(() => {
    const eventAt = (dx: number, dy: number, buttons: number) => ({
      clientX: tracking.current.x + dx, clientY: tracking.current.y + dy,
      pointerType: "touch" as const, pointerId: 1, button: 0, buttons, isPrimary: true,
    });
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: event => {
        const { locationX, locationY } = event.nativeEvent;
        tracking.current.x = locationX;
        tracking.current.y = locationY;
        const element = tracking.current.element;
        if (element) fireSdkEvent(element, "pointerdown", eventAt(0, 0, 1));
      },
      onPanResponderMove: (_, { dx, dy }) => dispatchSdkDocumentEvent("pointermove", eventAt(dx, dy, 1)),
      onPanResponderRelease: (_, { dx, dy }) => dispatchSdkDocumentEvent("pointerup", eventAt(dx, dy, 0)),
      onPanResponderTerminate: (_, { dx, dy }) => dispatchSdkDocumentEvent("pointercancel", eventAt(dx, dy, 0)),
    });
  });
  return (
    <View className="gap-3">
      <Text className="text-base font-semibold text-foreground">OKLCH 색상 영역</Text>
      <View testID="ui-sdk-color-area" className="h-44 overflow-hidden rounded-lg border border-border bg-muted" {...pan.panHandlers} onLayout={({ width, height }) => {
        if (area.sdkElement) setSdkRect(area.sdkElement, 0, 0, width, height);
        if (canvas.sdkElement) setSdkRect(canvas.sdkElement, 0, 0, width, height);
      }}>
        {uri && <Image pointerEvents="none" source={{ uri }} resizeMode="stretch" onLoad={() => setLoaded(true)} onError={() => setLoaded(false)} style={{ width: "100%", height: "100%" }} />}
      </View>
      <Text className="text-sm text-foreground">{loaded ? "색상 영역 표시됨" : "색상 영역 준비 중"}</Text>
      <Text testID="ui-sdk-color-value" className="text-sm text-foreground">{String(root.snapshot.value)}</Text>
    </View>
  );
}

function ScrollAreaDemo() {
  const instance = useSdkPrimitive(scrollArea, { type: "always" });
  const viewport = useSdkPart(instance, "viewport");
  const scrollbar = useSdkPart(instance, "scrollbar", vertical);
  const thumb = useSdkPart(instance, "thumb", vertical);
  const scroll = React.useRef<BridgeScrollViewRef>(null);
  const [indicator, setIndicator] = React.useState({ height: 0, offset: 0 });
  React.useLayoutEffect(() => {
    const element = viewport.sdkElement;
    if (!element) return;
    element.scrollObserver = request => scroll.current?.scrollTo(request);
    return () => { element.scrollObserver = undefined; };
  }, [viewport.sdkElement]);
  React.useLayoutEffect(() => {
    const element = scrollbar.sdkElement;
    if (!element) return;
    const resize = (property: string, value: string) => {
      const n = parseFloat(value);
      if (!Number.isFinite(n)) return;
      if (property === "--scroll-area-thumb-height") setIndicator(previous => ({ ...previous, height: n }));
      if (property === "--scroll-area-thumb-offset") setIndicator(previous => ({ ...previous, offset: n }));
    };
    for (const property of ["--scroll-area-thumb-height", "--scroll-area-thumb-offset"]) resize(property, element.style.getPropertyValue(property));
    element.style.observer = resize;
    return () => { element.style.observer = undefined; };
  }, [scrollbar.sdkElement]);
  return (
    <View className="gap-3">
      <Text className="text-base font-semibold text-foreground">스크롤 위치</Text>
      <View className="h-52 overflow-hidden rounded-lg border border-border bg-card">
        <ScrollView ref={scroll} testID="ui-sdk-scroll-viewport" className="flex-1" showsVerticalScrollIndicator={false}
          onLayout={({ width, height }) => { if (viewport.sdkElement) setSdkRect(viewport.sdkElement, 0, 0, width, height); }}
          onContentSizeChange={(width, height) => { if (viewport.sdkElement) setSdkScrollContent(viewport.sdkElement, width, height); }}
          onScroll={({ contentOffset, contentSize, layoutMeasurement }) => {
            const element = viewport.sdkElement;
            if (!element) return;
            setSdkRect(element, 0, 0, layoutMeasurement.width, layoutMeasurement.height);
            setSdkScrollContent(element, contentSize.width, contentSize.height);
            setSdkScrollOffset(element, contentOffset.x, contentOffset.y);
          }}>
          {Array.from({ length: 20 }, (_, index) => <Text key={index} className="border-b border-border px-3 py-2 text-sm text-foreground">항목 {index + 1}</Text>)}
        </ScrollView>
        <View pointerEvents="none" className="absolute inset-y-0 right-1 w-1 rounded-full bg-muted"
          onLayout={({ width, height }) => { if (scrollbar.sdkElement) setSdkRect(scrollbar.sdkElement, 0, 0, width, height); }}>
          {thumb.showing && indicator.height > 0 && <View className="w-full rounded-full bg-primary" style={{ height: indicator.height, translateY: indicator.offset }} />}
        </View>
      </View>
      <View className="flex-row gap-2">
        <Action label="위로 이동" onPress={() => instance.api.scrollToStart({ behavior: "instant" })} />
        <Action label="아래로 이동" onPress={() => instance.api.scrollToEnd({ behavior: "instant" })} />
      </View>
    </View>
  );
}

function ToastRow({ instance, item, expanded }: { instance: SdkPrimitiveInstance; item: { id: string; message: string }; expanded: boolean }) {
  const props = React.useMemo(() => ({ id: item.id }), [item.id]);
  const closeProps = React.useMemo(() => ({ id: `${item.id}-close`, toast: item.id }), [item.id]);
  const root = useSdkPart(instance, "root", props);
  const close = useSdkPart(instance, "close", closeProps, "button");
  const [content] = React.useState(() => new SdkElement("div"));
  React.useLayoutEffect(() => {
    const element = root.sdkElement;
    if (!element) return;
    element.append(content);
    SdkDocument.body.append(element);
    return () => { content.remove(); };
  }, [root.sdkElement, content]);
  React.useLayoutEffect(() => {
    content.textContent = item.message;
  }, [content, item.message]);
  if (!root.showing) return null;
  return (
    <View className="rounded-lg border border-border bg-card p-3" onLayout={({ width, height }) => {
      if (root.sdkElement) setSdkRect(root.sdkElement, 0, 0, width, height);
    }}>
      <View className="gap-2" onLayout={({ width, height }) => setSdkRect(content, 0, 0, width, height)}>
        <View className="flex-row items-center justify-between gap-2">
          <Text className="flex-1 text-sm text-foreground">{item.message}</Text>
          <Action label="알림 닫기" onPress={close.press} />
        </View>
        {expanded && <Text className="text-sm text-muted-foreground">이 기기에 변경 사항을 저장했어요.</Text>}
      </View>
    </View>
  );
}

function ToastDemo() {
  const [toaster] = React.useState(() => createToaster({ overlays: createOverlays() }));
  const instance = useSdkPrimitive(toastRegion, { toaster, shortcut: null });
  const region = useSdkPart(instance, "region");
  const list = useSdkPart(instance, "list");
  const [expanded, setExpanded] = React.useState(false);
  React.useEffect(() => SdkDocument.subscribeAnnouncements(text => AccessibilityInfo.announceForAccessibility(text)), []);
  const items = (region.snapshot.toasts ?? []) as { toast: { id: string; title: string } }[];
  return (
    <View className="gap-3">
      <Text className="text-base font-semibold text-foreground">저장 알림</Text>
      <Action label="알림 보내기" onPress={() => toaster("설정을 저장했어요", { duration: Infinity })} />
      {items.length > 0 && <Action label="알림 상세 전환" selected={expanded} onPress={() => setExpanded(value => !value)} />}
      {list.showing && items.map(({ toast }) => <ToastRow key={toast.id} instance={instance} item={{ id: toast.id, message: toast.title }} expanded={expanded} />)}
    </View>
  );
}

function LabelDemo() {
  const instance = useSdkPrimitive(label, {});
  const part = useSdkPart(instance, "root", undefined, "label");
  const [focused, setFocused] = React.useState(false);
  const ref = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const [input] = React.useState(() => new SdkElement("input"));
  const id = `${instance.id}-control`;
  React.useLayoutEffect(() => {
    const element = part.sdkElement;
    if (!element) return;
    input.id = id;
    input.focusObserver = () => ref.current?.focus();
    element.setAttribute("for", id);
    SdkDocument.body.append(element, input);
    return () => {
      input.focusObserver = undefined;
      input.blur();
      input.remove();
      element.remove();
    };
  }, [id, input, part.sdkElement]);
  return (
    <View className="gap-3">
      <Text className="text-base font-semibold text-foreground">입력 라벨</Text>
      <Action label="이름 입력에 초점 이동" onPress={part.press} />
      <TextInput ref={ref} testID="ui-sdk-label-input" accessibilityLabel="이름" placeholder="이름"
        onFocus={() => { input.focus(); setFocused(true); }}
        onBlur={() => { input.blur(); setFocused(false); }}
        className="min-h-11 rounded-lg border border-border px-3 text-foreground" />
      {focused && <Action label="입력 초점 해제" onPress={() => ref.current?.blur()} />}
      <Text className="text-sm text-foreground">{focused ? "이름 입력에 초점 있음" : "이름 입력에 초점 없음"}</Text>
    </View>
  );
}

export default function UiSdkNativeSurfaces() {
  const [section, setSection] = React.useState<typeof sections[number]>("색상");
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 gap-4 bg-background px-5" style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom }}>
      <Text accessibilityRole="heading" className="text-xl font-semibold text-foreground">UI SDK · 네이티브 표면</Text>
      <View className="flex-row gap-2">
        {sections.map(name => <Action key={name} label={name} selected={section === name} onPress={() => setSection(name)} />)}
      </View>
      {section === "색상" ? <ColorPickerDemo /> : section === "스크롤" ? <ScrollAreaDemo /> : section === "토스트" ? <ToastDemo /> : <LabelDemo />}
    </View>
  );
}
