import { expect, test } from "@playwright/test";

test("막대 차트의 툴팁이 가리킨 행의 값을 표시하고 포인터가 떠나면 닫힌다", async ({ page }) => {
  await page.goto("/components/chart");
  const chart = page.getByRole("img", { name: /데스크톱 최소 152/ });
  const bars = chart.locator('rect[rx="4"]');
  await expect(bars).toHaveCount(3);
  const box = (await bars.nth(1).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const tooltipValue = page.getByText("186", { exact: true });
  await expect(tooltipValue).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(tooltipValue).not.toBeVisible();
});
