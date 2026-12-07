import { colorScheme, mount, Scroll, setColorScheme, setTheme, signal, Text, View } from "nsh";
import { Button, Input, Switch } from "nsh/base";
import { darkTokens, lightTokens, type UnikitThemeTokens } from "../../packages/unikit/src/theme/tokens";
import { A2uiProfileDemo } from "./a2ui/A2uiDemo";
import { Catalog } from "./catalog/Catalog";
import { Updates } from "./ota/Updates";

function nativeTokens(tokens: UnikitThemeTokens) {
  return Object.fromEntries(
    Object.entries(tokens).map(([name, value]) => [
      name.slice(2),
      name === "--radius" ? value : `hsl(${value})`,
    ]),
  );
}

type Profile = { name: string; notifications: boolean };

const screens = ["Settings", "Catalog", "A2UI", "Updates"] as const;
type Screen = (typeof screens)[number];

const switchClass = "min-h-11 shrink-0 items-center justify-center rounded-(--radius) focus-visible:ring-2 focus-visible:ring-ring";
const trackClass = "h-6 w-11 justify-center rounded-full border border-muted-foreground bg-input p-0.5 checked:border-primary checked:bg-primary";
const thumbClass = "size-4 rounded-full bg-muted-foreground checked:translate-x-5 checked:bg-primary-foreground";

function App() {
  const screen = signal<Screen>("Settings");
  const name = signal("");
  const notifications = signal(false);
  const applied = signal<Profile | null>(null);
  const dark = () => colorScheme() === "dark";
  const canApply = () => {
    const nextName = name().trim();
    const current = applied();
    return nextName.length > 0 && (!current || current.name !== nextName || current.notifications !== notifications());
  };
  const apply = () => {
    if (canApply()) applied.set({ name: name().trim(), notifications: notifications() });
  };

  return (
    <View
      testID="settings"
      class="flex-1 bg-background pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
    >
      <View class="border-b border-border bg-background">
        <View class="w-full self-center flex-row gap-1 px-4 py-2" style={{ maxWidth: 600 }}>
          {screens.map((item) => (
            <Button
              accessibilityLabel={item}
              selected={screen() === item}
              class="min-h-11 flex-1 items-center justify-center rounded-(--radius) selected:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              onPress={() => screen.set(item)}
            >
              <Text class="text-sm font-medium text-foreground">{item}</Text>
            </Button>
          ))}
        </View>
      </View>
      {screen() === "Catalog" && <Catalog />}
      {screen() === "A2UI" && (
        <Scroll class="flex-1">
          <View class="w-full self-center gap-3 p-6" style={{ maxWidth: 544 }}>
            <Text role="header" accessibilityLevel={1} class="text-3xl font-semibold text-foreground">A2UI</Text>
            <Text class="text-sm text-muted-foreground">A local agent sends this form using A2UI 1.0 messages.</Text>
            <A2uiProfileDemo />
          </View>
        </Scroll>
      )}
      <Scroll class="flex-1" style={screen() === "Updates" ? undefined : { display: "none" }}>
        <View class="w-full self-center p-6" style={{ maxWidth: 544 }}>
          <Updates />
        </View>
      </Scroll>
      <Scroll class="flex-1" style={screen() === "Settings" ? undefined : { display: "none" }}>
        <View class="w-full self-center gap-6 p-6" style={{ maxWidth: 544 }}>
          <View class="gap-1">
            <Text class="text-sm font-medium text-muted-foreground">UniKit</Text>
            <Text role="header" accessibilityLevel={1} class="text-3xl font-semibold text-foreground">Settings</Text>
            <Text class="text-sm text-muted-foreground">Set your profile and appearance for this session.</Text>
          </View>

          <View class="gap-4 rounded-(--radius) border border-border bg-card p-4">
            <Text role="header" accessibilityLevel={2} class="text-lg font-semibold text-card-foreground">Profile</Text>
            <View class="gap-2">
              <Text class="text-sm font-medium text-card-foreground">Display name</Text>
              <Input
                class="h-11 rounded-(--radius) border border-muted-foreground bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
                accessibilityLabel="Display name"
                placeholder="Enter a name"
                autoComplete="off"
                maxLength={40}
                value={name()}
                onChange={({ value }) => name.set(value)}
                onSubmit={apply}
              />
            </View>
            <View class="flex-row items-center gap-4 border-t border-border pt-3">
              <View class="min-w-0 flex-1 gap-1">
                <Text class="text-sm font-medium text-card-foreground">Notifications</Text>
                <Text class="text-sm text-muted-foreground">Include alerts in the profile preview.</Text>
              </View>
              <Switch
                class={switchClass}
                trackClass={trackClass}
                thumbClass={thumbClass}
                accessibilityLabel="Notifications"
                checked={notifications()}
                onChange={({ checked }) => notifications.set(checked)}
              />
            </View>
            <Button
              class="min-h-11 items-center justify-center rounded-(--radius) bg-primary px-4 active:opacity-80 disabled:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              disabled={!canApply()}
              onPress={apply}
            >
              <Text class={canApply() ? "text-sm font-semibold text-primary-foreground" : "text-sm font-semibold text-muted-foreground"}>Apply profile</Text>
            </Button>
            <View class="gap-1 rounded-(--radius) bg-muted p-3">
              <Text class="text-sm font-medium text-foreground">Applied profile</Text>
              <Text class="text-sm text-muted-foreground">{applied()?.name ?? "No profile applied yet."}</Text>
              {applied() && <Text class="text-sm text-muted-foreground">{applied()?.notifications ? "Alerts on" : "Alerts off"}</Text>}
            </View>
          </View>

          <View class="flex-row items-center gap-4 rounded-(--radius) border border-border bg-card p-4">
            <View class="min-w-0 flex-1 gap-1">
              <Text role="header" accessibilityLevel={2} class="text-lg font-semibold text-card-foreground">Appearance</Text>
              <Text class="text-sm text-muted-foreground">{dark() ? "Dark mode" : "Light mode"}</Text>
            </View>
            <Switch
              class={switchClass}
              trackClass={trackClass}
              thumbClass={thumbClass}
              accessibilityLabel="Dark mode"
              checked={dark()}
              onChange={({ checked }) => setColorScheme(checked ? "dark" : "light")}
            />
          </View>
        </View>
      </Scroll>
    </View>
  );
}

setTheme({ cssVars: { light: nativeTokens(lightTokens), dark: nativeTokens(darkTokens) } });
mount(App);
