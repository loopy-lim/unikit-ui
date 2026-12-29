import { expect, test } from "@playwright/test";

test("시스템 테마는 저장하지 않고 직접 선택한 테마만 유지한다", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "색 테마 전환" });
  await expect(toggle.locator(".lucide-sun")).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(await page.evaluate(() => localStorage.getItem("unikit-color-scheme"))).toBeNull();
  await toggle.click();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(toggle.locator(".lucide-moon")).toBeVisible();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
});

test("팀 설정을 전체 코드로 복사하고 설치 명령으로 이동한다", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const demo = page.locator("#preview");
  const name = '테스트 "팀" {1}';
  await demo.getByRole("textbox").fill(name);
  await demo.getByRole("switch").click();
  await demo.getByRole("tab", { name: "멤버" }).click();
  await demo.getByRole("button", { name: "TeamSettings.tsx 전체 코드 복사" }).click();
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await expect.poll(clipboard).toContain(`useState(${JSON.stringify(name)})`);
  expect(await clipboard()).toContain('useState("members")');
  expect(await clipboard()).toContain("useState(false)");
  await demo.getByRole("link", { name: "프로젝트에 추가하기" }).press("Enter");
  await expect(page.locator("#install")).toBeFocused();
  await page.getByRole("button", { name: "명령어 복사" }).click();
  await expect.poll(clipboard).toContain("bun add @unikit-bridge/ui");
});

test("문서 허브(/docs)와 UniKit Engine 독립 런타임 링크가 정상 렌더링된다", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="https://unikit.ll3.kr/engine"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://unikit.ll3.kr/docs?topic=engine"]').first()).toBeVisible();
  await page.goto("/docs");
  await expect(page.getByRole("heading", { level: 1, name: /UniKit UI/ })).toBeVisible();
  await expect(page.locator('a[href="https://unikit.ll3.kr/engine"]').first()).toBeVisible();
  await expect(page.locator('a[href="https://unikit.ll3.kr/docs?topic=engine"]').first()).toBeVisible();
  await page.getByRole("button", { name: "npm", exact: true }).click();
  await expect(page.locator("#install")).toContainText("npm install @unikit-bridge/ui");
});
