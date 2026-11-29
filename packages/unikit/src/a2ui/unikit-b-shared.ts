import { spec } from "@a2ui/web_core";
import { z } from "zod";

import {
  ActionSchema,
  ChildListSchema,
  DynamicStringSchema,
} from "./schemas";
import type { A2uiViewContext } from "./types";

export const children = (description: string) =>
  ChildListSchema.describe(`REF:#/$defs/ChildList|${description}`);

export const text = (description: string) =>
  DynamicStringSchema.describe(`REF:#/$defs/DynamicString|${description}`);

export const action = () => ActionSchema.describe("REF:#/$defs/Action");

const optionItem = spec(
  z
    .object({
      label: DynamicStringSchema.describe("REF:#/$defs/DynamicString|The text to display for this option."),
      value: z.string().describe("The stable value associated with this option."),
    })
    .strict(),
  { closure: "additionalProperties" },
);

export const options = () =>
  z.array(optionItem).describe("The list of available options to choose from.");

export const fireChange = (context: A2uiViewContext) => {
  void context.action("action")?.();
};
