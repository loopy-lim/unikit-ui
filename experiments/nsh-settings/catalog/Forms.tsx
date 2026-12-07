import { signal, View, type JSX } from "nsh";
import { Calendar, Combobox, Select, Toggle, ToggleGroup } from "nsh/base";
import { createDesktopForm } from "./DesktopForms";
import { CheckboxField, CodeInput, Meter, RadioChoices, RangeSlider, SwitchField } from "./Inputs";
import {
  Action,
  Alert,
  Body,
  ButtonGroup,
  Card,
  control,
  Field,
  Hint,
  InputGroup,
  Label,
  panel,
  row,
  Textarea,
  TextField,
} from "./Primitives";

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
export function FormSample() {
  const form = createDesktopForm({ handle: "", note: "" }, ({ handle, note }) => ({
    ...(!handle.trim() ? { handle: "Enter a handle before saving." }
      : !/^[A-Za-z0-9_-]+$/.test(handle.trim()) ? { handle: "Use letters, digits, underscores or hyphens." } : {}),
    ...(note.trim().length > 80 ? { note: "Keep the studio note to 80 characters." } : {}),
  }));
  const receipt = () => {
    const saved = form.submitted();
    return saved ? `Saved @${saved.handle.trim()}${saved.note.trim() ? ` · ${saved.note.trim()}` : ""}` : "";
  };
  return (
    <Card
      title="Contact card"
      detail="Form · Field · Label · Input group · Input · Textarea · Button. Local validation only; no form-library adapter."
    >
      <Form error={Object.keys(form.errors()).length ? "Correct the marked fields and save again." : ""} submitLabel="Save contact" onSubmit={form.submit}>
        <Field label="Handle">
          <InputGroup>
            <Hint>@</Hint>
            <TextField
              class="min-h-11 flex-1 text-foreground"
              accessibilityLabel="Handle"
              value={form.values().handle}
              accessibilityHint={form.errors().handle}
              placeholder="studio"
              onChange={({ value }) => form.change("handle", value)}
              onSubmit={form.submit}
            />
          </InputGroup>
          {!!form.errors().handle && <Hint>{form.errors().handle}</Hint>}
        </Field>
        <Field label="Studio note">
          <Textarea
            accessibilityLabel="Studio note"
            value={form.values().note}
            accessibilityHint={form.errors().note}
            placeholder="What are you working on?"
            onChange={({ value }) => form.change("note", value)}
          />
          {!!form.errors().note && <Hint>{form.errors().note}</Hint>}
        </Field>
      </Form>
      <Action label="Reset contact" onPress={form.reset} />
      <Body>{receipt()}</Body>
    </Card>
  );
}
const choices = ["Sketch", "Prototype", "Release"].map((title) => ({ title, value: title }));
const groupedStages = [
  ...choices.map((item) => ({ ...item, group: item.value === "Release" ? "Shipping" : "In progress" })),
  { title: "Archived", value: "Archived", group: "Shipping", disabled: true },
];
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
export function ChoicesSample() {
  const stage = signal("Sketch");
  const tag = signal<string[]>([]);
  const code = signal("");
  const date = signal("Choose a date");
  return (
    <View class="gap-4">
      <Card title="Project stage" detail="Select · Native select · Combobox">
        <Field label="List">
          <Select
            items={choices}
            value={stage()}
            onChange={({ value }) => value && stage.set(value)}
            accessibilityLabel="Project stage"
            popupClass={panel}
            itemClass="min-h-11 text-foreground"
            trigger={
              <View class={control}>
                <Body>{stage()}</Body>
              </View>
            }
          />
        </Field>
        <Field label="Grouped stage picker">
          <NativeSelect label="Stage menu" items={groupedStages} value={stage()} onChange={(v) => stage.set(v)} />
        </Field>
        <Action label="Reset stage" disabled={stage() === "Sketch"} onPress={() => stage.set("Sketch")} />
        <Field label="Search stages">
          <Combobox
            multiple
            items={choices}
            value={tag()}
            onChange={({ value }) => tag.set(value)}
            accessibilityLabel="Stage filter"
            placeholder="Search stages"
            popupClass={panel}
            triggerButton={
              <View class={control}>
                <Body>{tag().join(", ") || "Filter by stage"}</Body>
              </View>
            }
          />
        </Field>
      </Card>
      <Card title="Verification" detail="Input OTP">
        <CodeInput
          length={4}
          label="Verification code"
          onComplete={() => code.set("Four digits entered")}
          onChange={(value) => {
            if (value.length < 4) code.set("");
          }}
        />
        <Hint>{code()}</Hint>
      </Card>
      <Card title="Review date" detail="Calendar">
        <Calendar
          defaultValue="2026-12-07"
          headerClass="flex-row items-center justify-between"
          rowClass="flex-row"
          itemClass="min-h-9 flex-1 text-center text-foreground selected:bg-accent"
          onChange={({ value }) => date.set(String(value ?? "Choose a date"))}
        />
        <Hint>{date()}</Hint>
      </Card>
    </View>
  );
}
export function ControlsSample() {
  const checks = signal(false);
  const alerts = signal(false);
  const plan = signal("Team");
  const volume = signal(40);
  const marks = signal<string[]>([]);
  return (
    <View class="gap-4">
      <Card title="Delivery" detail="Checkbox · Switch · Radio group">
        <CheckboxField label="Include source" checked={checks()} onChange={(v) => checks.set(v)} />
        <SwitchField label="Notify team" checked={alerts()} onChange={(v) => alerts.set(v)} />
        <RadioChoices
          label="Audience"
          choices={["Team", "Public"]}
          value={plan()}
          onChange={(v) => plan.set(v)}
        />
        <Hint>{`${plan()} · ${checks() ? "with source" : "no source"} · ${alerts() ? "alerts on" : "alerts off"}`}</Hint>
      </Card>
      <Card title="Preview level" detail="Slider · Progress · Button group">
        <RangeSlider
          value={volume()}
          min={0}
          max={100}
          step={10}
          onChange={(v) => volume.set(v)}
          label="Preview level"
        />
        <Meter value={volume()} label="Preview progress" />
        <Label>{`${volume()}%`}</Label>
        <ButtonGroup>
          <Action
            label="Less"
            disabled={volume() === 0}
            onPress={() => volume.set(Math.max(0, volume() - 10))}
          />
          <Action
            label="More"
            disabled={volume() === 100}
            onPress={() => volume.set(Math.min(100, volume() + 10))}
          />
        </ButtonGroup>
      </Card>
      <Card title="Layers" detail="Toggle · Toggle group">
        <ToggleGroup class={row} accessibilityLabel="Visible layers">
          {["Grid", "Guides"].map((v) => (
            <Toggle
              pressed={marks().includes(v)}
              class={control + " aria-pressed:bg-accent"}
              onChange={({ pressed }) =>
                marks.set(pressed ? [...marks(), v] : marks().filter((m) => m !== v))
              }
              accessibilityLabel={v}
            >
              <Body>{v}</Body>
            </Toggle>
          ))}
        </ToggleGroup>
        <Hint>{marks().join(" + ") || "No layers"}</Hint>
      </Card>
    </View>
  );
}
