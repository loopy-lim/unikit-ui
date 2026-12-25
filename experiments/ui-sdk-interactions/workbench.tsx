import * as React from "react";
import { Stack } from "expo-router";
import { keep, release, unwatched } from "@ui-sdk/core/renderer";
import { TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable, ScrollView, Text, View } from "@unikit-bridge/ui/primitives";
import {
  fireSdkEvent, installSdkEventGlobals, SdkDocument, setSdkRect, typeSdkValue, useSdkPart,
  type SdkElement, type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { installNumberInputFormat, nativeCases, type NativeCase, type NumberInputCommit } from "./native-cases";
import { listCases } from "./list-cases";
import { runInteraction } from "./runner";

installSdkEventGlobals();

function Button({ name, onPress }: { name: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={name} onPress={onPress} className="min-h-11 justify-center rounded-lg border border-border bg-card px-4"><Text className="text-foreground">{name}</Text></Pressable>;
}

function Part({ instance, slot, onBind }: { instance: SdkPrimitiveInstance; slot: NativeCase["slots"][number]; onBind(name: string, element: SdkElement): void }) {
  const { sdkElement } = useSdkPart(instance, slot.name, slot.props, slot.tag);
  React.useLayoutEffect(() => {
    if (!sdkElement) return;
    SdkDocument.body.append(sdkElement);
    setSdkRect(sdkElement, 0, 0, 180, 80);
    onBind(slot.name, sdkElement);
  }, [onBind, sdkElement, slot.name]);
  return null;
}

function NativeControls({ test, leave }: { test: NativeCase; leave: () => void }) {
  const id = React.useId();
  const [lastCommit, setLastCommit] = React.useState<{
    count: number;
    value: Parameters<NumberInputCommit>[0];
    reason: Parameters<NumberInputCommit>[1];
  }>();
  const [instance] = React.useState(() => unwatched(() => test.create(`interaction-${id}`, (value, reason) => {
    setLastCommit(previous => ({ count: (previous?.count ?? 0) + 1, value, reason }));
  })));
  React.useLayoutEffect(() => keep(instance), [instance]);
  React.useEffect(() => () => { release(instance); instance.destroy(); }, [instance]);
  const parts = React.useRef<Record<string, SdkElement>>({});
  const onBind = React.useCallback((name: string, element: SdkElement) => { parts.current[name] = element; }, []);
  const [status, setStatus] = React.useState(() => test.read(instance));
  const update = () => { setStatus(test.read(instance)); };
  return <View className="gap-3">
    <Button name="Back to cases" onPress={leave} />
    <Text className="text-lg font-semibold text-foreground">{test.sdk}</Text>
    {test.slots.map(slot => <Part key={slot.name} slot={slot} instance={instance} onBind={onBind} />)}
    {test.controls.map(control => control.input
      ? <TextInput key={control.slot} accessibilityLabel={control.label} testID="sdk-interaction-input" placeholder={control.label} className="min-h-11 rounded-lg border border-border px-4 text-foreground"
          onChangeText={text => { const element = parts.current[control.slot]; if (element) typeSdkValue(element, text); update(); }} />
      : <Button key={control.slot} name={control.label} onPress={() => { const element = parts.current[control.slot]; if (element) fireSdkEvent(element, "click", { detail: 0 }); update(); }} />)}
    <Text testID="sdk-interaction-result" className="text-base text-foreground">{`${test.sdk} = ${status}`}</Text>
    {test.sdk === "number-input" && <Text className="text-base text-foreground">{lastCommit
      ? `number-input commit ${lastCommit.count} = ${lastCommit.value} (${lastCommit.reason})`
      : "number-input commit = none"}</Text>}
  </View>;
}

export default function InteractionWorkbench() {
  const [index, setIndex] = React.useState<number>();
  const [report, setReport] = React.useState<string[]>();
  const [busy, setBusy] = React.useState(false);
  const { top, bottom } = useSafeAreaInsets();
  async function runListCases() {
    setBusy(true);
    setReport(undefined);
    const results: string[] = [];
    for (const test of listCases) {
      try { results.push(`${test.sdk}: passed (${await runInteraction(test)})`); }
      catch (error) { results.push(`${test.sdk}: failed (${String(error)})`); }
    }
    for (const row of results) console.info(`UI_SDK_EVENT ${row}`);
    setReport(results);
    setBusy(false);
  }
  return <>
    <Stack.Screen options={{ headerShown: false }} />
    <ScrollView key={index ?? "cases"} className="flex-1 bg-background" keyboardShouldPersistTaps="handled">
      <View className="gap-3 px-5" style={{ paddingTop: top + 12, paddingBottom: bottom + 16 }}>
        <Text className="text-xl font-semibold text-foreground">UI SDK Interaction Workbench</Text>
        {index === undefined ? <>
          {nativeCases.map((test, i) => <Button key={test.sdk} name={`Case ${test.sdk}`} onPress={() => {
            if (test.sdk === "number-input") installNumberInputFormat();
            setIndex(i);
          }} />)}
          {!busy && <Button name="Run SDK event scenarios" onPress={() => void runListCases()} />}
          {busy && <Text className="text-foreground">Running scenarios</Text>}
          {report && <><Text className="text-foreground">{`SDK event scenarios: ${report.filter(row => row.includes(": passed")).length}/${report.length}`}</Text>{report.map(row => <Text key={row} className="text-foreground">{row}</Text>)}</>}
        </> : <NativeControls key={index} test={nativeCases[index]} leave={() => setIndex(undefined)} />}
      </View>
    </ScrollView>
  </>;
}
