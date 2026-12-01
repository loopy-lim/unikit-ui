import { spec } from "@a2ui/web_core";
import { z } from "zod";

import {
  ChildSchema,
  CheckRuleSchema,
  DynamicStringSchema,
} from "./schemas";

export const checkableChecks = () =>
  z
    .array(CheckRuleSchema.describe("REF:#/$defs/CheckRule"))
    .describe("A list of validation check rules to perform on the component.")
    .optional();

export const CHILD_BUTTON = ChildSchema.describe(
  "REF:#/$defs/Child|The ID of the child component. Use a 'Text' component for a labeled button. Only use an 'Icon' if the requirements explicitly ask for an icon-only button.",
);

export const DATE_BOUND = (description: string) =>
  spec(DynamicStringSchema.describe(`REF:#/$defs/DynamicString|${description}`), {
    allOf: [
      {
        if: { type: "string" },
        then: { oneOf: [{ format: "date" }, { format: "time" }, { format: "date-time" }] },
      },
    ],
  });
