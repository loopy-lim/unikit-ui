import { signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { NotificationSample } from "./DesktopFeedback";
import { ChoicesSample, ControlsSample, FormSample } from "./Forms";
import { MenuSample, OverlaySample } from "./Overlays";
import { Action, control, Hint, Label, ScrollArea as Scroll, Toaster as CatalogToastScope } from "@unikit-bridge/ui/nsh";
import { ChartSample, EditorSample } from "./Studio";
import { ConversationSample, DataSample, LayoutSample, NavigationSample } from "./Workspace";

const chapters = [
  { title: "Contact form", note: "Validation, grouped fields and submission", sample: FormSample },
  { title: "Preferences", note: "Boolean, exclusive and range controls", sample: ControlsSample },
  { title: "Pickers", note: "Searchable choices, dates and codes", sample: ChoicesSample },
  { title: "Wayfinding", note: "Workspace routes, tabs and pages", sample: NavigationSample },
  { title: "Layouts", note: "Disclosure, covers and resizable panes", sample: LayoutSample },
  { title: "Conversation", note: "Messages, participants and files", sample: ConversationSample },
  { title: "Release data", note: "Tables and loading states", sample: DataSample },
  { title: "Overlays", note: "Modal panels and anchored annotations", sample: OverlaySample },
  { title: "Menus", note: "File menus and searchable commands", sample: MenuSample },
  { title: "Notifications", note: "Stacked, dismissible status messages", sample: NotificationSample },
  { title: "Charts", note: "Explore a native plot", sample: ChartSample },
  { title: "Editor", note: "Format a native rich-text document", sample: EditorSample },
];
export function Catalog() {
  const current = signal(-1);
  return (
    <CatalogToastScope>
      <View testID="native-catalog" class="flex-1 bg-background">
      {current() < 0 ? (
        <Scroll class="flex-1">
          <View class="w-full self-center gap-3 p-4" style={{ maxWidth: 600 }}>
            <Text class="text-xs font-semibold text-muted-foreground">UNIKIT / PATTERN LIBRARY</Text>
            <Text role="header" accessibilityLevel={1} class="text-3xl font-semibold text-foreground">
              Native catalog
            </Text>
            <Hint>
              Try native compositions by workflow. Samples demonstrate core interactions, not the full UniKit
              prop API.
            </Hint>
            {chapters.map((c, i) => (
              <Button
                class={control + " gap-1 py-3"}
                accessibilityLabel={c.title}
                onPress={() => current.set(i)}
              >
                <Label>{c.title}</Label>
                <Hint>{c.note}</Hint>
              </Button>
            ))}
          </View>
        </Scroll>
      ) : (
        <View class="flex-1">
          <View class="flex-row items-center gap-3 border-b border-border p-2">
            <Action label="All samples" onPress={() => current.set(-1)} />
            <Text role="header" accessibilityLevel={1} class="text-lg font-semibold text-foreground">
              {chapters[current()]?.title}
            </Text>
          </View>
          <Scroll class="flex-1">
            <View class="w-full self-center gap-4 p-4" style={{ maxWidth: 600 }}>
              {chapters[current()]?.sample()}
            </View>
          </Scroll>
        </View>
      )}
      </View>
    </CatalogToastScope>
  );
}
