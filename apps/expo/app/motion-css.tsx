import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@unikit-bridge/ui";
import { Text, View } from "@unikit-bridge/ui/primitives";

export default function MotionCssDemo() {
  const insets = useSafeAreaInsets();
  const [dim, setDim] = useState(false);
  return (
    <View className="flex-1 gap-4 bg-background p-8" style={{ paddingTop: insets.top + 24 }}>
      <Text className="text-lg font-bold text-foreground">CSS 모션</Text>
      <Text className="text-foreground">위 점은 CSS 키프레임으로 왕복해요.</Text>
      <View className="motion-travel h-8 w-8 rounded-full bg-primary" />
      <View className="motion-fade h-8 w-32 rounded-md bg-primary" style={{ opacity: dim ? 0.2 : 1 }} />
      <Button onPress={() => setDim(v => !v)}>{dim ? "진하게" : "흐리게"}</Button>
    </View>
  );
}
