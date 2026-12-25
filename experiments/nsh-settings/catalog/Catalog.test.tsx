import { expect, open, test } from "nsh/test";

const gallery = "./App.tsx";
const button = (name: string) => `role:button[${name}]`;

test("every chapter opens and returns to the catalog", async () => {
  const app = await open(gallery);
  for (const [chapter, heading] of [
    ["Contact form", "Contact card"],
    ["Preferences", "Delivery"],
    ["Pickers", "Review date"],
    ["Wayfinding", "Workspace routes"],
    ["Layouts", "Project notes"],
    ["Conversation", "Studio thread"],
    ["Release data", "Release ledger"],
    ["Overlays", "Review panel"],
    ["Menus", "Command palette"],
    ["Notifications", "Notification stack"],
    ["Charts", "Proofs per day"],
    ["Editor", "Proof editor"],
  ]) {
    await app.press(button(chapter));
    await app.waitFor(`text:${heading}`);
    await app.press(button("All samples"));
    await app.waitFor("text:Native catalog");
  }
});

test("validates and submits the grouped native inputs", async () => {
  const app = await open(gallery);
  await app.press(button("Contact form"));
  await app.press(button("Save contact"));
  await app.waitFor("text:Enter a handle before saving.");
  await app.type("label:Handle", "mira");
  await app.type("label:Studio note", "Proof");
  await app.press(button("Save contact"));
  await app.waitFor("text:Saved @mira · Proof");
  expect(app.texts()).not.toContain("Enter a handle before saving.");
});

test("updates selection and level across multiple controls", async () => {
  const app = await open(gallery);
  await app.press(button("Preferences"));
  await app.press("role:checkbox[Include source]");
  await app.press("role:switch[Notify team]");
  await app.press("role:radio[Public]");
  await app.waitFor("text:Public · with source · alerts on");
  await app.press(button("More"));
  await app.waitFor("text:50%");
});

test("appends messages and removes and restores an attachment", async () => {
  const app = await open(gallery);
  await app.press(button("Conversation"));
  await app.press(button("Add review note"));
  await app.waitFor("text:Review note 1");
  await app.press(button("Remove file"));
  await app.waitFor("text:No files");
  await app.press(button("Attach sample"));
  await app.waitFor("text:proof.pdf");
});

test("toggles chart marks and runs a native editor command with undo", async () => {
  const app = await open(gallery);
  await app.press(button("Charts"));
  await app.press(button("Show bars"));
  await app.waitFor(button("Show line"));
  await app.press(button("All samples"));
  await app.press(button("Editor"));
  await app.press("label:H1");
  await app.waitFor("text:# First proof");
  await app.press(button("Undo"));
  expect(app.texts()).not.toContain("# First proof");
});

test("changes tabs, pages, disclosure and the carousel slide", async () => {
  const app = await open(gallery);
  await app.press(button("Wayfinding"));
  await app.press("role:tab[Notes]");
  await app.press("label:Next page");
  await app.waitFor("text:Notes · page 2");
  await app.press(button("All samples"));
  await app.press(button("Layouts"));
  await app.press(button("Overview"));
  await app.waitFor("text:A native pattern notebook.");
  await app.press(button("Show details"));
  await app.waitFor("text:All samples run inside the native host.");
  await app.press("label:Next cover");
  await app.waitFor("text:Study 2 of 3");
});

test("filters and executes a command, then chooses from the project stage list", async () => {
  const app = await open(gallery);
  await app.press(button("Menus"));
  await app.type("text:Find an action", "Export");
  await app.press("text:Export notes");
  await app.waitFor("text:Selected: Export notes");
  await app.press(button("All samples"));
  await app.press(button("Pickers"));
  await app.press("label:Project stage");
  await app.press("text:Prototype");
  await app.waitFor("text:Prototype");
  expect(app.texts()).not.toContain("Sketch");
});

test("opens and closes the sheet and dismisses a toast", async () => {
  const app = await open(gallery);
  await app.press(button("Overlays"));
  await app.press(button("Open sheet"));
  await app.waitFor("text:Review settings");
  await app.press(button("Close sheet"));
  await app.press(button("All samples"));
  await app.press(button("Notifications"));
  await app.press(button("Show notification"));
  await app.waitFor("text:Proof 1 ready");
  await app.press(button("Dismiss 1"));
  expect(app.texts()).not.toContain("Proof 1 ready");
});
