import { spec } from "@a2ui/web_core";
import { z } from "zod";

import {
  ActionSchema,
  DynamicBooleanSchema,
  DynamicNumberSchema,
  DynamicStringSchema,
  DynamicStringListSchema,
  WeightSchema,
} from "./schemas";
import { type UnikitA2uiComponent } from "./types";
import {
  a2uiButtonView,
  a2uiCheckBoxView,
  a2uiChoicePickerView,
  a2uiDateTimeInputView,
  a2uiSliderView,
  a2uiTextFieldView,
} from "./views";
import { checkableChecks, CHILD_BUTTON, DATE_BOUND } from "./catalog-basic-shared";

export function createA2uiBasicControls(): UnikitA2uiComponent[] {
  return [
    {
      name: "Button",
      schema: spec(
        z
          .object({
            "@checks": checkableChecks(),
            child: CHILD_BUTTON,
            variant: z
              .enum(["default", "primary", "borderless"])
              .default("default")
              .describe(
                "A hint for the button style. If omitted, a default button style is used. 'primary' indicates this is the main call-to-action button. 'borderless' means the button has no visual border or background, making its child content appear like a clickable link.",
              )
              .optional(),
            action: ActionSchema.describe("REF:#/$defs/Action"),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: ["Checkable"] },
      ),
      tier: "basic",
      unikit: null,
      view: a2uiButtonView,
    },
    {
      name: "TextField",
      schema: spec(
        z
          .object({
            "@checks": checkableChecks(),
            label: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The text label for the input field.",
            ),
            value: DynamicStringSchema.describe("REF:#/$defs/DynamicString|The value of the text field."),
            placeholder: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The placeholder text for the input field.",
            ).optional(),
            variant: z
              .enum(["longText", "number", "shortText", "obscured"])
              .default("shortText")
              .describe("The type of input field to display.")
              .optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: ["Checkable"] },
      ),
      tier: "basic",
      unikit: null,
      view: a2uiTextFieldView,
    },
    {
      name: "CheckBox",
      schema: spec(
        z
          .object({
            "@checks": checkableChecks(),
            label: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The text to display next to the checkbox.",
            ),
            value: DynamicBooleanSchema.describe(
              "REF:#/$defs/DynamicBoolean|The current state of the checkbox (true for checked, false for unchecked).",
            ),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: ["Checkable"] },
      ),
      tier: "basic",
      unikit: null,
      view: a2uiCheckBoxView,
    },
    {
      name: "ChoicePicker",
      schema: spec(
        z
          .object({
            "@checks": checkableChecks(),
            label: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The label for the group of options.",
            ).optional(),
            variant: z
              .enum(["multipleSelection", "mutuallyExclusive"])
              .default("mutuallyExclusive")
              .describe("A hint for how the choice picker should be displayed and behave.")
              .optional(),
            options: z
              .array(
                spec(
                  z
                    .object({
                      label: DynamicStringSchema.describe(
                        "REF:#/$defs/DynamicString|The text to display for this option.",
                      ),
                      value: z.string().describe("The stable value associated with this option."),
                    })
                    .strict(),
                  { closure: "additionalProperties" },
                ),
              )
              .describe("The list of available options to choose from."),
            value: DynamicStringListSchema.describe(
              "REF:#/$defs/DynamicStringList|The list of currently selected values. This should be bound to a string array in the data model.",
            ),
            displayStyle: z
              .enum(["checkbox", "chips"])
              .default("checkbox")
              .describe("The display style of the component.")
              .optional(),
            filterable: z
              .boolean()
              .default(false)
              .describe("If true, displays a search input to filter the options.")
              .optional(),
            weight: WeightSchema.optional(),
          })
          .describe("A component that allows selecting one or more options from a list.")
          .strict(),
        { mixins: ["Checkable"] },
      ),
      tier: "basic",
      unikit: null,
      view: a2uiChoicePickerView,
    },
    {
      name: "Slider",
      schema: spec(
        z
          .object({
            "@checks": checkableChecks(),
            label: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The label for the slider.",
            ).optional(),
            min: z.number().default(0).describe("The minimum value of the slider.").optional(),
            max: z.number().describe("The maximum value of the slider."),
            value: DynamicNumberSchema.describe(
              "REF:#/$defs/DynamicNumber|The current value of the slider.",
            ),
            steps: z
              .number()
              .int()
              .min(1)
              .describe(
                "The number of discrete divisions in the slider range. If specified, the slider will snap to discrete values.",
              )
              .optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: ["Checkable"], required: ["value", "max"] },
      ),
      tier: "basic",
      unikit: null,
      view: a2uiSliderView,
    },
    {
      name: "DateTimeInput",
      schema: spec(
        z
          .object({
            "@checks": checkableChecks(),
            value: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The selected date and/or time value in ISO 8601 format. If not yet set, initialize with an empty string.",
            ),
            enableDate: z
              .boolean()
              .default(false)
              .describe("If true, allows the user to select a date.")
              .optional(),
            enableTime: z
              .boolean()
              .default(false)
              .describe("If true, allows the user to select a time.")
              .optional(),
            min: DATE_BOUND("The minimum allowed date/time in ISO 8601 format.").optional(),
            max: DATE_BOUND("The maximum allowed date/time in ISO 8601 format.").optional(),
            label: DynamicStringSchema.describe(
              "REF:#/$defs/DynamicString|The text label for the input field.",
            ).optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: ["Checkable"] },
      ),
      tier: "basic",
      unikit: null,
      view: a2uiDateTimeInputView,
    },
  ];
}
