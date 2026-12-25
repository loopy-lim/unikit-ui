import { computed, signal, Text, View, type JSX } from "nsh";
import { Button, Checkbox, Input } from "nsh/base";
import { activate, editField, fieldLimit, profileSettings, resolve, startScenario, type Scenario } from "@unikit-bridge/a2ui";
import { initialMessages, loopback } from "./loopback";

function A2uiSurface(p: { title: string; scenario: Scenario }) {
  const surface = signal(startScenario(p.scenario));
  const nodes = computed(() => surface().nodes);
  const model = computed(() => surface().model);

  function render(id: string): JSX.Element {
    const node = nodes().get(id);
    if (!node) return null;
    switch (node.component) {
      case "Column": return <View class="gap-3">{node.children.map(render)}</View>;
      case "Text": return (
        <Text accessibilityLiveRegion={typeof node.text === "string" ? undefined : "polite"} class="text-sm text-card-foreground">
          {String(resolve(model(), node.text))}
        </Text>
      );
      case "TextField": return (
        <View class="gap-1">
          <Text class="text-sm font-medium text-card-foreground">{node.label}</Text>
          <Input
            class="h-11 rounded-(--radius) border border-muted-foreground bg-background px-3 text-foreground focus:ring-2 focus:ring-ring"
            accessibilityLabel={node.label}
            maxLength={fieldLimit}
            value={String(resolve(model(), node.value))}
            onChange={({ value }) => surface.update((current) => editField(current, id, value))}
          />
        </View>
      );
      case "CheckBox": {
        const checked = () => resolve(model(), node.value) === true;
        const label = () => String(resolve(model(), node.label));
        return (
          <Checkbox
            class="min-h-11 flex-row items-center gap-2 focus-visible:ring-2 focus-visible:ring-ring"
            indicatorClass="size-5 items-center justify-center rounded border border-muted-foreground checked:border-primary checked:bg-primary"
            indicator={<Text class="text-primary-foreground">{checked() ? "✓" : ""}</Text>}
            accessibilityLabel={label()}
            checked={checked()}
            onChange={({ checked }) => surface.update((current) => editField(current, id, checked))}
          >
            <Text class="text-sm text-card-foreground">{label()}</Text>
          </Checkbox>
        );
      }
      case "Button": {
        const label = nodes().get(node.child);
        if (label?.component !== "Text") return null;
        return (
          <Button
            class="min-h-11 items-center justify-center rounded-(--radius) bg-primary px-4 focus-visible:ring-2 focus-visible:ring-ring"
            onPress={() => surface.set(activate(surface(), id, p.scenario))}
          >
            <Text class="font-semibold text-primary-foreground">{String(resolve(model(), label.text))}</Text>
          </Button>
        );
      }
    }
  }

  return (
    <View class="gap-3 rounded-(--radius) border border-border bg-card p-4">
      <Text role="header" accessibilityLevel={2} class="text-lg font-semibold text-card-foreground">{p.title}</Text>
      {render("root")}
    </View>
  );
}

const greeting = { messages: initialMessages, dispatch: loopback };

export function A2uiDemo() {
  return <A2uiSurface title="A2UI greeting" scenario={greeting} />;
}

export function A2uiProfileDemo() {
  return <A2uiSurface title="Profile settings" scenario={profileSettings} />;
}
