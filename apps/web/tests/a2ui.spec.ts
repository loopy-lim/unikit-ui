import { expect, test } from "@playwright/test";

test("the React renderer applies the shared A2UI profile action", async ({ page }) => {
  await page.goto("/parity/a2ui");
  const name = page.getByRole("textbox", { name: "Display name" });
  const alerts = page.getByRole("checkbox", { name: "Include alerts" });
  const apply = page.getByRole("button", { name: "Apply profile" });
  await expect(page.getByText("No profile applied yet.")).toBeVisible();
  await apply.click();
  await expect(page.getByText("Enter a display name before applying.")).toBeVisible();
  await name.fill("  Jun  ");
  await alerts.press("Space");
  await expect(alerts).toBeChecked();
  await apply.click();
  await expect(page.getByText("Applied profile: Jun · Alerts on.")).toBeVisible();
  await alerts.click();
  await expect(page.getByText("Applied profile: Jun · Alerts on.")).toBeVisible();
  await apply.click();
  await expect(page.getByText("Applied profile: Jun · Alerts off.")).toBeVisible();
});
