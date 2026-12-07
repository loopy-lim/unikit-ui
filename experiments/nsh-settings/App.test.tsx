import { expect, open, test } from "nsh/test";

test("opens the native component catalog and sends an A2UI action from the app", async () => {
  const app = await open("./App.tsx");
  await app.press("role:button[Catalog]");
  await app.waitFor("text:Native catalog");
  await app.press("role:button[A2UI]");
  await app.press("role:button[Apply profile]");
  await app.waitFor("text:Enter a display name before applying.");
  await app.type("label:Display name", "  Jun  ");
  await app.press("role:checkbox[Include alerts]");
  await app.press("role:button[Apply profile]");
  await app.waitFor("text:Applied profile: Jun · Alerts on.");
  await app.press("role:checkbox[Include alerts]");
  expect(app.texts()).toContain("Applied profile: Jun · Alerts on.");
  await app.press("role:button[Apply profile]");
  await app.waitFor("text:Applied profile: Jun · Alerts off.");
  await app.press("role:button[Updates]");
  await app.waitFor("text:Install a build with an OTA feed to check for signed updates.");
  await app.press("role:button[Settings]");
  await app.waitFor("label:Display name");
});

test("applies a trimmed name and the selected notification preference", async () => {
  const app = await open("./App.tsx");
  await app.waitFor("text:No profile applied yet.");
  await expect(app.press("role:button[Apply profile]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  await app.type("label:Display name", "  Ada  ");
  await app.press("role:switch[Notifications]");
  expect(app.texts()).toContain("No profile applied yet.");
  await app.press("role:button[Apply profile]");
  expect(app.texts()).toContain("Ada");
  expect(app.texts()).toContain("Alerts on");

  await app.press("role:switch[Notifications]");
  expect(app.texts()).toContain("Alerts on");
  await app.press("role:button[Apply profile]");
  expect(app.texts()).toContain("Alerts off");
});

test("keyboard submission ignores whitespace and applies a valid name", async () => {
  const app = await open("./App.tsx");
  await app.type("label:Display name", "   ");
  await app.submit("label:Display name");
  expect(app.texts()).toContain("No profile applied yet.");
  expect(app.enabled("role:button[Apply profile]")).toBe(false);

  await app.type("label:Display name", "Jun");
  await app.submit("label:Display name");
  expect(app.texts()).toContain("Jun");
  expect(app.texts()).toContain("Alerts off");
});

test("switches the app palette in both directions without clearing the applied profile", async () => {
  const app = await open("./App.tsx");
  await app.type("label:Display name", "Ada");
  await app.press("role:button[Apply profile]");
  expect(app.texts()).toContain("Light mode");
  expect(app.viewStyle("id:settings")?.backgroundColor).toBe("#ffffffff");

  await app.press("role:switch[Dark mode]");
  await app.waitFor("text:Dark mode");
  expect(app.viewStyle("id:settings")?.backgroundColor).toBe("#09090bff");
  expect(app.texts()).toContain("Ada");

  await app.press("role:switch[Dark mode]");
  await app.waitFor("text:Light mode");
  expect(app.viewStyle("id:settings")?.backgroundColor).toBe("#ffffffff");
  expect(app.texts()).toContain("Ada");
});
