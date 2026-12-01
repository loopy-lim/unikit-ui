import { spec } from "@a2ui/web_core";
import { z } from "zod";
import { View } from "@unikit-bridge/ui/primitives";

import { Progress } from "../components/progress";
import { ScrollArea } from "../components/scroll-area";
import { Skeleton } from "../components/skeleton";
import { Spinner } from "../components/spinner";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/table";
import {
  DataBindingSchema,
  DynamicNumberSchema,
  DynamicStringSchema,
  FunctionCallSchema,
  WeightSchema,
} from "./schemas";
import type { UnikitA2uiComponent } from "./types";
import { children, text } from "./unikit-a-shared";

export function createUnikitTierAParts(): UnikitA2uiComponent[] {
  return [
    {
      name: "Progress",
      unikit: "progress",
      tier: "a",
      schema: spec(
        z
          .object({
            value: DynamicNumberSchema.describe(
              "REF:#/$defs/DynamicNumber|The current progress value.",
            ),
            max: z.number().default(100).describe("The value that means completion.").optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Progress
          value={context.number("value", 0)}
          max={context.number("max", 100)}
          style={context.weightStyle()}
        />
      ),
    },
    {
      name: "ScrollArea",
      unikit: "scroll-area",
      tier: "a",
      schema: spec(
        z
          .object({
            orientation: z
              .enum(["vertical", "horizontal"])
              .default("vertical")
              .describe("The scrolling axis.")
              .optional(),
            children: children("The scrollable content, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <ScrollArea style={context.weightStyle()}>{context.children("children")}</ScrollArea>
      ),
    },
    {
      name: "Skeleton",
      unikit: "skeleton",
      tier: "a",
      schema: spec(
        z
          .object({
            lines: z.number().int().min(1).default(1).describe("How many stacked bars to render.").optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <View className="flex flex-col gap-2" style={context.weightStyle()}>
          {Array.from({ length: context.number("lines", 1) }, (_, index) => (
            <Skeleton key={index} className="h-4 w-full" />
          ))}
        </View>
      ),
    },
    {
      name: "Spinner",
      unikit: "spinner",
      tier: "a",
      schema: spec(
        z
          .object({
            label: text("An accessibility label for the waiting state.").optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => <Spinner accessibilityLabel={context.text("label") || undefined} />,
    },
    {
      name: "Table",
      unikit: "table",
      tier: "a",
      schema: spec(
        z
          .object({
            caption: text("The table caption.").optional(),
            columns: z
              .array(
                spec(
                  z
                    .object({
                      label: DynamicStringSchema.describe("REF:#/$defs/DynamicString|The column heading."),
                      key: z.string().describe("The row field this column reads."),
                    })
                    .strict(),
                  { closure: "additionalProperties" },
                ),
              )
              .min(1)
              .describe("The ordered column definitions."),
            rows: z
              .union([
                z.array(
                  z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
                ),
                DataBindingSchema,
                FunctionCallSchema,
              ])
              .describe(
                "REF:#/$defs/DynamicValue|The row records, keyed by column key. Static records or a data model path.",
              ),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const columns = (context.value("columns") as Array<{ label: string; key: string }>) ?? [];
        const rows = (context.value("rows") as Array<Record<string, unknown>>) ?? [];
        return (
          <Table style={context.weightStyle()}>
            {context.text("caption") ? <TableCaption>{context.text("caption")}</TableCaption> : null}
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key}>{column.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => (
                <TableRow key={index}>
                  {columns.map((column) => (
                    <TableCell key={column.key}>
                      {row[column.key] === null || row[column.key] === undefined
                        ? ""
                        : String(row[column.key])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );
      },
    },
  ];
}
