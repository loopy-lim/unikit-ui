import { test } from "@playwright/test";

import { catalog } from "../components/showcase/catalog";

const PREVIEW_TAB = "미리보기";
const SETTLE_MS = 400;

for (const item of catalog) {
  test(`dom audit — ${item.name}`, async ({ page }) => {
    await page.goto(`/components/${item.name}`);
    await page
      .getByRole("button", { name: PREVIEW_TAB })
      .first()
      .waitFor();
    await page.waitForTimeout(SETTLE_MS);

    const findings = await page.evaluate(() => {
      const out: string[] = [];
      const isRendered = (el: Element) => {
        for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
          const st = getComputedStyle(n);
          if (st.display === "none" || st.visibility === "hidden") return false;
        }
        return true;
      };
      const doc = document.documentElement;
      if (doc.scrollWidth > window.innerWidth + 1) {
        out.push(
          `horizontal overflow: document ${doc.scrollWidth}px > viewport ${window.innerWidth}px`,
        );
      }
      for (const el of Array.from(
        document.querySelectorAll<HTMLElement>("body *"),
      )) {
        if (!isRendered(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.right > doc.clientWidth + 1 || r.left < -1) {
          out.push(
            `clipped <${el.tagName.toLowerCase()} class="${el.className.toString().slice(0, 60)}"> left=${Math.round(r.left)} right=${Math.round(r.right)}`,
          );
          if (out.length > 12) break;
        }
      }
      for (const svg of Array.from(document.querySelectorAll("svg"))) {
        if (!isRendered(svg)) continue;
        const r = svg.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) {
          out.push(
            `collapsed icon ${Math.round(r.width)}x${Math.round(r.height)} class="${svg.getAttribute("class")?.slice(0, 60) ?? ""}"`,
          );
        }
      }
      const luminance = (color: string) => {
        const m = color.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/);
        if (!m) return null;
        if (m[4] !== undefined && parseFloat(m[4]) === 0) return null;
        const channel = (v: string) => {
          const x = parseFloat(v) / 255;
          return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * channel(m[1]) + 0.7152 * channel(m[2]) + 0.0722 * channel(m[3]);
      };
      for (const el of Array.from(
        document.querySelectorAll<HTMLElement>("main *"),
      )) {
        const hasOwnText = Array.from(el.childNodes).some(
          (n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 1,
        );
        if (!hasOwnText || !isRendered(el)) continue;
        const fg = luminance(getComputedStyle(el).color);
        let bg: number | null = null;
        for (let n: HTMLElement | null = el; n && bg === null; n = n.parentElement) {
          bg = luminance(getComputedStyle(n).backgroundColor);
        }
        if (fg === null || bg === null) continue;
        const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
        if (ratio < 3) {
          out.push(
            `low contrast ${ratio.toFixed(2)}:1 text "${(el.textContent ?? "").trim().slice(0, 24)}"`,
          );
        }
      }
      return out;
    });

    if (findings.length > 0) {
      throw new Error(
        `[${item.name}] 렌더링 감사 위반:\n${findings.map((f) => `  - ${f}`).join("\n")}`,
      );
    }
  });
}
