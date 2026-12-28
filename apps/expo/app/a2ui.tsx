import { useState, type ReactNode } from "react";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { activate, editField, profileSettings, resolve, startScenario } from "@unikit-bridge/a2ui";
import { Button, Checkbox, Input } from "@unikit-bridge/ui";
import { ScrollView, Text, View } from "@unikit-bridge/ui/primitives";

export default function A2uiScreen() {
  const router = useRouter();
  const [surface, setSurface] = useState(() => startScenario(profileSettings));

  function render(id: string): ReactNode {
    const node = surface.nodes.get(id);
    if (!node) return null;
    switch (node.component) {
      case "Column":
        return <View key={id} className="gap-3">{node.children.map(render)}</View>;
      case "Text":
        return (
          <View key={id} accessibilityRole={typeof node.text === "string" ? undefined : "status"}>
            <Text className="text-sm text-card-foreground">{String(resolve(surface.model, node.text))}</Text>
          </View>
        );
      case "TextField":
        return (
          <View key={id} className="gap-1">
            <Text className="text-sm font-medium text-card-foreground">{node.label}</Text>
            <Input
              testID={`${surface.id}-${id}`}
              accessibilityLabel={node.label}
              className="h-11 border-muted-foreground"
              value={String(resolve(surface.model, node.value))}
              onChangeText={(value) => setSurface((current) => editField(current, id, value))}
            />
          </View>
        );
      case "CheckBox": {
        const label = String(resolve(surface.model, node.label));
        return (
          <View key={id} className="min-h-11 flex-row items-center gap-2">
            <Checkbox
              testID={`${surface.id}-${id}`}
              accessibilityLabel={label}
              checked={resolve(surface.model, node.value) === true}
              onCheckedChange={(checked) => setSurface((current) => editField(current, id, checked))}
            />
            <Text className="text-sm text-card-foreground">{label}</Text>
          </View>
        );
      }
      case "Button": {
        const child = surface.nodes.get(node.child);
        if (child?.component !== "Text") return null;
        return (
          <Button key={id} className="min-h-11" onPress={() => setSurface((current) => activate(current, id, profileSettings))}>
            {String(resolve(surface.model, child.text))}
          </Button>
        );
      }
    }
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName="mx-auto w-full max-w-xl gap-4 px-4 py-6"
        keyboardShouldPersistTaps="handled"
      >
        <Button variant="ghost" className="self-start" onPress={() => router.canGoBack() ? router.back() : router.replace("/")}>
          목록으로
        </Button>
        <Text className="text-2xl font-bold text-foreground">A2UI</Text>
        <View className="gap-3 rounded-2xl border border-border bg-card p-4">
          <Text className="text-lg font-semibold text-card-foreground">Profile settings</Text>
          {render("root")}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
