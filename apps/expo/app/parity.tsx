import { SafeAreaView } from "react-native-safe-area-context";
import { Button, useUnikitTheme } from "@unikit-bridge/ui";
import { ScrollView } from "@unikit-bridge/ui/primitives";
import { ParityScenario } from "../../../fixtures/parity/scenario";

export default function ParityPage() {
  const { toggleColorScheme } = useUnikitTheme();
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerClassName="gap-3 px-4 py-6">
        <ParityScenario footer={(
          <Button variant="outline" onPress={toggleColorScheme}>
            테마 전환
          </Button>
        )} />
      </ScrollView>
    </SafeAreaView>
  );
}
