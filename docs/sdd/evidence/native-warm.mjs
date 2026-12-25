import { spawn } from "node:child_process";
import { execSync } from "node:child_process";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";

const ROOT = "/home/loopy/dev/ll3/unikit-ui-a2ui";
const EXPO = `${ROOT}/apps/expo`;
const ONE = `${ROOT}/apps/one`;
const METRO_DEMO = `${EXPO}/app/demo/a2ui.tsx`;
const ONE_DEMO = `${ONE}/app/index.tsx`;
const TOGGLE_A = "A2UI v1.0";
const TOGGLE_B = "A2UI v1.1";
const ROUNDS = 5;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function chunkText(chunks) { return Buffer.concat(chunks).toString("utf8"); }
function countOneModuleBuilds(chunks) { return (chunkText(chunks).match(/\(1 module\)/g) || []).length; }
async function waitForIncrementalBuild(chunks, before, timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const text = chunkText(chunks);
    const lines = text.split("\n").filter((l) => l.includes("(1 module)") && /Bundled (\d+)ms/.test(l));
    if (lines.length > before) {
      const m = lines[lines.length - 1].match(/Bundled (\d+)ms/);
      if (m) return Number(m[1]);
    }
    await sleep(100);
  }
  return null;
}



function killTree(proc) {
  if (!proc || proc.exitCode !== null) return;
  try { process.kill(-proc.pid, "SIGKILL"); } catch { try { proc.kill("SIGKILL"); } catch {} }
}

async function waitReady(url, timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try { const r = await fetch(url); if (r.status === 200) return (Date.now() - t0) / 1000; } catch {}
    await sleep(250);
  }
  throw new Error(`server not ready: ${url}`);
}

async function fetchBundle(url, outFile) {
  const t0 = Date.now();
  const r = await fetch(url);
  const buf = Buffer.from(await r.arrayBuffer());
  const secs = (Date.now() - t0) / 1000;
  if (outFile) await writeFile(outFile, buf);
  return { secs, bytes: buf.length, status: r.status, text: buf.length < 3e7 ? buf.toString("utf8") : "" };
}

async function readState(path) {
  const s = await readFile(path, "utf8");
  if (s.includes(TOGGLE_A)) return TOGGLE_A;
  if (s.includes(TOGGLE_B)) return TOGGLE_B;
  throw new Error(`toggle target missing in ${path}`);
}

async function toggle(path) {
  const cur = await readState(path);
  const next = cur === TOGGLE_A ? TOGGLE_B : TOGGLE_A;
  const s = await readFile(path, "utf8");
  await writeFile(`${path}.swaptmp`, s.replace(cur, next));
  await rename(`${path}.swaptmp`, path);
  return next;
}

function withExpoMain(mainValue) {
  const pkgPath = `${EXPO}/package.json`;
  const backup = `${pkgPath}.bench-backup`;
  execSync(`cp ${pkgPath} ${backup}`);
  const pkg = JSON.parse(execSync(`cat ${pkgPath}`));
  pkg.main = mainValue;
  execSync(`cat > ${pkgPath} <<'PKGEOF'\n${JSON.stringify(pkg, null, 2)}\nPKGEOF`);
  return () => execSync(`mv ${backup} ${pkgPath}`);
}

async function metroRound(i) {
  const restore = withExpoMain("./apps/expo/benchmark-entry.tsx");
  const log = `/tmp/bench/warm-metro-${i}.log`;
  const proc = spawn("bunx", ["expo", "start", "--port", "8091"], {
    cwd: EXPO, detached: true, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, CI: "1", EXPO_NO_TELEMETRY: "1" },
  });
  const chunks = [];
  proc.stdout.on("data", (d) => chunks.push(d));
  proc.stderr.on("data", (d) => chunks.push(d));
  try {
    const boot = await waitReady("http://localhost:8091/status", 90000);
    await sleep(500);
    const url = "http://localhost:8091/apps/expo/benchmark-entry.bundle?platform=android&dev=true&lazy=true";
    const warm = await fetchBundle(url);
    await sleep(300);
    const cached = await fetchBundle(url);
    const before = countOneModuleBuilds(chunks);
    const now = await toggle(METRO_DEMO);
    await sleep(200);
    await fetchBundle(url);
    const incMs = await waitForIncrementalBuild(chunks, before, 8000);
    return {
      side: "metro", round: i, boot_s: boot,
      warm_s: warm.secs, cached_s: cached.secs,
      rebuild_s: incMs === null ? -1 : incMs / 1000,
      warm_ok: warm.status === 200 && warm.bytes > 1e6,
      cached_ok: cached.status === 200 && cached.bytes > 1e6,
      rebuild_ok: incMs !== null,
      bytes: warm.bytes,
    };
  } finally {
    killTree(proc);
    restore();
    await writeFile(log, Buffer.concat(chunks));
  }
}

async function oneRound(i) {
  const log = `/tmp/bench/warm-one-${i}.log`;
  const proc = spawn("bunx", ["one", "dev", "--port", "8092"], {
    cwd: ONE, detached: true, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, CI: "1" },
  });
  const chunks = [];
  proc.stdout.on("data", (d) => chunks.push(d));
  proc.stderr.on("data", (d) => chunks.push(d));
  try {
    const boot = await waitReady("http://localhost:8092/", 120000);
    await sleep(500);
    const url = "http://localhost:8092/index.bundle?platform=android&dev=true";
    const warm = await fetchBundle(url);
    await sleep(300);
    const cached = await fetchBundle(url);
    const now = await toggle(ONE_DEMO);
    await sleep(700);
    const rebuild = await fetchBundle(url);
    return {
      side: "one", round: i, boot_s: boot,
      warm_s: warm.secs, cached_s: cached.secs, rebuild_s: rebuild.secs,
      warm_ok: warm.status === 200 && warm.bytes > 1e6,
      cached_ok: cached.status === 200 && cached.bytes > 1e6,
      rebuild_ok: rebuild.status === 200 && rebuild.bytes > 1e6 && rebuild.text.includes(`${now} · One`),
      bytes: warm.bytes,
    };
  } finally {
    killTree(proc);
    await writeFile(log, Buffer.concat(chunks));
  }
}

async function prime(side) {
  if (side === "metro") {
    const restore = withExpoMain("./apps/expo/benchmark-entry.tsx");
    const proc = spawn("bunx", ["expo", "start", "--port", "8091"], {
      cwd: EXPO, detached: true, stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, CI: "1", EXPO_NO_TELEMETRY: "1" },
    });
    try {
      await waitReady("http://localhost:8091/status", 90000);
      await sleep(500);
      await fetchBundle("http://localhost:8091/apps/expo/benchmark-entry.bundle?platform=android&dev=true&lazy=true");
    } finally { killTree(proc); restore(); }
  } else {
    const proc = spawn("bunx", ["one", "dev", "--port", "8092"], {
      cwd: ONE, detached: true, stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, CI: "1" },
    });
    try {
      await waitReady("http://localhost:8092/", 120000);
      await sleep(500);
      await fetchBundle("http://localhost:8092/index.bundle?platform=android&dev=true");
    } finally { killTree(proc); }
  }
}

await mkdir("/tmp/bench", { recursive: true });
const results = {
  meta: { started: new Date().toISOString(), uptime: execSync("uptime").toString().trim(), nproc: execSync("nproc").toString().trim() },
  runs: [],
};

await prime("metro");
await prime("one");
await writeFile("/tmp/bench/native-warm-results.json", JSON.stringify(results, null, 2));

for (let i = 1; i <= ROUNDS; i++) {
  results.runs.push(await metroRound(i));
  results.runs.push(await oneRound(i));
  await writeFile("/tmp/bench/native-warm-results.json", JSON.stringify(results, null, 2));
}

for (const p of [METRO_DEMO, ONE_DEMO]) {
  if ((await readState(p)) !== TOGGLE_A) await toggle(p);
}

function median(arr) { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }
const summary = {};
for (const side of ["metro", "one"]) {
  for (const key of ["boot_s", "warm_s", "cached_s", "rebuild_s"]) {
    const vals = results.runs.filter((r) => r.side === side).map((r) => r[key]).filter((v) => v >= 0);
    summary[`${side}.${key}`] = { median: +median(vals).toFixed(3), min: +Math.min(...vals).toFixed(3), max: +Math.max(...vals).toFixed(3) };
  }
}
results.summary = summary;
await writeFile("/tmp/bench/native-warm-results.json", JSON.stringify(results, null, 2));
console.log(JSON.stringify(summary, null, 2));
console.log("validity:", results.runs.map((r) => `${r.side}${r.round}:${r.warm_ok ? "W" : "!"}${r.cached_ok ? "C" : "!"}${r.rebuild_ok ? "R" : "!"}`).join(" "));
