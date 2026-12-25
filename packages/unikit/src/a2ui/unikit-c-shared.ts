import {
  ChildListSchema,
  ChildSchema,
  DynamicStringSchema,
} from "./schemas";

export const child = (description: string) => ChildSchema.describe(`REF:#/$defs/Child|${description}`);

export const children = (description: string) =>
  ChildListSchema.describe(`REF:#/$defs/ChildList|${description}`);

export const text = (description: string) =>
  DynamicStringSchema.describe(`REF:#/$defs/DynamicString|${description}`);
