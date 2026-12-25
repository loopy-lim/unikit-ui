import { Link } from "expo-router";
import { Pressable, ScrollView, Text, View } from "@unikit-bridge/ui/primitives";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const routes = [
  "uisdk-native-surfaces", "uisdk-disclosure", "uisdk-toggle", "uisdk-press", "uisdk-dialog",
  "uisdk-form", "uisdk-popover", "uisdk-roving", "uisdk-slider", "sdk-interaction-workbench",
] as const;

export default function AuditHub() {
  const { top, bottom } = useSafeAreaInsets();
  return <ScrollView className="flex-1 bg-background">
    <View className="gap-2 px-5" style={{ paddingTop: top + 10, paddingBottom: bottom + 12 }}>
      <Text className="text-lg font-semibold text-foreground">UI SDK Test Hub</Text>
      {routes.map(route => <Link key={route} href={`./${route}`} asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={`Open ${route}`} className="min-h-10 justify-center rounded-md border border-border px-3">
          <Text className="text-sm text-foreground">{`Open ${route}`}</Text>
        </Pressable>
      </Link>)}
    </View>
  </ScrollView>;
}
