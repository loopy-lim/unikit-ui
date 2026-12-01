import { expect, test } from "@playwright/test";

const cases = [
  { trigger: "안내 열기", name: "안내", dismiss: "안내 닫기", role: "dialog", backdrop: "dialog-backdrop", closesOnOutside: true },
  { trigger: "삭제 확인 열기", name: "삭제 확인", dismiss: "삭제 취소", role: "alertdialog", backdrop: "alert-backdrop", closesOnOutside: false },
  { trigger: "필터 열기", name: "필터", dismiss: "필터 닫기", role: "dialog", backdrop: "drawer-backdrop", closesOnOutside: true },
] as const;

for (const { trigger, name, dismiss, role, backdrop, closesOnOutside } of cases) {
  test(`${name}에 명시적 Portal과 Overlay를 조합한다`, async ({ page }) => {
    await page.goto("/parity/overlays");
    const opener = page.getByRole("button", { name: trigger });
    const modal = page.getByRole(role, { name, exact: true });
    const background = page.getByTestId(backdrop);
    await expect(background).toHaveCount(0);
    await opener.click();
    await expect(modal).toBeVisible();
    await expect(page.locator('[aria-modal="true"]')).toHaveCount(1);
    await expect(background).toBeVisible();
    await expect(background).toHaveCSS("position", "fixed");
    await expect(background).toHaveAttribute("aria-hidden", "true");
    await expect(modal.getByRole("button", { name: dismiss })).toBeFocused();
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("hidden");
    await page.mouse.click(1200, 30);
    if (!closesOnOutside) {
      await expect(modal).toBeVisible();
      await page.keyboard.press("Shift+Tab");
      await expect(modal.getByRole("button", { name: dismiss })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(modal).toBeVisible();
      await modal.getByRole("button", { name: dismiss }).click();
    }
    await expect(modal).toHaveCount(0);
    await expect(background).toHaveCount(0);
    await expect(opener).toBeFocused();
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("");
  });
}

test("중첩 AlertDialog는 상위 Dialog의 Escape를 가리고 포커스를 돌려준다", async ({ page }) => {
  await page.goto("/parity/overlays");
  await page.getByRole("button", { name: "안내 열기" }).click();
  const dialog = page.getByRole("dialog", { name: "안내", exact: true });
  const nestedTrigger = dialog.getByRole("button", { name: "안내에서 삭제 확인" });
  await nestedTrigger.click();
  const alert = page.getByRole("alertdialog", { name: "삭제 확인" });
  const cancel = alert.getByRole("button", { name: "삭제 취소" });
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(alert).toBeVisible();
  await expect(dialog).toBeVisible();
  await cancel.click();
  await expect(alert).toHaveCount(0);
  await expect(nestedTrigger).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "안내 열기" })).toBeFocused();
});
