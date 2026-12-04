import { alertDialog } from "@ui-sdk/core/alert-dialog";
import { autocomplete } from "@ui-sdk/core/autocomplete";
import { combobox } from "@ui-sdk/core/combobox";
import { command } from "@ui-sdk/core/command";
import { datePicker } from "@ui-sdk/core/date-picker";
import { listbox } from "@ui-sdk/core/listbox";
import { menu } from "@ui-sdk/core/menu";
import { navigationMenu } from "@ui-sdk/core/navigation-menu";
import { rating } from "@ui-sdk/core/rating";
import { select } from "@ui-sdk/core/select";
import { tokenInput } from "@ui-sdk/core/token-input";
import { tree } from "@ui-sdk/core/tree";
import { waterfall } from "@ui-sdk/core/waterfall";
import { calendar } from "@ui-sdk/core/calendar";
import { carousel } from "@ui-sdk/core/carousel";
import { drawer } from "@ui-sdk/core/drawer";
import { numberInput, type NumberInputValueChangeReason } from "@ui-sdk/core/number-input";
import { otpInput } from "@ui-sdk/core/otp-input";
import { pagination } from "@ui-sdk/core/pagination";
import { passwordInput } from "@ui-sdk/core/password-input";
import { tooltip } from "@ui-sdk/core/tooltip";
import type { SdkPrimitiveInstance } from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

export type NumberInputCommit = (value: number | null, reason: NumberInputValueChangeReason) => void;

export type NativeCase = {
  sdk: string;
  create(id: string, onCommit: NumberInputCommit): SdkPrimitiveInstance;
  slots: readonly { name: string; tag?: string; props?: Record<string, unknown> }[];
  controls: readonly ( { slot: string; label: string; input?: never } | { slot: string; label: string; input: true } )[];
  read(instance: SdkPrimitiveInstance): string;
};

export function installNumberInputFormat() {
  if (typeof Intl.NumberFormat.prototype.formatToParts === "function") return;
  require("@formatjs/intl-numberformat/polyfill-force.js");
  require("@formatjs/intl-numberformat/locale-data/en.js");
}

const read = (field: string) => (instance: SdkPrimitiveInstance) => String((instance.get() as Record<string, unknown>)[field]);
const query = { slots: [{ name: "input", tag: "input" }], controls: [{ slot: "input", label: "Search query", input: true }], read: read("query") } as const;
const item = { name: "item", props: { value: "notes", label: "Notes" } };
const choose = [{ slot: "item", label: "Choose notes" }];
const mention = { id: "ada", type: "mention", value: "ada", label: "@Ada" };

export const nativeCases: readonly NativeCase[] = [
  { sdk: "alert-dialog", create: id => alertDialog({ id, defaultOpen: false }), slots: [{ name: "trigger", tag: "button" }, { name: "content" }, { name: "close", tag: "button" }], controls: [{ slot: "trigger", label: "Open alert" }, { slot: "close", label: "Dismiss alert" }], read: read("open") },
  { sdk: "calendar", create: id => calendar({ id, defaultMonth: "2026-12", today: "2026-12-03" }), slots: [{ name: "root" }, { name: "day", tag: "button", props: { value: "2026-12-15" } }], controls: [{ slot: "day", label: "Select December 15" }], read: read("value") },
  { sdk: "carousel", create: id => carousel({ id, defaultPlaying: false }), slots: [{ name: "root" }, { name: "play-toggle", tag: "button" }], controls: [{ slot: "play-toggle", label: "Toggle playback" }], read: read("playing") },
  { sdk: "drawer", create: id => drawer({ id }), slots: [{ name: "trigger", tag: "button" }, { name: "close", tag: "button" }], controls: [{ slot: "trigger", label: "Open drawer" }, { slot: "close", label: "Dismiss drawer" }], read: read("open") },
  {
    sdk: "number-input",
    create: (id, onCommit) => numberInput({ id, locale: "en", defaultValue: 4, step: 2, onValueCommit: (value, details) => onCommit(value, details.reason) }),
    slots: [{ name: "root" }, { name: "control", tag: "input" }, { name: "increment", tag: "button" }, { name: "decrement", tag: "button" }],
    controls: [{ slot: "increment", label: "Increase quantity" }, { slot: "decrement", label: "Decrease quantity" }],
    read: read("value"),
  },
  { sdk: "otp-input", create: id => otpInput({ id, maxLength: 6 }), slots: [{ name: "root" }, { name: "control", tag: "input" }], controls: [{ slot: "control", label: "Enter code", input: true }], read: read("value") },
  { sdk: "pagination", create: id => pagination({ id, total: 50, pageSize: 10 }), slots: [{ name: "root" }, { name: "next", tag: "button" }, { name: "previous", tag: "button" }], controls: [{ slot: "next", label: "Next page" }, { slot: "previous", label: "Previous page" }], read: read("page") },
  { sdk: "password-input", create: id => passwordInput({ id }), slots: [{ name: "root" }, { name: "control", tag: "input" }, { name: "toggle", tag: "button" }], controls: [{ slot: "toggle", label: "Toggle password visibility" }], read: read("visible") },
  { sdk: "tooltip", create: id => tooltip({ id, delay: 0, toggleable: true }), slots: [{ name: "trigger", tag: "button" }, { name: "content" }], controls: [{ slot: "trigger", label: "Toggle tooltip" }], read: read("open") },
  { sdk: "autocomplete", create: id => autocomplete({ id }), ...query },
  { sdk: "combobox", create: id => combobox({ id }), ...query },
  { sdk: "command", create: id => command({ id }), ...query },
  { sdk: "date-picker", create: id => datePicker({ id, defaultOpen: true }), slots: [{ name: "preset", tag: "button", props: { value: "2026-06-17" } }], controls: [{ slot: "preset", label: "Apply date preset" }], read: read("value") },
  { sdk: "listbox", create: id => listbox({ id }), slots: [item], controls: choose, read: read("value") },
  { sdk: "menu", create: id => menu({ id }), slots: [{ name: "trigger", tag: "button" }], controls: [{ slot: "trigger", label: "Open menu" }], read: read("open") },
  { sdk: "navigation-menu", create: id => navigationMenu({ id }), slots: [{ name: "trigger", tag: "button", props: { value: "docs" } }], controls: [{ slot: "trigger", label: "Open docs section" }], read: read("value") },
  { sdk: "rating", create: id => rating({ id, defaultValue: 1 }), slots: [{ name: "root" }, { name: "radio", props: { value: "3" } }], controls: [{ slot: "radio", label: "Rate three stars" }], read: read("value") },
  { sdk: "select", create: id => select({ id }), slots: [{ name: "trigger", tag: "button" }, item], controls: [{ slot: "trigger", label: "Open options" }, ...choose], read: instance => `${read("open")(instance)} / ${read("value")(instance)}` },
  { sdk: "token-input", create: id => tokenInput({ id, defaultValue: ["Ask ", mention] }), slots: [{ name: "token-remove", tag: "button", props: { token: "ada" } }], controls: [{ slot: "token-remove", label: "Remove mention" }], read: instance => (instance.get() as { value: unknown[] }).value.length.toString() },
  { sdk: "tree", create: id => tree({ id, items: [{ value: "notes", label: "Notes" }] }), slots: [item], controls: choose, read: read("value") },
  { sdk: "waterfall", create: id => waterfall({ id, items: [{ value: "trace", label: "Trace", start: 0, duration: 20 }] }), slots: [{ name: "row", props: { value: "trace" } }], controls: [{ slot: "row", label: "Inspect trace" }], read: read("value") },
];
