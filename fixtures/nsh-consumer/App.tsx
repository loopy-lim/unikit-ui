import { colorScheme, mount, setColorScheme, View } from "nsh";
import { applyTheme, Button } from "@unikit-bridge/ui/nsh";

applyTheme();
setColorScheme("light");
mount(() => (
  <View testID="surface" class="bg-background">
    <Button title={colorScheme() === "dark" ? "Light mode" : "Dark mode"} onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} />
  </View>
));
