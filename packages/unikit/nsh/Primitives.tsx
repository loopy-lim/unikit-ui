import { Text, View, type JSX } from "nsh";
import { Button, Input, type InputProps } from "nsh/base";

type Slot = { children?: JSX.Element };
export const frame = "rounded-(--radius) border border-border bg-card p-4 gap-3";
export const control =
  "min-h-11 justify-center rounded-(--radius) border border-border bg-background px-3 focus-visible:ring-2 focus-visible:ring-ring";
export const row = "flex-row flex-wrap items-center gap-2";
export const panel = "rounded-(--radius) border border-border bg-popover p-3 gap-2";
export function Body(p: Slot) {
  return <Text class="text-sm text-foreground">{p.children}</Text>;
}
export function Label(p: Slot) {
  return <Text class="text-sm font-semibold text-foreground">{p.children}</Text>;
}
export function Hint(p: Slot) {
  return <Text class="text-sm text-muted-foreground">{p.children}</Text>;
}
export function Action(p: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Button
      class={control + " active:bg-accent disabled:opacity-50"}
      accessibilityLabel={p.label}
      disabled={p.disabled}
      onPress={p.onPress}
    >
      <Label>{p.label}</Label>
    </Button>
  );
}
export function Card(p: Slot & { title: string; detail?: string }) {
  return (
    <View class={frame}>
      <Text role="header" accessibilityLevel={2} class="text-lg font-semibold text-card-foreground">
        {p.title}
      </Text>
      {p.detail && <Hint>{p.detail}</Hint>}
      {p.children}
    </View>
  );
}
export function Field(p: Slot & { label: string }) {
  return (
    <View class="gap-1">
      <Label>{p.label}</Label>
      {p.children}
    </View>
  );
}
export function TextField(p: InputProps) {
  return <Input class={control + " text-foreground placeholder:text-muted-foreground"} {...p} />;
}
export function Textarea(p: InputProps) {
  return <TextField {...p} multiline style={{ minHeight: 76 }} />;
}
export function ButtonGroup(p: Slot) {
  return (
    <View role="group" class={row}>
      {p.children}
    </View>
  );
}
export function InputGroup(p: Slot) {
  return (
    <View class="flex-row items-center gap-2 rounded-(--radius) border border-input bg-background px-3">
      {p.children}
    </View>
  );
}
export function Badge(p: Slot) {
  return (
    <View class="self-start rounded-full bg-primary px-3 py-1">
      <Text class="text-xs font-semibold text-primary-foreground">{p.children}</Text>
    </View>
  );
}
export function Separator() {
  return <View class="h-px bg-border" />;
}
export function Alert(p: Slot & { title: string }) {
  return (
    <View role="alert" class={frame}>
      <Label>{p.title}</Label>
      <Body>{p.children}</Body>
    </View>
  );
}
export function Kbd(p: Slot) {
  return (
    <Text class="self-start rounded border border-border bg-muted px-2 py-1 font-mono text-muted-foreground">
      {p.children}
    </Text>
  );
}
export function Empty(p: { title: string; description: string }) {
  return (
    <View class="items-center gap-1 rounded-(--radius) border border-dashed border-border p-4">
      <Label>{p.title}</Label>
      <Hint>{p.description}</Hint>
    </View>
  );
}
export function Item(p: { title: string; detail: string; leading?: JSX.Element; trailing?: JSX.Element }) {
  return (
    <View class="flex-row items-center gap-3 py-2">
      {p.leading}
      <View class="min-w-0 flex-1 gap-1">
        <Label>{p.title}</Label>
        <Hint>{p.detail}</Hint>
      </View>
      {p.trailing}
    </View>
  );
}
export function AspectRatio(p: Slot & { ratio: number }) {
  return (
    <View
      class="w-full items-center justify-center rounded-(--radius) bg-accent"
      style={{ aspectRatio: p.ratio }}
    >
      {p.children}
    </View>
  );
}
export function Skeleton() {
  return <View accessibilityElementsHidden class="h-4 w-32 rounded bg-muted animate-pulse" />;
}
export function Spinner(p: { label: string }) {
  return (
    <View
      role="progressbar"
      accessibilityLabel={p.label}
      class="size-5 rounded-full border-2 border-muted border-t-primary animate-spin"
    />
  );
}
export function Direction(p: Slot & { rtl: boolean }) {
  return <View style={{ direction: p.rtl ? "rtl" : "ltr" }}>{p.children}</View>;
}
export function Marker(p: Slot) {
  return (
    <View class="flex-row items-center gap-2">
      <View class="h-px flex-1 bg-border" />
      <Hint>{p.children}</Hint>
      <View class="h-px flex-1 bg-border" />
    </View>
  );
}
export function Bubble(p: Slot) {
  return (
    <View class="rounded-(--radius) bg-secondary px-3 py-2">
      <Text class="text-secondary-foreground">{p.children}</Text>
    </View>
  );
}
export function Message(p: Slot & { author: string; outgoing?: boolean }) {
  return (
    <View class={p.outgoing ? "items-end gap-1" : "items-start gap-1"}>
      <Label>{p.author}</Label>
      {p.children}
    </View>
  );
}
export function Attachment(p: Slot & {
  name: string;
  description: string;
  media?: JSX.Element;
  onRemove?: () => void;
  removeLabel?: string;
}) {
  return (
    <View class="gap-2">
      <Item
        title={p.name}
        detail={p.description}
        leading={p.media}
        trailing={p.onRemove && <Action label={p.removeLabel ?? "Remove file"} onPress={p.onRemove} />}
      />
      {p.children}
    </View>
  );
}
