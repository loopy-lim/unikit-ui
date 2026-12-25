import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const app = dirname(dirname(fileURLToPath(import.meta.url)));
const repo = resolve(app, "../..");
const tokenPath = "packages/unikit/src/theme/tokens.ts";
const nsh = process.env.NSH_BIN || "nsh";
const [feedUrl, keyDirectory, version, buildArg, target = "linux", ...extra] = process.argv.slice(2);
const build = Number(buildArg);
const targets = target === "both" ? ["linux", "windows"] : [target];

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { stdio: "inherit", env });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${args[0]} failed (${result.status ?? result.signal})`);
}

function text(path) {
  return readFileSync(path, "utf8").trim();
}

const config = JSON.parse(text(join(app, "nsh.json")));
if (!feedUrl || !keyDirectory || !version || !Number.isSafeInteger(build) || build <= config.build
  || extra.length || targets.some((platform) => !["linux", "windows"].includes(platform))) {
  throw new Error(`Usage: bun ota/prepare.mjs <latest.json URL> <keys directory> <update version> <build greater than ${config.build}> [linux|windows|both]`);
}
const feed = new URL(feedUrl);
const local = feed.protocol === "http:" && feed.hostname === "127.0.0.1";
if ((!local && feed.protocol !== "https:") || feed.username || feed.password || feed.search || feed.hash || feed.pathname !== "/latest.json") {
  throw new Error("Use an HTTPS /latest.json URL, or http://127.0.0.1:<port>/latest.json for local tests.");
}
const keys = realpathSync(keyDirectory);
const keyLocation = relative(repo, keys);
if (!isAbsolute(keyLocation) && keyLocation !== ".." && !keyLocation.startsWith(`..${sep}`)) {
  throw new Error("Keep signing keys outside the checkout.");
}
const root = join(keys, "root.pub");
const sections = { publicKey: text(join(keys, "update.pub")), packages: { roots: [text(root)] } };
const updater = local
  ? { ...sections, packages: { ...sections.packages, source: "runtime", allowHttp: true } }
  : { ...sections, url: feed.href };
const id = local ? `${config.id}.local` : config.id;
const staging = mkdtempSync(join(tmpdir(), "unikit-nsh-ota-"));
const outputRoot = join(app, ".nsh", "ota");
mkdirSync(outputRoot, { recursive: true });
const output = mkdtempSync(join(outputRoot, "release-"));
const publicFiles = join(output, "public");

try {
  const stagedApp = join(staging, relative(repo, app));
  mkdirSync(stagedApp, { recursive: true });
  for (const entry of readdirSync(app)) {
    cpSync(join(app, entry), join(stagedApp, entry), {
      recursive: true,
      filter: (path) => !basename(path).startsWith(".") && !["node_modules", "target"].includes(basename(path)),
    });
  }
  const tokens = join(staging, tokenPath);
  mkdirSync(dirname(tokens), { recursive: true });
  cpSync(join(repo, tokenPath), tokens);
  const a2ui = join(staging, "node_modules", "@unikit-bridge", "a2ui");
  cpSync(join(repo, "packages", "a2ui"), a2ui, {
    recursive: true,
    filter: (path) => !basename(path).startsWith(".") && basename(path) !== "node_modules"
      && !path.endsWith(".test.ts") && !path.endsWith(".md"),
  });
  const manifest = join(stagedApp, "nsh.json");
  const writeManifest = (value) => writeFileSync(manifest, `${JSON.stringify(value, null, 2)}\n`);
  if (local) {
    writeFileSync(join(stagedApp, "ota", "local-feed.ts"), `export const localUpdateFeed = ${JSON.stringify(feed.href)};\n`);
  }
  writeManifest({ ...config, id, updater });
  for (const platform of targets) {
    const destination = join(output, "installer", platform);
    const format = platform === "linux" ? ["--format", "deb"] : [];
    run(nsh, ["package", "--target", platform, ...format, stagedApp, "--out", destination]);
    if (platform === "linux") {
      run("tar", ["-cJf", join(destination, `${config.name}.tar.xz`), "-C", destination, config.name], {
        ...process.env, XZ_OPT: "-T2 -6",
      });
    }
  }

  mkdirSync(publicFiles);
  writeManifest({ ...config, id, updater, version, build });
  const packagePath = join(publicFiles, `${id}-${build}.nshpkg`);
  run(nsh, ["publish", stagedApp, "--key", join(keys, "release.secret"), "--cert", join(keys, "release.cert"),
    "--source-map", "none", "--out", packagePath]);
  run(nsh, ["verify", packagePath, "--root", root]);
  run(nsh, ["update-manifest", "--entry", stagedApp, "--package", packagePath, "--key", join(keys, "update.secret"),
    "--out", publicFiles]);

  writeFileSync(join(publicFiles, "_headers"), `/latest.json\n  Cache-Control: no-cache\n/latest.json.sig\n  Cache-Control: no-cache\n/${basename(packagePath)}\n  Content-Type: application/octet-stream\n`);
  writeFileSync(join(output, "release.json"), `${JSON.stringify({ manifestUrl: feed.href, targets })}\n`);
  console.log(`Installer: ${join(output, "installer")}\nFeed: ${publicFiles}\nManifest URL: ${feed.href}`);
} catch (error) {
  rmSync(output, { recursive: true, force: true });
  throw error;
} finally {
  rmSync(staging, { recursive: true, force: true });
}
