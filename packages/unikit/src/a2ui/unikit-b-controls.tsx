import { spec } from "@a2ui/web_core";
import { z } from "zod";
import { Text, View } from "@unikit-bridge/ui/primitives";

import { Input } from "../components/input";
import { InputGroup } from "../components/input-group";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../components/input-otp";
import { Label } from "../components/label";
import { NativeSelect, NativeSelectOption } from "../components/native-select";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../components/pagination";
import { RadioGroup, RadioGroupItem } from "../components/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/select";
import { Switch } from "../components/switch";
import { Textarea } from "../components/textarea";
import { Toggle } from "../components/toggle";
import { ToggleGroup, ToggleGroupItem } from "../components/toggle-group";
import {
  DynamicBooleanSchema,
  DynamicNumberSchema,
  DynamicStringSchema,
  DynamicStringListSchema,
  WeightSchema,
} from "./schemas";
import type { UnikitA2uiComponent } from "./types";
import {
  children,
  text,
  action,
  options,
  fireChange,
} from "./unikit-b-shared";

export function createUnikitTierBControls(): UnikitA2uiComponent[] {
  return [
    {
      name: "Input",
      unikit: "input",
      tier: "b",
      schema: spec(
        z
          .object({
            label: text("The label for the input.").optional(),
            value: text("The current value of the input."),
            placeholder: text("The input hint.").optional(),
            obscured: DynamicBooleanSchema.describe(
              "REF:#/$defs/DynamicBoolean|Whether to mask the typed characters.",
            )
              .optional(),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <View className="flex flex-col gap-1.5" style={context.weightStyle()}>
          {context.text("label") ? <Label>{context.text("label")}</Label> : null}
          <Input
            value={context.text("value")}
            placeholder={context.text("placeholder") || undefined}
            secureTextEntry={context.boolean("obscured")}
            onChangeText={(next) => {
              context.set("value", next);
              fireChange(context);
            }}
          />
        </View>
      ),
    },
    {
      name: "InputGroup",
      unikit: "input-group",
      tier: "b",
      schema: spec(
        z
          .object({
            children: children("The input group parts, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <InputGroup style={context.weightStyle()}>{context.children("children")}</InputGroup>
      ),
    },
    {
      name: "InputOtp",
      unikit: "input-otp",
      tier: "b",
      schema: spec(
        z
          .object({
            label: text("The label for the input.").optional(),
            length: z.number().int().min(1).max(12).default(6).describe("How many digits to accept."),
            value: text("The current code."),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const length = context.number("length", 6);
        return (
          <View className="flex flex-col gap-1.5" style={context.weightStyle()}>
            {context.text("label") ? <Label>{context.text("label")}</Label> : null}
            <InputOTP
              value={context.text("value")}
              maxLength={length}
              onChange={(next) => {
                context.set("value", next);
                fireChange(context);
              }}
            >
              <InputOTPGroup>
                {Array.from({ length }, (_, index) => (
                  <InputOTPSlot key={index} index={index} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </View>
        );
      },
    },
    {
      name: "NativeSelect",
      unikit: "native-select",
      tier: "b",
      schema: spec(
        z
          .object({
            label: text("The label for the select.").optional(),
            placeholder: text("The text shown before a selection.").optional(),
            options: options(),
            value: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The selected option value.",
            ),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const optionList = (context.value("options") as Array<{ label: string; value: string }>) ?? [];
        return (
          <View className="flex flex-col gap-1.5" style={context.weightStyle()}>
            {context.text("label") ? <Label>{context.text("label")}</Label> : null}
            <NativeSelect
              value={context.text("value")}
              onValueChange={(next) => {
                context.set("value", next);
                fireChange(context);
              }}
            >
              {optionList.map((option) => (
                <NativeSelectOption key={option.value} value={option.value}>
                  {option.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </View>
        );
      },
    },
    {
      name: "Pagination",
      unikit: "pagination",
      tier: "b",
      schema: spec(
        z
          .object({
            page: DynamicNumberSchema.describe("REF:#/$defs/DynamicNumber|The current page number."),
            totalPages: z.number().int().min(1).describe("How many pages exist."),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const totalPages = context.number("totalPages", 1);
        const current = Math.min(Math.max(1, context.number("page", 1)), totalPages);
        const goTo = (page: number) => {
          context.set("page", page);
          fireChange(context);
        };
        return (
          <Pagination style={context.weightStyle()}>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious onPress={() => goTo(Math.max(1, current - 1))} />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, index) => index + 1)
                .filter((page) => Math.abs(page - current) <= 1 || page === 1 || page === totalPages)
                .map((page) => (
                  <PaginationItem key={page}>
                    <PaginationLink isActive={page === current} onPress={() => goTo(page)}>
                      {String(page)}
                    </PaginationLink>
                  </PaginationItem>
                ))}
              <PaginationItem>
                <PaginationNext onPress={() => goTo(Math.min(totalPages, current + 1))} />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        );
      },
    },
    {
      name: "RadioGroup",
      unikit: "radio-group",
      tier: "b",
      schema: spec(
        z
          .object({
            label: text("The label for the group.").optional(),
            options: options(),
            value: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The selected option value.",
            ),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const optionList = (context.value("options") as Array<{ label: string; value: string }>) ?? [];
        return (
          <View className="flex flex-col gap-1.5" style={context.weightStyle()}>
            {context.text("label") ? <Label>{context.text("label")}</Label> : null}
            <RadioGroup
              value={context.text("value")}
              onValueChange={(next) => {
                context.set("value", next);
                fireChange(context);
              }}
            >
              {optionList.map((option) => (
                <View key={option.value} className="flex flex-row items-center gap-2">
                  <RadioGroupItem value={option.value} />
                  <Label className="text-sm text-foreground">{option.label}</Label>
                </View>
              ))}
            </RadioGroup>
          </View>
        );
      },
    },
    {
      name: "Select",
      unikit: "select",
      tier: "b",
      schema: spec(
        z
          .object({
            label: text("The label for the select.").optional(),
            placeholder: text("The text shown before a selection.").optional(),
            options: options(),
            value: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The selected option value.",
            ),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const optionList = (context.value("options") as Array<{ label: string; value: string }>) ?? [];
        return (
          <View className="flex flex-col gap-1.5" style={context.weightStyle()}>
            {context.text("label") ? <Label>{context.text("label")}</Label> : null}
            <Select
              value={context.text("value")}
              onValueChange={(next) => {
                context.set("value", next);
                fireChange(context);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder={context.text("placeholder") || undefined} />
              </SelectTrigger>
              <SelectContent>
                {optionList.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </View>
        );
      },
    },
    {
      name: "Switch",
      unikit: "switch",
      tier: "b",
      schema: spec(
        z
          .object({
            label: text("The label next to the switch.").optional(),
            value: DynamicBooleanSchema.describe(
              "REF:#/$defs/DynamicBoolean|Whether the switch is on.",
            ),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <View className="flex flex-row items-center gap-2" style={context.weightStyle()}>
          <Switch
            checked={context.boolean("value")}
            onCheckedChange={(next) => {
              context.set("value", next);
              fireChange(context);
            }}
          />
          {context.text("label") ? <Label className="text-sm text-foreground">{context.text("label")}</Label> : null}
        </View>
      ),
    },
    {
      name: "Textarea",
      unikit: "textarea",
      tier: "b",
      schema: spec(
        z
          .object({
            label: text("The label for the textarea.").optional(),
            value: text("The current value."),
            placeholder: text("The input hint.").optional(),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <View className="flex flex-col gap-1.5" style={context.weightStyle()}>
          {context.text("label") ? <Label>{context.text("label")}</Label> : null}
          <Textarea
            value={context.text("value")}
            placeholder={context.text("placeholder") || undefined}
            onChangeText={(next) => {
              context.set("value", next);
              fireChange(context);
            }}
          />
        </View>
      ),
    },
    {
      name: "Toggle",
      unikit: "toggle",
      tier: "b",
      schema: spec(
        z
          .object({
            label: text("The toggle text."),
            pressed: DynamicBooleanSchema.describe(
              "REF:#/$defs/DynamicBoolean|Whether the toggle is engaged.",
            ),
            variant: z
              .enum(["default", "outline"])
              .default("default")
              .describe("The visual style of the toggle.")
              .optional(),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Toggle
          pressed={context.boolean("pressed")}
          variant={(context.value("variant") as "default" | "outline") ?? "default"}
          onPressedChange={(next) => {
            context.set("pressed", next);
            fireChange(context);
          }}
          style={context.weightStyle()}
        >
          <Text className="text-sm text-foreground">{context.text("label")}</Text>
        </Toggle>
      ),
    },
    {
      name: "ToggleGroup",
      unikit: "toggle-group",
      tier: "b",
      schema: spec(
        z
          .object({
            options: options(),
            value: DynamicStringListSchema.describe(
              "REF:#/$defs/DynamicStringList|The engaged option values.",
            ),
            multiple: z
              .boolean()
              .default(false)
              .describe("Whether several options can stay engaged.")
              .optional(),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const optionList = (context.value("options") as Array<{ label: string; value: string }>) ?? [];
        const selected = context.stringList("value");
        const multiple = context.boolean("multiple");
        const commit = (values: string[]) => {
          context.set("value", values);
          fireChange(context);
        };
        return (
          <ToggleGroup
            {...(multiple
              ? {
                  type: "multiple" as const,
                  value: selected,
                  onValueChange: (next: string[]) => commit(next),
                }
              : {
                  type: "single" as const,
                  value: selected[0] ?? "",
                  onValueChange: (next: string) => commit(next ? [next] : []),
                })}
            style={context.weightStyle()}
          >
            {optionList.map((option) => (
              <ToggleGroupItem key={option.value} value={option.value}>
                <Text className="text-sm text-foreground">{option.label}</Text>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        );
      },
    },
  ];
}
