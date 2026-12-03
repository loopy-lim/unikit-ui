import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { ChartContainer, ChartLineSeries, ChartBrush } from "../../packages/unikit/src/components/chart";

const query = new URLSearchParams(location.search);
const count = 4096;
let reads = 0;
const data = Array.from({ length: count }, (_, i) => query.has("count")
  ? { x: String(i), get v() { reads++; return i % 127; } }
  : { x: String(i), v: i % 127 });
const host = document.body.appendChild(document.createElement("div"));
const root = createRoot(host);
flushSync(() => root.render(<ChartContainer width={800} height={200} config={{ v: { label: "value" } }} data={data}>
  <ChartLineSeries dataKey="v" /><ChartBrush />
</ChartContainer>));
const svg = host.querySelector("svg")!;
const path = svg.querySelector("path")!.getAttribute("d");
const box = svg.getBoundingClientRect();
Object.assign(window, { async runChartProbe() {
  reads = 0;
  const start = performance.now();
  for (let i = 0; i < 128; i++) {
    const x = 50 + (i * 73) % 738;
    await new Promise<void>((resolve, reject) => {
      const observer = new MutationObserver(() => {
        observer.disconnect(); clearTimeout(timer); resolve();
      });
      const timer = setTimeout(() => { observer.disconnect(); reject(new Error(`no commit: ${i}`)); }, 2000);
      observer.observe(svg, { subtree: true, childList: true, attributes: true });
      svg.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientX: box.left + x, clientY: box.top + 85 }));
    });
    const dot = svg.querySelector("circle");
    const index = Math.floor((x - 48) * count / 744);
    const cx = 48 + 744 * (index + 0.5) / count;
    const cy = 176 - 168 * (index % 127) / 200;
    if (!dot || Math.abs(Number(dot.getAttribute("cx")) - cx) > 0.001 || Math.abs(Number(dot.getAttribute("cy")) - cy) > 0.001) throw new Error(`hover ${i}: marker mismatch`);
  }
  const ms = performance.now() - start;
  if (!path || svg.querySelector("path")?.getAttribute("d") !== path) throw new Error("series path changed");
  return { ms, reads };
} });
