import { setTheme, Text } from "nsh";
import { Button as NativeButton } from "nsh/base";
import { darkTokens, lightTokens, type UnikitThemeTokens } from "../src/theme/tokens";

function nativeTokens(tokens: UnikitThemeTokens) {
  return Object.fromEntries(Object.entries(tokens).map(([name, value]) => [
    name.slice(2), name === "--radius" ? value : `hsl(${value})`,
  ]));
}

export function applyTheme(): void {
  setTheme({ cssVars: { light: nativeTokens(lightTokens), dark: nativeTokens(darkTokens) } });
}

export function Button(props: { title: string; onPress: () => void }) {
  return (
    <NativeButton accessibilityLabel={props.title} onPress={props.onPress} class="min-h-11 items-center justify-center rounded-(--radius) bg-primary px-4 focus-visible:ring-2 focus-visible:ring-ring">
      <Text class="text-sm font-medium text-primary-foreground">{props.title}</Text>
    </NativeButton>
  );
}
