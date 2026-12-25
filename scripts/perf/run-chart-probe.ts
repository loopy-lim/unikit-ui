import { chromium } from "playwright";
import { resolve } from "node:path";

const bundles = process.argv.slice(2);
if (!bundles.length) throw new Error("빌드한 차트 프로브 JS 경로를 지정하세요.");
const browser = await chromium.launch();
try {
  for (let round = 0; round < 6; round++) {
    for (const bundle of bundles) {
      const page = await browser.newPage();
      const errors: string[] = [];
      page.on("pageerror", err => errors.push(err.message));
      await page.route("https://chart.test/**", route => route.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" }));
      await page.goto(`https://chart.test/?rows=4096${round === 0 ? "&count" : ""}`);
      await page.addScriptTag({ path: resolve(bundle) });
      if (errors.length) throw new Error(errors.join("\n"));
      const run = () => page.evaluate(() => (window as Window & { runChartProbe(): Promise<{ ms: number; reads: number }> }).runChartProbe());
      await run();
      const result = await run();
      const svg = page.locator("svg");
      const box = (await svg.boundingBox())!;
      const endX = Math.floor(box.x + 620);
      const start = performance.now();
      await page.mouse.move(box.x + 80, box.y + 85);
      await page.mouse.down();
      await page.mouse.move(endX, box.y + 85, { steps: 32 });
      await svg.locator('rect[class*="fill-muted/30"]').waitFor({ state: "visible" });
      await page.mouse.up();
      await page.waitForFunction(() => !document.querySelector("svg")?.getAttribute("aria-label")?.includes("4096개 항목"));
      const dragMs = performance.now() - start;
      const expectedRows = Math.floor((620 - 48) * 4096 / 744) - Math.floor((80 - 48) * 4096 / 744) + 1;
      if (!(await svg.getAttribute("aria-label"))?.includes(`(${expectedRows}개 항목)`)) throw new Error("incorrect brush window");
      if (errors.length) throw new Error(errors.join("\n"));
      console.log(JSON.stringify({ round, bundle, ...result, dragMs }));
      await page.close();
    }
  }
} finally { await browser.close(); }
