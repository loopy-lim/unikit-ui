import { expect, test } from "@playwright/test";

test("비활성 슬롯 클릭이 부모로 전달되지 않는다", async ({ page }) => {
  await page.goto("/parity/bridge-contract");
  const status = page.getByRole("status");
  await page.getByRole("button", { name: "클릭 확인" }).click();
  await expect(status).toHaveText("클릭: 1회");

  const disabledSlot = page.getByText("비활성 슬롯");
  await expect(disabledSlot).toHaveAttribute("aria-disabled", "true");
  const bounds = (await disabledSlot.boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await expect(status).toHaveText("클릭: 1회");
});

test("TextInput과 textarea가 부모의 RTL 방향을 상속한다", async ({ page }) => {
  await page.goto("/parity/bridge-contract");
  await expect(page.getByRole("textbox", { name: "한 줄 입력" })).toHaveCSS("direction", "rtl");
  await expect(page.getByRole("textbox", { name: "여러 줄 입력" })).toHaveCSS("direction", "rtl");
});
