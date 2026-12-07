import { signal, View, type JSX } from "nsh";
import {
  AlertDialog,
  Command,
  ContextMenu,
  Dialog,
  HoverCard,
  Menu,
  MenuItem,
  Popover,
  Sheet,
  Tooltip,
} from "nsh/base";
import { Action, Body, Card, control, Hint, Label, panel, row } from "./Primitives";

import { MenuBar } from "./DesktopNavigation";
export { MenuBar } from "./DesktopNavigation";
export { NotificationSample } from "./DesktopFeedback";

function Trigger(p: { label: string }) {
  return (
    <View class={control}>
      <Label>{p.label}</Label>
    </View>
  );
}
export function Drawer(p: { open: boolean; onOpen: (open: boolean) => void; children?: JSX.Element }) {
  return (
    <Sheet
      side="bottom"
      open={p.open}
      detents={["medium", "large"]}
      closeOnSwipe
      grabber
      onOpenChange={({ open }) => p.onOpen(open)}
      popupClass={panel}
      accessibilityLabel="Review drawer"
    >
      {p.children}
    </Sheet>
  );
}
export function OverlaySample() {
  const surface = signal("");
  const result = signal("No decision yet");
  const sync = (name: string, open: boolean) => {
    if (open) surface.set(name);
    else if (surface() === name) surface.set("");
  };
  return (
    <View class="gap-4">
      <Card title="Review panel" detail="Dialog · Alert dialog · Sheet · Drawer">
        <View class={row}>
          {["Dialog", "Sheet", "Drawer"].map((name) => (
            <Action label={`Open ${name.toLowerCase()}`} onPress={() => surface.set(name)} />
          ))}
        </View>
        <Dialog
          open={surface() === "Dialog"}
          onOpenChange={({ open }) => sync("Dialog", open)}
          accessibilityLabel="Review dialog"
          class={panel}
        >
          <Label>Review summary</Label>
          <Body>No changes have been submitted.</Body>
          <Action label="Close dialog" onPress={() => surface.set("")} />
        </Dialog>
        <Sheet
          side="right"
          open={surface() === "Sheet"}
          onOpenChange={({ open }) => sync("Sheet", open)}
          popupClass={panel}
          accessibilityLabel="Review sheet"
        >
          <Label>Review settings</Label>
          <Action label="Close sheet" onPress={() => surface.set("")} />
        </Sheet>
        <Drawer open={surface() === "Drawer"} onOpen={(open) => sync("Drawer", open)}>
          <Label>Review notes</Label>
          <Hint>Drag the handle or close the drawer.</Hint>
          <Action label="Close drawer" onPress={() => surface.set("")} />
        </Drawer>
        <Action
          label="Request approval"
          onPress={async () => {
            const { action } = await AlertDialog.show({
              title: "Approve proof?",
              description: "This only updates the sample.",
              actions: [
                { id: "later", label: "Not now", role: "cancel" },
                { id: "approve", label: "Approve" },
              ],
            });
            result.set(action === "approve" ? "Proof approved" : "Approval deferred");
          }}
        />
        <Body>{result()}</Body>
      </Card>
      <Card title="Annotations" detail="Popover · Hover card · Tooltip">
        <Popover trigger={<Trigger label="Proof metadata" />} popupClass={panel}>
          <Body>Revision 3 · Studio</Body>
        </Popover>
        <HoverCard trigger={<Trigger label="@mira" />} popupClass={panel}>
          <Body>Mira Chen · Art director</Body>
        </HoverCard>
        <View
          class={control}
          focusable
          tooltip={
            <Tooltip class={panel}>
              <Body>Changes stay in this session.</Body>
            </Tooltip>
          }
        >
          <Label>About this sample</Label>
        </View>
        <Hint>Hover or focus for annotations on pointer and keyboard hosts.</Hint>
      </Card>
    </View>
  );
}
export function MenuSample() {
  const selected = signal("No command selected");
  const choose = (value: string) => selected.set(`Selected: ${value}`);
  return (
    <View class="gap-4">
      <Card title="File actions" detail="Dropdown menu · Context menu · Menubar">
        <Menu trigger={<Trigger label="File actions" />} popupClass={panel}>
          {["Rename", "Duplicate"].map((v) => (
            <MenuItem class={control} onSelect={() => choose(v)}>
              <Body>{v}</Body>
            </MenuItem>
          ))}
        </Menu>
        <ContextMenu
          trigger={<Trigger label="Proof file" />}
          popupClass={panel}
          title="Proof file"
          items={[{ id: "Pin", label: "Pin file" }]}
          onSelect={({ id }) => choose(id)}
        >
          <MenuItem class={control} onSelect={() => choose("Pin")}>
            <Body>Pin file</Body>
          </MenuItem>
        </ContextMenu>
        <Hint>Right-click or hold the file for its context menu.</Hint>
        <MenuBar
          groups={[
            { label: "File", items: ["New proof", "Archive proof"] },
            { label: "Edit", items: ["Select all"] },
          ]}
          onChoose={choose}
        />
        <Hint>Left and Right move between menu headings. Open a menu, then Tab to its commands.</Hint>
      </Card>
      <Card title="Command palette" detail="Command">
        <Command
          accessibilityLabel="Studio commands"
          items={[
            { id: "New proof", label: "New proof" },
            { id: "Export notes", label: "Export notes" },
          ]}
          placeholder="Find an action"
          onSelect={({ id }) => choose(id)}
          class="h-40"
          searchClass={control + " text-foreground"}
          itemClass={control + " text-foreground focus:bg-accent"}
          empty={<Hint>No matching action</Hint>}
        />
      </Card>
      <Label>{selected()}</Label>
    </View>
  );
}
