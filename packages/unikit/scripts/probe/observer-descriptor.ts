import assert from "node:assert/strict";
import { attrs, commit, keep, release, unwatched } from "@ui-sdk/core/renderer";
import { toggle } from "@ui-sdk/core/toggle";
import { bindSdkPart, installSdkEventGlobals } from "../../src/behaviors/ui-sdk-renderer";

const mode = process.argv[2];
const host = class { observe() {} disconnect() {} };
const keys = ["MutationObserver", "ResizeObserver"];
const descriptors = () => keys.map(key => Object.getOwnPropertyDescriptor(globalThis, key));
for (const key of keys) {
  const descriptor = mode === "accessor"
    ? { get: () => host, configurable: true, enumerable: true }
    : { value: host, configurable: mode === "configurable", writable: mode === "writable", enumerable: true };
  Object.defineProperty(globalThis, key, descriptor);
}
const setup = descriptors();
installSdkEventGlobals();
const before = descriptors();
assert.notEqual(before[0]?.value, host);
assert.deepEqual(before[1], setup[1]);
const instance = unwatched(() => toggle({ id: "probe-locked-global" }));
keep(instance);
const part = instance.part("root", {}, true);
commit(part, {});
const bound = bindSdkPart(part, {}, attrs(part, {}, instance.get()));
assert.deepEqual(descriptors(), before);
bound.unbind();
release(instance);
instance.destroy();
