import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const manifestContext = Buffer.from("nsh-updater-manifest\0");

function base64(text, length) {
  if (typeof text !== "string") throw new Error("Missing NSH manifest signature or public key.");
  const trimmed = text.trim();
  const bytes = Buffer.from(trimmed, "base64");
  if (bytes.length !== length || bytes.toString("base64") !== trimmed) {
    throw new Error("Invalid NSH manifest signature or public key encoding.");
  }
  return bytes;
}

export async function signedManifest(bytes, signature, publicKey, appId) {
  const key = await crypto.subtle.importKey("raw", base64(publicKey, 32), "Ed25519", false, ["verify"]);
  if (!await crypto.subtle.verify("Ed25519", key, base64(signature, 64), Buffer.concat([manifestContext, bytes]))) {
    throw new Error("The NSH manifest signature does not match the installer's public key.");
  }
  const manifest = JSON.parse(bytes.toString("utf8"));
  const pkg = manifest?.package;
  if (manifest?.id !== appId || !Number.isSafeInteger(pkg?.build) || pkg.build <= 0
    || !Number.isSafeInteger(pkg.size) || pkg.size <= 0 || !/^[a-f0-9]{64}$/.test(pkg.sha256)) {
    throw new Error("The feed must contain a signed package for this app with a valid build, size and hash.");
  }
  return manifest;
}

export function installerTrust(installers, appId, url) {
  const baseline = installers[0];
  const roots = baseline?.packages?.roots;
  if (!Array.isArray(roots) || roots.length !== 1 || typeof roots[0] !== "string" || !roots[0]
    || installers.some((item) => item.id !== appId || item.url !== url || item.publicKey !== baseline.publicKey
      || JSON.stringify(item.packages?.roots) !== JSON.stringify(roots))) {
    throw new Error("The installers must pin the same keys, exactly one package root, and the same Pages feed.");
  }
  return { publicKey: baseline.publicKey, root: roots[0] };
}

export function packageName(manifest) {
  const expected = `${manifest.id}-${manifest.package.build}.nshpkg`;
  if (manifest.package.url !== expected) throw new Error("The signed manifest must name a local release package.");
  return expected;
}

export function verifyReleasePackage(manifest, bytes, root, nsh = process.env.NSH_BIN || "nsh") {
  if (bytes.length !== manifest.package.size || createHash("sha256").update(bytes).digest("hex") !== manifest.package.sha256) {
    throw new Error("The package does not match the signed manifest's size and SHA-256.");
  }
  const directory = mkdtempSync(join(tmpdir(), "unikit-nsh-trust-"));
  try {
    const pack = join(directory, "release.nshpkg");
    const pub = join(directory, "root.pub");
    writeFileSync(pack, bytes);
    writeFileSync(pub, `${root}\n`);
    const result = spawnSync(nsh, ["verify", pack, "--root", pub], { encoding: "utf8" });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`The release package is not trusted by the installer root: ${result.stderr.trim()}`);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export function assertForwardRelease(candidate, live) {
  if (candidate.manifest.package.build < live.manifest.package.build) {
    throw new Error("Refusing to publish a build older than the live feed.");
  }
  if (candidate.manifest.package.build === live.manifest.package.build && !candidate.bytes.equals(live.bytes)) {
    throw new Error("This build already has a different live manifest. Use a higher build number.");
  }
}
