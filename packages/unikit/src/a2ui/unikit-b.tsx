import { useState } from "react";
import { spec } from "@a2ui/web_core";
import { z } from "zod";
import { Text, View } from "@unikit-bridge/ui/primitives";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../components/accordion";
import { ButtonGroup } from "../components/button-group";
import { Calendar } from "../components/calendar";
import { Carousel, CarouselContent, CarouselItem } from "../components/carousel";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../components/collapsible";
import {
  Combobox,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "../components/combobox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../components/command";
import { Label } from "../components/label";
import {
  ChildSchema,
  DynamicStringSchema,
  WeightSchema,
} from "./schemas";
import type { ComponentNode } from "@a2ui/web_core";
import type { UnikitA2uiComponent } from "./types";
import { createUnikitTierBControls } from "./unikit-b-controls";
import {
  children,
  text,
  action,
  options,
  fireChange,
} from "./unikit-b-shared";

const child = (description: string) => ChildSchema.describe(`REF:#/$defs/Child|${description}`);

export function createUnikitTierBComponents(): UnikitA2uiComponent[] {
  return [
    {
      name: "Accordion",
      unikit: "accordion",
      tier: "b",
      schema: spec(
        z
          .object({
            items: z
              .array(
                spec(
                  z
                    .object({
                      title: DynamicStringSchema.describe("REF:#/$defs/DynamicString|The section heading."),
                      child: ChildSchema.describe("REF:#/$defs/Child|The ID of the section content."),
                    })
                    .strict(),
                  { closure: "additionalProperties" },
                ),
              )
              .min(1)
              .describe("The accordion sections."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const items = (context.value("items") as Array<{ title: string; child: ComponentNode<UnikitA2uiComponent> }>) ?? [];
        const [open, setOpen] = useState("");
        return (
          <Accordion
            type="single"
            value={open}
            onValueChange={(next) => setOpen(Array.isArray(next) ? (next[0] ?? "") : next)}
            style={context.weightStyle()}
          >
            {items.map((item) => (
              <AccordionItem key={item.title} value={item.title}>
                <AccordionTrigger>{item.title}</AccordionTrigger>
                <AccordionContent>{context.render(item.child)}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        );
      },
    },
    {
      name: "ButtonGroup",
      unikit: "button-group",
      tier: "b",
      schema: spec(
        z
          .object({
            orientation: z
              .enum(["horizontal", "vertical"])
              .default("horizontal")
              .describe("The arrangement of the buttons.")
              .optional(),
            children: children("The buttons in the group, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <ButtonGroup
          orientation={context.value("orientation") === "vertical" ? "vertical" : "horizontal"}
          style={context.weightStyle()}
        >
          {context.children("children")}
        </ButtonGroup>
      ),
    },
    {
      name: "Calendar",
      unikit: "calendar",
      tier: "b",
      schema: spec(
        z
          .object({
            value: text("The selected date in ISO 8601 format, or an empty string."),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const raw = context.text("value");
        const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
        const parsed = new Date(dateOnly ? `${raw}T00:00:00` : raw);
        const selected = Number.isNaN(parsed.getTime()) ? undefined : parsed;
        return (
          <Calendar
            selected={selected}
            onSelect={(date) => {
              const year = String(date.getFullYear()).padStart(4, "0");
              const month = String(date.getMonth() + 1).padStart(2, "0");
              const day = String(date.getDate()).padStart(2, "0");
              context.set("value", `${year}-${month}-${day}`);
              fireChange(context);
            }}
            style={context.weightStyle()}
          />
        );
      },
    },
    {
      name: "Carousel",
      unikit: "carousel",
      tier: "b",
      schema: spec(
        z
          .object({
            orientation: z
              .enum(["horizontal", "vertical"])
              .default("horizontal")
              .describe("The sliding axis.")
              .optional(),
            children: children("The carousel slides, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Carousel
          orientation={context.value("orientation") === "vertical" ? "vertical" : "horizontal"}
          style={context.weightStyle()}
        >
          <CarouselContent>
            {context.childNodes("children").map((node) => (
              <CarouselItem key={node.id}>{context.render(node)}</CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      ),
    },
    {
      name: "Collapsible",
      unikit: "collapsible",
      tier: "b",
      schema: spec(
        z
          .object({
            trigger: child("The ID of the component that toggles the content."),
            content: child("The ID of the component revealed on expand."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Collapsible style={context.weightStyle()}>
          <CollapsibleTrigger>{context.child("trigger")}</CollapsibleTrigger>
          <CollapsibleContent>{context.child("content")}</CollapsibleContent>
        </Collapsible>
      ),
    },
    {
      name: "Combobox",
      unikit: "combobox",
      tier: "b",
      schema: spec(
        z
          .object({
            label: text("The label for the combobox.").optional(),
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
        const selected = context.text("value");
        const selectedLabel = optionList.find((option) => option.value === selected)?.label;
        return (
          <View className="flex flex-col gap-1.5" style={context.weightStyle()}>
            {context.text("label") ? <Label>{context.text("label")}</Label> : null}
            <Combobox
              value={selected}
              onValueChange={(next) => {
                context.set("value", next);
                fireChange(context);
              }}
            >
              <ComboboxTrigger>
                <Text className="text-sm text-foreground">
                  {selectedLabel ?? context.text("placeholder") ?? ""}
                </Text>
              </ComboboxTrigger>
              <ComboboxContent>
                <ComboboxList>
                  {optionList.map((option) => (
                    <ComboboxItem key={option.value} value={option.value}>
                      <Text className="text-sm text-foreground">{option.label}</Text>
                    </ComboboxItem>
                  ))}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </View>
        );
      },
    },
    {
      name: "Command",
      unikit: "command",
      tier: "b",
      schema: spec(
        z
          .object({
            placeholder: text("The search input hint.").optional(),
            emptyText: text("The text shown when nothing matches.").optional(),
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
          <Command
            value={context.text("value")}
            onValueChange={(next) => {
              context.set("value", next);
              fireChange(context);
            }}
            style={context.weightStyle()}
          >
            <CommandInput placeholder={context.text("placeholder") || undefined} />
            <CommandList>
              <CommandEmpty>{context.text("emptyText") || "No results."}</CommandEmpty>
              <CommandGroup>
                {optionList.map((option) => (
                  <CommandItem key={option.value} value={option.value}>
                    <Text className="text-sm text-foreground">{option.label}</Text>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        );
      },
    },
    ...createUnikitTierBControls(),
  ];
}
