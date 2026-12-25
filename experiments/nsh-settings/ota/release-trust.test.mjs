import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifyReleasePackage } from "./release-policy.mjs";

test("a later installer cannot change roots and stop trusting the live NSH package", () => {
  const nsh = process.env.NSH_BIN || "nsh";
  const dir = mkdtempSync(join(tmpdir(), "unikit-nsh-trust-test-"));
  const id = "dev.unikit.nshsettings.trusttest";
  const path = (file) => join(dir, file);
  const run = (...args) => {
    const result = spawnSync(nsh, args, { cwd: dir, encoding: "utf8" });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(result.stderr);
  };
  try {
    writeFileSync(path("nsh.json"), JSON.stringify({ id, name: "Trust test", version: "1.0.0", build: 2 }));
    writeFileSync(path("App.tsx"), 'import { mount, Text } from "nsh"; mount(() => <Text>Installed</Text>);');
    for (const key of ["first-root", "different-root", "release"]) run("keygen", path(key));
    run("certify", "--root", path("first-root.secret"), "--key", path("release.pub"), "--apps", id, "-o", path("release.cert"));
    run("publish", dir, "--key", path("release.secret"), "--cert", path("release.cert"), "-o", path("live.nshpkg"));
    const bytes = readFileSync(path("live.nshpkg"));
    const manifest = { id, package: { build: 2, size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") } };
    expect(() => verifyReleasePackage(manifest, bytes, readFileSync(path("first-root.pub"), "utf8").trim(), nsh)).not.toThrow();
    expect(() => verifyReleasePackage(manifest, bytes, readFileSync(path("different-root.pub"), "utf8").trim(), nsh)).toThrow("not trusted");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
