import assert from "node:assert/strict";
import { attrs, commit, keep, present, release, unwatched } from "@ui-sdk/core/renderer";
import { field } from "@ui-sdk/core/field";
import { input } from "@ui-sdk/core/input";
import { bindSdkPart, fireSdkEvent, installSdkFormGlobals, SdkDocument, typeSdkValue, type SdkPrimitiveInstance } from "../../src/behaviors/ui-sdk-renderer";

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

const HostEvent = globalThis.Event;
installSdkFormGlobals();
assert.equal(globalThis.Event, HostEvent);
assert.equal(typeof (globalThis as { document?: unknown }).document, "undefined");

function use(create: () => SdkPrimitiveInstance, slots: string[]) {
  const instance = unwatched(create);
  keep(instance);
  const mounted = slots.map(slot => {
    const part = instance.part(slot, {}, true);
    commit(part, {});
    const binding = bindSdkPart(part, {}, attrs(part, {}, instance.get()), String((instance.get() as { element?: string }).element ?? "unknown"));
    return { part, ...binding };
  });
  return { instance, mounted };
}

const form = use(() => field({ id: "probe-form-globals-field", invalid: true }), ["root", "label", "description", "error", "control"]);
const changes: unknown[] = [];
const entry = use(() => input({ id: "probe-form-globals-input", onValueChange: (value: unknown) => changes.push(value) }), ["root"]);
const [, label, , error, control] = form.mounted;
try {
  await settle();
  assert.ok([...form.mounted, ...entry.mounted].every(binding => binding.element.isConnected && binding.element.parentNode === SdkDocument.body));
  fireSdkEvent(label.element, "click", { detail: 1 });
  assert.equal(SdkDocument.activeElement, control.element);
  assert.equal(present(error.part as never, {}, form.instance.get()), true);
  form.instance.setOptions({ id: "probe-form-globals-field", invalid: false });
  assert.equal(present(error.part as never, {}, form.instance.get()), false);
  typeSdkValue(entry.mounted[0].element, "native");
  assert.deepEqual([(entry.instance.get() as { value: string }).value, changes.at(-1)], ["native", "native"]);
  entry.instance.api.setValue("programmatic");
  assert.equal(entry.mounted[0].element.value, "programmatic");
  entry.instance.api.clear();
  assert.equal(entry.mounted[0].element.value, "");
  const entryElement = entry.mounted[0].element;
  entryElement.addEventListener("cancelable-probe", event => {
    assert.equal(event.target, entryElement);
    event.preventDefault();
  });
  const event = new HostEvent("cancelable-probe", { cancelable: true });
  assert.equal(entryElement.dispatchEvent(event), false);
  assert.equal(event.defaultPrevented, true);
} finally {
  for (const binding of [...form.mounted, ...entry.mounted].reverse()) binding.unbind();
  for (const { instance } of [entry, form].reverse()) {
    release(instance);
    instance.destroy();
  }
}
assert.equal(SdkDocument.body.children.length, 0);
