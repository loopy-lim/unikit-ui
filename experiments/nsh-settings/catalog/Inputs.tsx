import { Text } from "nsh";
import { Checkbox, OtpInput, Progress, Radio, RadioGroup, Slider, Switch } from "nsh/base";
import { Body, control, row } from "./Primitives";

type BooleanField = { label: string; checked: boolean; onChange: (value: boolean) => void };
export function CheckboxField(p: BooleanField) {
  return (
    <Checkbox
      checked={p.checked}
      onChange={({ checked }) => p.onChange(checked)}
      class={row + " min-h-11"}
      indicatorClass="size-5 rounded border border-border items-center justify-center checked:bg-primary"
      indicator={<Text class="text-primary-foreground">{p.checked ? "✓" : ""}</Text>}
      accessibilityLabel={p.label}
    >
      <Body>{p.label}</Body>
    </Checkbox>
  );
}
export function SwitchField(p: BooleanField) {
  return (
    <Switch
      checked={p.checked}
      onChange={({ checked }) => p.onChange(checked)}
      accessibilityLabel={p.label}
      class={row + " min-h-11"}
      trackClass="w-11 h-6 p-1 rounded-full bg-muted checked:bg-primary"
      thumbClass="size-4 rounded-full bg-muted-foreground checked:bg-primary-foreground checked:translate-x-5"
    >
      <Body>{p.label}</Body>
    </Switch>
  );
}
export function RadioChoices(p: {
  label: string;
  choices: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroup accessibilityLabel={p.label} class={row}>
      {p.choices.map((v) => (
        <Radio
          class={control + " checked:bg-accent"}
          checked={p.value === v}
          onChange={({ checked }) => checked && p.onChange(v)}
          accessibilityLabel={v}
        >
          <Body>{p.value === v ? `● ${v}` : `○ ${v}`}</Body>
        </Radio>
      ))}
    </RadioGroup>
  );
}
export function RangeSlider(p: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <Slider
      value={p.value}
      min={p.min}
      max={p.max}
      step={p.step}
      onChange={({ value }) => typeof value === "number" && p.onChange(value)}
      accessibilityLabel={p.label}
      trackClass="h-11 justify-center"
      indicatorClass="h-1 rounded bg-muted"
      rangeClass="bg-primary"
      thumbClass="size-5 rounded-full bg-primary"
    />
  );
}
export function Meter(p: { label: string; value: number }) {
  return (
    <Progress
      value={p.value}
      accessibilityLabel={p.label}
      trackClass="h-2 rounded-full bg-muted"
      indicatorClass="h-2 rounded-full bg-primary"
    />
  );
}
export function CodeInput(p: {
  label: string;
  length: number;
  onComplete: () => void;
  onChange: (value: string) => void;
}) {
  return (
    <OtpInput
      length={p.length}
      accessibilityLabel={p.label}
      class={row}
      groupClass={row}
      cellClass="size-11 rounded border border-border text-center text-foreground"
      onComplete={p.onComplete}
      onChange={({ value }) => p.onChange(value)}
    />
  );
}
