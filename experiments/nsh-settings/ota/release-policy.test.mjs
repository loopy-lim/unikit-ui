import { expect, test } from "bun:test";
import { assertForwardRelease, installerTrust, packageName, signedManifest } from "./release-policy.mjs";

const id = "dev.unikit.nshsettings";
const keys = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
const publicKey = Buffer.from(await crypto.subtle.exportKey("raw", keys.publicKey)).toString("base64");

function release(build, sha256 = "a".repeat(64)) {
  const manifest = { id, package: { build, sha256, size: 100 } };
  return { manifest, bytes: Buffer.from(JSON.stringify(manifest)) };
}

async function sign(bytes) {
  const framed = Buffer.concat([Buffer.from("nsh-updater-manifest\0"), bytes]);
  return Buffer.from(await crypto.subtle.sign("Ed25519", keys.privateKey, framed)).toString("base64");
}

test("accepts the signed manifest and rejects changed bytes, a bad signature or the wrong app", async () => {
  const { bytes, manifest } = release(2);
  const signature = await sign(bytes);
  expect(await signedManifest(bytes, signature, publicKey, id)).toEqual(manifest);
  await expect(signedManifest(Buffer.concat([bytes, Buffer.from(" ")]), signature, publicKey, id)).rejects.toThrow("signature");
  await expect(signedManifest(bytes, Buffer.alloc(64).toString("base64"), publicKey, id)).rejects.toThrow("signature");
  await expect(signedManifest(bytes, signature, publicKey, `${id}.other`)).rejects.toThrow("for this app");
});

test("requires the Linux and Windows installers to pin the same feed and trust keys", () => {
  const url = "https://unikit-ui-nsh-ota.pages.dev/latest.json";
  const installer = { id, url, publicKey, packages: { roots: ["root-a"] } };
  expect(installerTrust([installer, { ...installer }], id, url)).toEqual({ publicKey, root: "root-a" });
  expect(() => installerTrust([installer, { ...installer, publicKey: "other" }], id, url)).toThrow("same keys");
  expect(() => installerTrust([installer, { ...installer, packages: { roots: ["root-b"] } }], id, url)).toThrow("same keys");
  expect(() => installerTrust([installer, { ...installer, url: `${url}.old` }], id, url)).toThrow("same keys");
  expect(() => installerTrust([{ ...installer, packages: { roots: ["root-a", "root-b"] } }], id, url)).toThrow("exactly one");
});

test("only release package basenames can be fetched from a verified manifest", () => {
  const { manifest } = release(2);
  const url = `${id}-2.nshpkg`;
  expect(packageName({ ...manifest, package: { ...manifest.package, url } })).toBe(url);
  expect(() => packageName({ ...manifest, package: { ...manifest.package, url: `https://elsewhere.invalid/${url}` } })).toThrow("local release package");
});

test("rejects older releases and new bytes for a live build but permits identical retries", () => {
  const live = release(3);
  expect(() => assertForwardRelease(release(2), live)).toThrow("older");
  expect(() => assertForwardRelease(release(3, "b".repeat(64)), live)).toThrow("already");
  expect(() => assertForwardRelease(release(3), live)).not.toThrow();
  expect(() => assertForwardRelease(release(4), live)).not.toThrow();
});
