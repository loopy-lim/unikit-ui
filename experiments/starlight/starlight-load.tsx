import { requireNativeView, requireOptionalNativeModule } from "expo";
import { useLocalSearchParams } from "expo-router";
import { memo, useCallback, useRef, useState } from "react";
import { FlatList, ScrollView, StyleSheet, type NativeSyntheticEvent, type ViewProps, View } from "react-native";
import { Pressable, Text } from "@unikit-bridge/ui/primitives";

type RowProps = ViewProps & {
  labels: string[];
  reverse: boolean;
  onChoose(event: NativeSyntheticEvent<{ index: number }>): void;
};

const NativeRow = requireOptionalNativeModule("UniKitStarlight")
  ? requireNativeView<RowProps>("UniKitStarlight") : null;
const rows = Array.from({ length: 64 }, (_, i) => ["일간", "주간", "월간"].map(s => `${i + 1} ${s}`));
const initialRows = 16;
const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 16, paddingVertical: 32, backgroundColor: "white" },
  row: { height: 52, flexDirection: "row", gap: 8 },
  cell: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#e7e7e7" },
});

const Row = memo(function Row({ index, native, choose, ready }: {
  index: number; native: boolean; choose: (s: string) => void; ready?: () => void;
}) {
  const labels = rows[index]!;
  return <View onLayout={ready} collapsable={false}>
    {native && NativeRow ? <NativeRow labels={labels} reverse={false} style={styles.row}
      onChoose={({ nativeEvent }) => choose(labels[nativeEvent.index]!)} /> :
      <View style={styles.row}>{labels.map(label => (
        <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} style={styles.cell} onPress={() => choose(label)}>
          <Text className="text-black">{label}</Text>
        </Pressable>
      ))}</View>}
  </View>;
});

const key = (labels: string[]) => labels[0]!;
const layout = (_: unknown, index: number) => ({ index, length: 52, offset: 52 * index });

export default function StarlightLoad() {
  const { engine, list } = useLocalSearchParams<{ engine: string; list: string }>();
  const native = engine === "starlight";
  const virtual = list === "windowed";
  const [selected, choose] = useState("없음");
  const start = useRef(performance.now());
  const marked = useRef(false);
  const ready = useCallback(() => {
    if (marked.current) return;
    marked.current = true;
    console.info(`SEGMENT_LAYOUT ${engine} ${list} ${Math.round(performance.now() - start.current)}`);
  }, [engine, list]);
  const render = useCallback(({ index }: { index: number }) => (
    <Row key={index} index={index} native={native} choose={choose} ready={index === (virtual ? initialRows : rows.length) - 1 ? ready : undefined} />
  ), [native, virtual, ready]);
  if (native && !NativeRow) return <Text>Starlight 실험 바이너리가 필요해요.</Text>;
  return <View style={styles.page}>
    <Text accessibilityRole="heading">{`실험: ${engine} ${list}`}</Text>
    <Text>{`선택: ${selected}`}</Text>
    {virtual ? <FlatList data={rows} renderItem={render} keyExtractor={key} initialNumToRender={initialRows}
      maxToRenderPerBatch={8} windowSize={5} getItemLayout={layout} /> :
      <ScrollView>{rows.map((_, index) => render({ index }))}</ScrollView>}
  </View>;
}
