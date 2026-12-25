import {
  ChildListSchema,
  DynamicStringSchema,
} from "./schemas";

export const children = (description: string) =>
  ChildListSchema.describe(`REF:#/$defs/ChildList|${description}`);

export const text = (description: string) =>
  DynamicStringSchema.describe(`REF:#/$defs/DynamicString|${description}`);
