import { expect, test } from "@playwright/test";

const comparisons = [
  { name: "unikit", route: "/parity" },
  { name: "shadcn", route: "/parity/reference" },
] as const;

for (const { name, route } of comparisons) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${name} 설정 화면은 320px에서 잘리지 않는다 (${colorScheme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 680 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.addInitScript((scheme) => localStorage.setItem("unikit-color-scheme", scheme), colorScheme);
      await page.goto(route);
      await expect(page.getByText("표시 설정")).toBeVisible();
      await expect(page.locator("html")).toHaveClass(colorScheme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      await expect(page.locator("main")).toHaveScreenshot(`${name}-320-${colorScheme}.png`);
      await page.addStyleTag({ content: "html { font-size: 125%; }" });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    });
  }
}

for (const { name, route } of comparisons) {
  test(`${name} Button의 링크와 HTML 폼 제출`, async ({ page }) => {
  await page.goto(route);
  const link = page.getByRole("link", { name: "설정 처음으로" });
  await expect(link.locator("xpath=ancestor::button")).toHaveCount(0);
  await link.click();
  await expect(page).toHaveURL(/#parity-top$/);
  await expect(page.getByText("저장: 0회")).toBeVisible();
  await page.getByRole("button", { name: "설정 저장" }).click();
  await expect(page.getByText("저장: 1회")).toBeVisible();
});

test(`${name} Select 선택·Slider 확정·Dialog 초점 복귀`, async ({ page }) => {
  await page.goto(route);
  const density = page.getByRole("combobox", { name: "목록 간격" });
  await density.click();
  await page.getByRole("option", { name: "좁게" }).click();
  await expect(page.getByTestId("parity-density")).toHaveText("선택: 좁게");
  await expect(page.getByRole("listbox")).not.toBeVisible();
  if (name === "unikit") {
    const form = page.locator("form");
    const valueAfterReset = await form.evaluate((element: HTMLFormElement) => {
      element.reset();
      return new FormData(element).get("density");
    });
    expect(valueAfterReset).toBe("일반");
    await expect(page.getByTestId("parity-density")).toHaveText("선택: 일반");
    await density.click();
    await page.getByRole("option", { name: "좁게" }).click();
  }
  await expect(density).toBeFocused();

  const slider = page.getByRole("slider");
  await slider.focus();
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuenow", "40");
  await expect(page.getByTestId("parity-volume")).toHaveText("볼륨: 40, 확정: 1회");
  const track = (await page.getByTestId("parity-slider").boundingBox())!;
  const thumb = (await slider.boundingBox())!;
  const y = thumb.y + thumb.height / 2;
  if (name === "unikit") {
    await page.mouse.click(track.x + track.width * 0.85, y, { button: "right" });
    await expect(page.getByTestId("parity-volume")).toHaveText("볼륨: 40, 확정: 1회");
  }
  await page.mouse.move(thumb.x + thumb.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * 0.7, y, { steps: 4 });
  await expect(slider).toHaveAttribute("aria-valuenow", "70");
  await expect(page.getByTestId("parity-volume")).toHaveText("볼륨: 70, 확정: 1회");
  await page.mouse.up();
  await expect(page.getByTestId("parity-volume")).toHaveText("볼륨: 70, 확정: 2회");

  const trigger = page.getByRole("button", { name: "변경 사항 확인" });
  await expect(trigger.locator("button")).toHaveCount(0);
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "변경 사항" });
  await expect(dialog).toHaveAccessibleDescription("간격: 좁게, 볼륨: 70");
  await expect(dialog.getByRole("button", { name: "편집으로 돌아가기" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "선택 초기화" }).click();
  await expect(page.getByTestId("parity-density")).toHaveText("선택: 일반");
});
}

test("긴 목록은 필요한 방향의 스크롤 버튼을 활성화한다", async ({ page }) => {
  await page.goto("/parity/long-list");
  await page.getByRole("combobox", { name: "페이지 선택" }).click();
  const down = page.getByRole("button", { name: "Scroll down" });
  const up = page.getByRole("button", { name: "Scroll up" });
  await expect(down).toBeEnabled();
  await expect(up).toBeDisabled();
  await down.press("Enter");
  await expect(up).toBeEnabled();
  await up.click();
  await expect(up).toBeDisabled();
});
