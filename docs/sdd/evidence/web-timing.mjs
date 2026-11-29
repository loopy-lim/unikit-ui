import { chromium } from "playwright-core";
import { execSync } from "node:child_process";
import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";

const ROOT = "/home/loopy/dev/ll3/unikit-ui-a2ui";
const EXPO = `${ROOT}/apps/expo`;
const ONE = `${ROOT}/apps/one`;
const CHROME = execSync("ls -d /home/loopy/.cache/ms-playwright/chromium-1243/chrome-linux*/chrome | head -1").toString().trim();

function killTree(proc) {
  if (!proc || proc.exitCode !== null) return;
  try { process.kill(-proc.pid, "SIGKILL"); } catch { try { proc.kill("SIGKILL"); } catch {} }
}

async function waitReady(url, timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try { const r = await fetch(url); if (r.status === 200) return (Date.now() - t0) / 1000; } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`not ready: ${url}`);
}

const results = { runs: [] };
const browser = await chromium.launch({ executablePath: CHROME });

function withExpoMain(mainValue) {
  const pkgPath = `${EXPO}/package.json`;
  const backup = `${pkgPath}.bench-backup`;
  execSync(`cp ${pkgPath} ${backup}`);
  const pkg = JSON.parse(execSync(`cat ${pkgPath}`));
  pkg.main = mainValue;
  execSync(`cat > ${pkgPath} <<'PKGEOF'\n${JSON.stringify(pkg, null, 2)}\nPKGEOF`);
  return () => execSync(`mv ${backup} ${pkgPath}`);
}

async function pageTiming(url) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "load", timeout: 120000 });
  const loadMs = Date.now() - t0;
  await page.waitForTimeout(1200);
  const text = await page.locator("body").innerText().catch(() => "");
  await page.close();
  return { load_s: loadMs / 1000, ok: text.includes("a2ui") || text.includes("61") };
}

for (let i = 1; i <= 5; i++) {
  execSync("rm -rf /tmp/metro-cache /tmp/haste-map-* 2>/dev/null || true");
  const restore = withExpoMain("./apps/expo/benchmark-entry.tsx");
  const mlog = `/tmp/bench/web-metro-${i}.log`;
  const mproc = spawn("bunx", ["expo", "start", "--port", "8091", "--clear", "--web"], {
    cwd: EXPO, detached: true, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, CI: "1", EXPO_NO_TELEMETRY: "1" },
  });
  const mchunks = [];
  mproc.stdout.on("data", (d) => mchunks.push(d));
  mproc.stderr.on("data", (d) => mchunks.push(d));
  try {
    const boot = await waitReady("http://localhost:8091/status", 90000);
    const t = await pageTiming("http://localhost:8091/");
    results.runs.push({ side: "metro", round: i, boot_s: boot, ...t });
  } catch (e) {
    results.runs.push({ side: "metro", round: i, error: String(e).slice(0, 200) });
  } finally {
    killTree(mproc);
    restore();
    await writeFile(mlog, Buffer.concat(mchunks));
  }

  execSync(`rm -rf ${ONE}/node_modules/.vite ${ONE}/node_modules/.vxrn 2>/dev/null || true`);
  const olog = `/tmp/bench/web-one-${i}.log`;
  const oproc = spawn("bunx", ["one", "dev", "--port", "8092"], {
    cwd: ONE, detached: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CI: "1" },
  });
  const ochunks = [];
  oproc.stdout.on("data", (d) => ochunks.push(d));
  oproc.stderr.on("data", (d) => ochunks.push(d));
  try {
    const boot = await waitReady("http://localhost:8092/", 120000);
    const t = await pageTiming("http://localhost:8092/");
    results.runs.push({ side: "one", round: i, boot_s: boot, ...t });
  } catch (e) {
    results.runs.push({ side: "one", round: i, error: String(e).slice(0, 200) });
  } finally {
    killTree(oproc);
    await writeFile(olog, Buffer.concat(ochunks));
  }
  await writeFile("/tmp/bench/web-results.json", JSON.stringify(results, null, 2));
}

await browser.close();
function median(arr) { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }
const summary = {};
for (const side of ["metro", "one"]) {
  for (const key of ["boot_s", "load_s"]) {
    const vals = results.runs.filter((r) => r.side === side && !r.error).map((r) => r[key]);
    if (vals.length) summary[`${side}.${key}`] = { median: median(vals), min: Math.min(...vals), max: Math.max(...vals) };
  }
}
results.summary = summary;
await writeFile("/tmp/bench/web-results.json", JSON.stringify(results, null, 2));
console.log(JSON.stringify(summary, null, 2));
