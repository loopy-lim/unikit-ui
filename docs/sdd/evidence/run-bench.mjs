import { spawn } from "node:child_process";
import { rm, mkdir, writeFile, cp } from "node:fs/promises";
import { existsSync, readdirSync, statSync } from "node:fs";
import { execSync } from "node:child_process";

const ROOT = "/home/loopy/dev/ll3/unikit-ui-a2ui";
const EXPO = `${ROOT}/apps/expo`;
const ONE = `${ROOT}/apps/one`;
const ROUNDS = Number(process.env.ROUNDS ?? 5);
const PHASE = process.env.PHASE ?? "dev";

const results = { meta: {}, runs: [] };

function killTree(proc) {
  if (!proc || proc.exitCode !== null) return;
  try {
    process.kill(-proc.pid, "SIGKILL");
  } catch {
    try { proc.kill("SIGKILL"); } catch {}
  }
}

async function waitReady(url, timeoutMs, check) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(url);
      if (check(r)) return (Date.now() - t0) / 1000;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`server not ready: ${url}`);
}

async function timeBundle(url, outFile) {
  const t0 = Date.now();
  const r = await fetch(url);
  const buf = Buffer.from(await r.arrayBuffer());
  const secs = (Date.now() - t0) / 1000;
  if (outFile) await writeFile(outFile, buf);
  return { secs, bytes: buf.length, status: r.status };
}

function clearMetro() {
  execSync("rm -rf /tmp/metro-cache /tmp/haste-map-* 2>/dev/null || true");
}

function clearOne() {
  execSync(`rm -rf ${ONE}/node_modules/.vite ${ONE}/node_modules/.vxrn 2>/dev/null || true`);
}

function withExpoProbeMain(mainValue) {
  const pkgPath = `${EXPO}/package.json`;
  const backup = `${pkgPath}.bench-backup`;
  execSync(`cp ${pkgPath} ${backup}`);
  const pkg = JSON.parse(execSync(`cat ${pkgPath}`));
  pkg.main = mainValue;
  execSync(`cat > ${pkgPath} <<'PKGEOF'\n${JSON.stringify(pkg, null, 2)}\nPKGEOF`);
  return async () => {
    execSync(`mv ${backup} ${pkgPath}`);
  };
}

async function metroDevRound(i) {
  clearMetro();
  const restore = withExpoProbeMain("./apps/expo/benchmark-entry.tsx");
  const log = `/tmp/bench/metro-dev-${i}.log`;
  const proc = spawn("bunx", ["expo", "start", "--port", "8091", "--clear"], {
    cwd: EXPO,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, CI: "1", EXPO_NO_TELEMETRY: "1" },
  });
  const chunks = [];
  proc.stdout.on("data", (d) => chunks.push(d));
  proc.stderr.on("data", (d) => chunks.push(d));
  try {
    const boot = await waitReady("http://localhost:8091/status", 90000, (r) => r.status === 200);
    await new Promise((r) => setTimeout(r, 1500));
    const bundle = await timeBundle(
      "http://localhost:8091/apps/expo/benchmark-entry.bundle?platform=android&dev=true",
      `/tmp/bench/metro-dev-${i}.bundle.js`,
    );
    return { side: "metro", kind: "dev", round: i, boot_s: boot, ...bundle };
  } finally {
    killTree(proc);
    await restore();
    await writeFile(log, Buffer.concat(chunks));
  }
}

async function oneDevRound(i) {
  clearOne();
  const log = `/tmp/bench/one-dev-${i}.log`;
  const proc = spawn("bunx", ["one", "dev", "--port", "8092"], {
    cwd: ONE,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, CI: "1" },
  });
  const chunks = [];
  proc.stdout.on("data", (d) => chunks.push(d));
  proc.stderr.on("data", (d) => chunks.push(d));
  try {
    const boot = await waitReady("http://localhost:8092/", 120000, (r) => r.status === 200);
    await new Promise((r) => setTimeout(r, 1500));
    const bundle = await timeBundle(
      "http://localhost:8092/index.bundle?platform=android&dev=true",
      `/tmp/bench/one-dev-${i}.bundle.js`,
    );
    return { side: "one", kind: "dev", round: i, boot_s: boot, ...bundle };
  } finally {
    killTree(proc);
    await writeFile(log, Buffer.concat(chunks));
  }
}

async function timedCmd(cmd, cwd) {
  const t0 = Date.now();
  const p = spawn("bash", ["-c", cmd], { cwd, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  p.stdout.on("data", (d) => (out += d));
  p.stderr.on("data", (d) => (out += d));
  const code = await new Promise((r) => p.on("close", r));
  return { secs: (Date.now() - t0) / 1000, code, out };
}

async function metroExportRound(i) {
  clearMetro();
  const restore = withExpoProbeMain("./benchmark-entry.tsx");
  try {
    const r = await timedCmd(
      `bunx expo export --platform android --output-dir /tmp/bench/metro-export-${i}`,
      EXPO,
    );
    const dir = `/tmp/bench/metro-export-${i}/_expo/static/js/android`;
    const size = existsSync(dir)
      ? readdirSync(dir).reduce((sum, f) => sum + statSync(`${dir}/${f}`).size, 0)
      : 0;
    return { side: "metro", kind: "export", round: i, secs: r.secs, exit: r.code, bundle_bytes: Number(size || 0) };
  } finally {
    await restore();
  }
}

async function oneExportRound(i) {
  clearOne();
  const r = await timedCmd("bunx one build --platform android", ONE);
  const size = existsSync(`${ONE}/dist/android.js`)
    ? execSync(`stat -c %s ${ONE}/dist/android.js`).toString().trim()
    : "0";
  return { side: "one", kind: "export", round: i, secs: r.secs, exit: r.code, bundle_bytes: Number(size) };
}

await mkdir("/tmp/bench", { recursive: true });
results.meta = {
  started: new Date().toISOString(),
  uptime: execSync("uptime").toString().trim(),
  nproc: execSync("nproc").toString().trim(),
  phase: PHASE,
};

for (let i = 1; i <= ROUNDS; i++) {
  if (PHASE === "dev") {
    results.runs.push(await metroDevRound(i));
    results.runs.push(await oneDevRound(i));
  } else {
    results.runs.push(await metroExportRound(i));
    results.runs.push(await oneExportRound(i));
  }
  await writeFile("/tmp/bench/results.json", JSON.stringify(results, null, 2));
}

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}
const summary = {};
for (const side of ["metro", "one"]) {
  for (const key of ["boot_s", "secs", "bundle_bytes"]) {
    const vals = results.runs.filter((r) => r.side === side).map((r) => r[key]).filter((v) => typeof v === "number");
    if (vals.length) summary[`${side}.${key}`] = { median: median(vals), min: Math.min(...vals), max: Math.max(...vals) };
  }
}
results.summary = summary;
await writeFile("/tmp/bench/results.json", JSON.stringify(results, null, 2));
console.log(JSON.stringify(summary, null, 2));
