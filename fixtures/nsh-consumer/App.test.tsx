import { expect, open, test } from "nsh/test";

test("applies UniKit tokens and activates the labeled native button", async () => {
  const app = await open("./App.tsx");
  expect(app.viewStyle("id:surface")?.backgroundColor).toBe("#ffffffff");
  expect(app.viewStyle("role:button[Dark mode]")?.backgroundColor).toBe("#18181bff");
  expect(app.texts()).toContain("Dark mode");
  await app.press("role:button[Dark mode]");
  await app.waitFor("text:Light mode");
  expect(app.viewStyle("id:surface")?.backgroundColor).toBe("#09090bff");
  expect(app.viewStyle("role:button[Light mode]")?.backgroundColor).toBe("#fafafaff");
  await app.press("role:button[Light mode]");
  await app.waitFor("text:Dark mode");
});
