import { requireNativeView, requireOptionalNativeModule } from "expo";
import { useState } from "react";
import { type NativeSyntheticEvent, type ViewProps } from "react-native";
import { Button } from "@unikit-bridge/ui";
import { Text, View } from "@unikit-bridge/ui/primitives";

type RowProps = ViewProps & {
  labels: string[];
  reverse: boolean;
  onChoose(event: NativeSyntheticEvent<{ index: number }>): void;
};

const SegmentRow = requireOptionalNativeModule("UniKitStarlight")
  ? requireNativeView<RowProps>("UniKitStarlight") : null;
const labels = ["일간", "주간", "월간"];

export default function StarlightLab() {
  const [selected, select] = useState(0);
  const [reverse, setReverse] = useState(false);
  const [narrow, setNarrow] = useState(false);
  if (!SegmentRow) return <Text>Starlight 실험 바이너리가 필요해요.</Text>;
  return (
    <View className="flex-1 gap-4 bg-background px-4 py-12">
      <Text className="text-lg font-bold text-foreground">Starlight 기간 선택</Text>
      <SegmentRow labels={labels} reverse={reverse} style={{ width: narrow ? "75%" : "100%", height: 52 }}
        onChoose={({ nativeEvent }) => select(nativeEvent.index)} />
      <Text className="text-foreground">{`선택: ${labels[selected]}`}</Text>
      <Button onPress={() => setReverse(!reverse)}>순서 전환</Button>
      <Button onPress={() => setNarrow(!narrow)}>너비 전환</Button>
    </View>
  );
}
