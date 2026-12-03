import assert from "node:assert/strict";
import { attrs, commit, keep, release, unwatched } from "@ui-sdk/core/renderer";
import { toggle } from "@ui-sdk/core/toggle";
import { bindSdkPart, installSdkEventGlobals } from "../../src/behaviors/ui-sdk-renderer";

const writable = process.argv[2] === "writable";
const host = class { observe() {} disconnect() {} };
for (const key of ["MutationObserver", "ResizeObserver"]) {
  Object.defineProperty(globalThis, key, { value: host, configurable: false, writable, enumerable: true });
}
installSdkEventGlobals();
const keys = ["MutationObserver", "ResizeObserver"];
const before = keys.map(key => Object.getOwnPropertyDescriptor(globalThis, key));
if (!writable) assert.equal(before[0]?.value, host);
const instance = unwatched(() => toggle({ id: "probe-locked-global" }));
keep(instance);
const part = instance.part("root", {}, true);
commit(part, {});
const bound = bindSdkPart(part, {}, attrs(part, {}, instance.get()));
assert.deepEqual(keys.map(key => Object.getOwnPropertyDescriptor(globalThis, key)), before);
bound.unbind();
release(instance);
instance.destroy();
