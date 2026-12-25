import { expect, open, test } from "nsh/test";

const gallery = "./App.tsx";
const button = (label: string) => `role:button[${label}]`;

test("invalid fields block submission, clear independently, and reset discards the receipt", async () => {
  const app = await open(gallery);
  await app.press(button("Contact form"));
  await app.type("label:Studio note", "a".repeat(81));
  await app.press(button("Save contact"));
  await app.waitFor("text:Enter a handle before saving.");
  await app.waitFor("text:Keep the studio note to 80 characters.");
  await app.type("label:Handle", "mira");
  expect(app.texts()).not.toContain("Enter a handle before saving.");
  await app.press(button("Save contact"));
  expect(app.texts().some((text) => text.startsWith("Saved @"))).toBe(false);
  await app.clear("label:Studio note");
  await app.press(button("Save contact"));
  await app.waitFor("text:Saved @mira");
  await app.press(button("Reset contact"));
  expect(app.texts()).not.toContain("Saved @mira");
  expect(app.texts()).not.toContain("mira");
  await app.press(button("Save contact"));
  await app.waitFor("text:Enter a handle before saving.");
});

test("grouped stage picker skips a disabled option and resets both selectors", async () => {
  const app = await open(gallery);
  await app.press(button("Pickers"));
  const picker = "role:combobox[Stage menu]";
  await app.press(picker);
  await app.waitFor("role:option[Release]");
  expect(app.texts()).toContain("Shipping");
  expect(app.enabled("role:option[Archived]")).toBe(false);
  await app.keyboard.press("end");
  await app.keyboard.press("enter");
  await app.waitFor("text:Release");
  expect(app.enabled(button("Reset stage"))).toBe(true);
  await app.press(button("Reset stage"));
  await app.waitFor("text:Sketch");
  expect(app.enabled(button("Reset stage"))).toBe(false);
});

test("range and series controls filter the chart values in either mark mode", async () => {
  const app = await open(gallery);
  await app.press(button("Charts"));
  await app.press(button("Show last two days"));
  await app.waitFor("text:Day 3: 5 proofs · 4 reviewed; Day 4: 9 proofs · 7 reviewed");
  await app.press(button("Show bars"));
  await app.press(button("Hide reviewed"));
  await app.waitFor("text:Day 3: 5 proofs; Day 4: 9 proofs");
  expect(app.texts()).not.toContain("Reviewed");
  await app.press(button("Show all days"));
  await app.waitFor("text:Day 1: 3 proofs; Day 2: 7 proofs; Day 3: 5 proofs; Day 4: 9 proofs");
});
