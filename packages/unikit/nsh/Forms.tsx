import { View, type JSX } from "nsh";
import { Select } from "nsh/base";
import { Action, Alert, Body, control, panel } from "./Primitives";

export function Form(p: {
  children?: JSX.Element;
  error?: string;
  submitLabel: string;
  onSubmit: () => void;
}) {
  return (
    <View role="group" class="gap-3">
      {p.children}
      {!!p.error && <Alert title="Check the form">{p.error}</Alert>}
      <Action label={p.submitLabel} onPress={p.onSubmit} />
    </View>
  );
}
export function NativeSelect(p: {
  items: { title: string; value: string; group?: string; disabled?: boolean }[];
  disabled?: boolean;
  value: string;
  label: string;
  onChange: (next: string) => void;
}) {
  return (
    <Select
      accessibilityLabel={p.label}
      items={p.items}
      value={p.value}
      disabled={p.disabled}
      onChange={({ value }) => value != null && p.onChange(value)}
      popupClass={panel}
      itemClass="min-h-11 text-foreground focus:bg-accent disabled:opacity-50"
      groupClass="text-sm font-semibold text-muted-foreground"
      trigger={<View class={control}><Body>{p.items.find((item) => item.value === p.value)?.title}</Body></View>}
    />
  );
}
