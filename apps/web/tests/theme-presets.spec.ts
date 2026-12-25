import { test, expect } from "@playwright/test";
import { themePresets } from "../../../packages/unikit/src/theme/presets";

test("프리셋 선택·재방문·초기화가 페이지와 포털 색상을 전환한다", async ({ page }) => {
  await page.goto("/components/button");
  const root = page.locator("html");
  await root.evaluate(el => el.style.setProperty("--primary", "270 70% 40%"));
  const open = page.getByRole("button", { name: "테마 사용자 정의" });
  await open.click();
  const portalButton = page.getByRole("button", { name: "Blue", exact: true });
  await page.getByRole("button", { name: "Blue", exact: true }).click();
  await expect(portalButton).toHaveCSS("--primary", themePresets.blue.light["--primary"]);
  await page.getByRole("button", { name: "테마 초기화" }).click();
  await expect(open).toHaveCSS("--primary", "270 70% 40%");
  await page.getByRole("button", { name: "Emerald", exact: true }).click();
  await page.reload();
  await expect(open).toHaveCSS("--primary", themePresets.emerald.light["--primary"]);
});
