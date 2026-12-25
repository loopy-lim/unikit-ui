import { Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Pressable, Text, View } from "@unikit-bridge/ui/primitives";

const routes = [
  { path: "/parity", label: "공통 설정 화면" },
  { path: "/parity-overlays", label: "명시적 포털과 백드롭" },
  { path: "/component/calendar", label: "캘린더" },
] as const;

export default function ParityTestHome() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View className="flex-1 gap-3 bg-background p-5">
        <Text className="text-lg font-semibold text-foreground">iOS Parity Test</Text>
        {routes.map(({ path, label }) => (
          <Link key={path} href={path} asChild>
            <Pressable
              accessibilityRole="button"
              testID={`parity-route${path}`}
              className="min-h-12 justify-center rounded-md border border-border px-3"
            >
              <Text className="text-foreground">{label}</Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </SafeAreaView>
  );
}
