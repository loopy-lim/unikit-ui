import { expect, test } from "@playwright/test";

test("검색을 처음 열 때 대화상자를 불러오고 닫은 뒤 다시 검색할 수 있다", async ({ page }) => {
  await page.goto("/components/button");
  const trigger = page.getByRole("button", { name: /문서 검색 열기/ }).first();
  await trigger.click();
  const input = page.getByPlaceholder("컴포넌트, 블록, 테마 검색...");
  await expect(input).toBeFocused();
  await input.fill("accordion");
  await expect(page.getByRole("dialog").getByText("Accordion", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(input).not.toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(input).toBeFocused();
});
