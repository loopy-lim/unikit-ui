import { spec, type FunctionImplementation } from "@a2ui/web_core";
import {
  DynamicBooleanSchema,
  DynamicNumberSchema,
  DynamicStringSchema,
  DynamicValueSchema,
  DataBindingSchema,
  FunctionCallSchema,
} from "./schemas";
import { z } from "zod";
import {
  resolveLocale,
  localeOf,
  stringOf,
  truthy,
  validateRequired,
  validateRegex,
  validateLength,
  validateNumeric,
  validateEmail,
  executeFormatString,
  formatNumberValue,
  formatCurrencyValue,
  formatDateValue,
  pluralizeValue,
} from "./functions-shared";

export type OpenUrlHandler = (url: string) => void | Promise<void>;

let openUrlHandler: OpenUrlHandler | undefined;

export function setA2uiOpenUrlHandler(handler: OpenUrlHandler | undefined): void {
  openUrlHandler = handler;
}

export type A2uiBasicFunctionsOptions = {
  locale?: string;
  catalogId?: string;
};

function executeOpenUrl(urlInput: unknown): void {
  const url = stringOf(urlInput);
  if (!url) return;
  if (openUrlHandler) {
    void openUrlHandler(url);
    return;
  }
  if (typeof window === "object" && typeof window.open === "function") {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export function createA2uiBasicFunctions(options?: A2uiBasicFunctionsOptions): FunctionImplementation[] {
  const locale = resolveLocale(options?.locale);
  const catalogId = options?.catalogId;
  return [
    {
      name: "required",
      returnType: "validationResult",
      description: "Checks that the value is not null, undefined, or empty.",
      schema: spec(
        z
          .object({
            value: z
              .any()
              .refine((v) => v !== undefined, "Required")
              .describe("The value to check."),
          })
          .strict(),
        { closure: "unevaluatedProperties" },
      ),
      execute: (args) => validateRequired(args.value),
    },
    {
      name: "regex",
      returnType: "validationResult",
      description: "Checks that the value matches a regular expression string.",
      schema: spec(
        z
          .object({
            value: DynamicStringSchema.describe("REF:#/$defs/DynamicString"),
            pattern: z
              .string()
              .describe(
                "The regular expression to search for in the value. Uses the A2UI regex dialect: a portable subset of ECMAScript pattern syntax in Unicode mode with no flags. Matching is case-sensitive, '.' excludes line terminators, and '^' and '$' match only at the ends of the value. Backreferences, lookbehind, named groups and '\\p{...}' are not allowed. Patterns longer than 256 code points or that could backtrack catastrophically are rejected.",
              ),
          })
          .strict(),
        { closure: "unevaluatedProperties" },
      ),
      execute: (args) => validateRegex(args.value, args.pattern),
    },
    {
      name: "length",
      returnType: "validationResult",
      description: "Checks string length constraints.",
      schema: spec(
        z
          .object({
            value: DynamicStringSchema.describe("REF:#/$defs/DynamicString"),
            min: z.number().int().min(0).describe("The minimum allowed length.").optional(),
            max: z.number().int().min(0).describe("The maximum allowed length.").optional(),
          })
          .strict()
          .refine((args) => args.min !== undefined || args.max !== undefined, {
            message: "At least one of 'min', 'max' must be provided.",
          }),
        {
          closure: "unevaluatedProperties",
          keywords: { anyOf: [{ required: ["min"] }, { required: ["max"] }] },
        },
      ),
      execute: (args) => validateLength(args.value, args.min, args.max),
    },
    {
      name: "numeric",
      returnType: "validationResult",
      description: "Checks numeric range constraints.",
      schema: spec(
        z
          .object({
            value: DynamicNumberSchema.describe("REF:#/$defs/DynamicNumber"),
            min: z.number().describe("The minimum allowed value.").optional(),
            max: z.number().describe("The maximum allowed value.").optional(),
          })
          .strict()
          .refine((args) => args.min !== undefined || args.max !== undefined, {
            message: "At least one of 'min', 'max' must be provided.",
          }),
        {
          closure: "unevaluatedProperties",
          keywords: { anyOf: [{ required: ["min"] }, { required: ["max"] }] },
        },
      ),
      execute: (args) => validateNumeric(args.value, args.min, args.max),
    },
    {
      name: "email",
      returnType: "validationResult",
      description: "Checks that the value is a valid email address.",
      schema: spec(
        z
          .object({
            value: DynamicStringSchema.describe("REF:#/$defs/DynamicString"),
          })
          .strict(),
        { closure: "unevaluatedProperties" },
      ),
      execute: (args) => validateEmail(args.value),
    },
    {
      name: "formatString",
      returnType: "string",
      description:
        "Performs string interpolation of data model values and other functions in the catalog functions list and returns the resulting string. The value string can contain interpolated expressions in the `${expression}` format. Supported expression types include: JSON Pointer paths to the data model (e.g., `${/absolute/path}` or `${relative/path}`), and renderer-side function calls (e.g., `${now()}`). Function arguments must be named (e.g., `${formatDate(value:${/currentDate}, format:'MM-dd')}`). To include a literal `${` sequence, escape it as `\\${`.",
      schema: spec(
        z
          .object({
            value: DynamicStringSchema.describe("REF:#/$defs/DynamicString"),
          })
          .strict(),
        { closure: "unevaluatedProperties" },
      ),
      execute: (args, context) => executeFormatString(stringOf(args.value), context, catalogId),
    },
    {
      name: "formatNumber",
      returnType: "string",
      description: "Formats a number with the specified grouping and decimal precision.",
      schema: spec(
        z
          .object({
            value: DynamicNumberSchema.describe("REF:#/$defs/DynamicNumber|The number to format."),
            decimals: DynamicNumberSchema.describe(
              "REF:#/$defs/DynamicNumber|Optional. The number of decimal places to show. Defaults to 0 or 2 depending on locale.",
            ).optional(),
            grouping: DynamicBooleanSchema.describe(
              "REF:#/$defs/DynamicBoolean|Optional. If true, uses locale-specific grouping separators (e.g. '1,000'). If false, returns raw digits (e.g. '1000'). Defaults to true.",
            ).optional(),
          })
          .strict(),
        { closure: "unevaluatedProperties" },
      ),
      execute: (args, context) =>
        formatNumberValue(args.value, args.decimals, args.grouping, localeOf(context) || locale),
    },
    {
      name: "formatCurrency",
      returnType: "string",
      description: "Formats a number as a currency string.",
      schema: spec(
        z
          .object({
            value: DynamicNumberSchema.describe("REF:#/$defs/DynamicNumber|The monetary amount."),
            currency: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The ISO 4217 currency code (e.g., 'USD', 'EUR').",
            ),
            decimals: DynamicNumberSchema.describe(
              "REF:#/$defs/DynamicNumber|Optional. The number of decimal places to show. Defaults to 0 or 2 depending on locale.",
            ).optional(),
            grouping: DynamicBooleanSchema.describe(
              "REF:#/$defs/DynamicBoolean|Optional. If true, uses locale-specific grouping separators (e.g. '1,000'). If false, returns raw digits (e.g. '1000'). Defaults to true.",
            ).optional(),
          })
          .strict(),
        { required: ["currency", "value"], closure: "unevaluatedProperties" },
      ),
      execute: (args, context) =>
        formatCurrencyValue(
          args.value,
          args.currency,
          args.decimals,
          args.grouping,
          localeOf(context) || locale,
        ),
    },
    {
      name: "formatDate",
      returnType: "string",
      description: "Formats a timestamp into a string using a pattern.",
      schema: spec(
        z
          .object({
            value: DynamicValueSchema.describe("REF:#/$defs/DynamicValue|The date to format."),
            format: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|A Unicode TR35 date pattern string.\n\nToken Reference:\n- Year: 'yy' (26), 'yyyy' (2026)\n- Month: 'M' (1), 'MM' (01), 'MMM' (Jan), 'MMMM' (January)\n- Day: 'd' (1), 'dd' (01), 'E' (Tue), 'EEEE' (Tuesday)\n- Hour (12h): 'h' (1-12), 'hh' (01-12) - requires 'a' for AM/PM\n- Hour (24h): 'H' (0-23), 'HH' (00-23) - Military Time\n- Minute: 'mm' (00-59)\n- Second: 'ss' (00-59)\n- Period: 'a' (AM/PM)\n\nExamples:\n- 'MMM dd, yyyy' -> 'Jan 16, 2026'\n- 'HH:mm' -> '14:30' (Military)\n- 'h:mm a' -> '2:30 PM'\n- 'EEEE, d MMMM' -> 'Friday, 16 January'",
            ),
          })
          .strict(),
        { required: ["format", "value"], closure: "unevaluatedProperties" },
      ),
      execute: (args, context) =>
        formatDateValue(args.value, args.format, localeOf(context) || locale),
    },
    {
      name: "pluralize",
      returnType: "string",
      description:
        "Returns a localized string based on the Common Locale Data Repository (CLDR) plural category of the count (zero, one, two, few, many, other). Requires an 'other' fallback. For English, just use 'one' and 'other'.",
      schema: spec(
        z
          .object({
            value: DynamicNumberSchema.describe(
              "REF:#/$defs/DynamicNumber|The numeric value used to determine the plural category.",
            ),
            zero: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|String for the 'zero' category (e.g., 0 items).",
            ).optional(),
            one: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|String for the 'one' category (e.g., 1 item).",
            ).optional(),
            two: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|String for the 'two' category (used in Arabic, Welsh, etc.).",
            ).optional(),
            few: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|String for the 'few' category (e.g., small groups in Slavic languages).",
            ).optional(),
            many: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|String for the 'many' category (e.g., large groups in various languages).",
            ).optional(),
            other: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The default/fallback string (used for general plural cases).",
            ),
          })
          .strict(),
        { closure: "unevaluatedProperties" },
      ),
      execute: (args, context) =>
        pluralizeValue(args.value, args as Record<string, unknown>, localeOf(context) || locale),
    },
    {
      name: "openUrl",
      returnType: "void",
      requiresUserActivation: true,
      description:
        "Opens the specified URL in a browser or handler (requires user activation). This function has no return value.",
      schema: spec(
        z
          .object({
            url: z
              .union([
                spec(
                  z.string().refine((v) => v.trim().length > 0 && !/\s/.test(v.trim()), "Invalid URI"),
                  { keywords: { format: "uri" } },
                ),
                DataBindingSchema.describe("REF:#/$defs/DataBinding"),
                FunctionCallSchema.describe("REF:#/$defs/FunctionCall"),
              ])
              .describe("The URL to open."),
          })
          .strict(),
        { closure: "unevaluatedProperties" },
      ),
      execute: (args) => executeOpenUrl(args.url),
    },
    {
      name: "and",
      returnType: "boolean",
      description: "Performs a logical AND operation on a list of boolean values.",
      schema: spec(
        z
          .object({
            values: z
              .array(DynamicBooleanSchema.describe("REF:#/$defs/DynamicBoolean"))
              .min(2)
              .describe("The list of boolean values to evaluate."),
          })
          .strict(),
        { closure: "unevaluatedProperties" },
      ),
      execute: (args) => (args.values as unknown[]).every(truthy),
    },
    {
      name: "or",
      returnType: "boolean",
      description: "Performs a logical OR operation on a list of boolean values.",
      schema: spec(
        z
          .object({
            values: z
              .array(DynamicBooleanSchema.describe("REF:#/$defs/DynamicBoolean"))
              .min(2)
              .describe("The list of boolean values to evaluate."),
          })
          .strict(),
        { closure: "unevaluatedProperties" },
      ),
      execute: (args) => (args.values as unknown[]).some(truthy),
    },
    {
      name: "not",
      returnType: "boolean",
      description: "Performs a logical NOT operation on a boolean value.",
      schema: spec(
        z
          .object({
            value: DynamicBooleanSchema.describe(
              "REF:#/$defs/DynamicBoolean|The boolean value to negate.",
            ),
          })
          .strict(),
        { closure: "unevaluatedProperties" },
      ),
      execute: (args) => !truthy(args.value),
    },
  ];
}
