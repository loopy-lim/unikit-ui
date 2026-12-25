import { useLocalSearchParams } from "expo-router";
import { useRef } from "react";
import { View, Text } from "@unikit-bridge/ui/primitives";

const ids = Array.from({ length: 96 }, (_, i) => i);
export default function MotionLoad() {
  const { mode } = useLocalSearchParams<{ mode: "css" | "preset" }>();
  const start = useRef(performance.now());
  const marker = useRef(false);
  return <View className="flex-1 bg-background px-4 py-12">
    <Text className="text-foreground">{`Motion load ${mode}`}</Text>
    <View className="flex-row flex-wrap gap-1">
      {ids.map(i => <View key={i} className={mode === "css" ? "motion-pulse-bench h-6 w-6 bg-primary" : "animate-pulse h-6 w-6 bg-primary"}
        onLayout={i !== 95 ? undefined : () => { if (!marker.current) { marker.current = true; console.info(`MOTION_READY ${mode} ${Math.round(performance.now() - start.current)}`); } }} />)}
    </View>
  </View>;
}
