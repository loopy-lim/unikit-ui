import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Command, CommandEmpty, CommandGroup, CommandItem } from "../src/components/command";
import { filterTokens, indexCommandItems } from "../src/components/command/shared";

const items = [
  { id: "1", value: "Open", keywords: ["File"], disabled: true, groupId: "locked" },
  { id: "2", value: "Open", keywords: ["File"], disabled: false, groupId: "actions" },
  { id: "3", value: "Open", keywords: ["Files"], disabled: false },
  { id: "4", value: "Settings", disabled: false, groupId: "other" },
];

test("search indexes matching groups including disabled items and preserves the first selectable duplicate", () => {
  const index = indexCommandItems(items, filterTokens("  iLE\tOP  ", true));
  expect(index.visibleGroups).toEqual(new Set(["locked", "actions"]));
  expect(index.selectableItems).toEqual(items.slice(1, 3));
  expect(index.firstIndex.get("Open")).toBe(0);
  expect(indexCommandItems(items.slice(0, 1), ["file"]).hasMatch).toBe(true);
  expect(indexCommandItems(items, ["missing"]).hasMatch).toBe(false);
  expect(indexCommandItems(items, filterTokens("missing", false)).selectableItems).toEqual(items.slice(1));
});

test("before effect registration the group and item render but the empty message does not", () => {
  const html = renderToStaticMarkup(createElement(Command, {},
    createElement(CommandGroup, { heading: "Actions" }, createElement(CommandItem, {}, "Open")),
    createElement(CommandEmpty, {}, "No results"),
  ));
  expect(html).toContain("Actions");
  expect(html).toContain(">Open<");
  expect(html).not.toContain("No results");
  expect(html).not.toMatch(/class="[^"]*(?<!-)\bhidden\b/);
});
