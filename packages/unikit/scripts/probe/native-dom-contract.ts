import assert from "node:assert/strict";
import { attrs, commit, keep, unwatched } from "@ui-sdk/core/renderer";
import { tabs } from "@ui-sdk/core/tabs";
import { toggle } from "@ui-sdk/core/toggle";
import { label } from "@ui-sdk/core/label";
import { scrollArea } from "@ui-sdk/core/scroll-area";
import { createSdkAgent } from "../../src/behaviors/ui-sdk-agent";
import { bindSdkPart, fireSdkEvent, installSdkEventGlobals, SdkDocument, type SdkPrimitiveInstance } from "../../src/behaviors/ui-sdk-renderer";

function bind(instance: SdkPrimitiveInstance, slot: string, props: Record<string, unknown> = {}) {
  const part = instance.part(slot, props, true) as never;
  commit(part, props);
  return bindSdkPart(part, props, attrs(part, props, instance.get())).element;
}

const mode = process.argv[2];
if (mode === "browser") {
  const Document = class {};
  const MutationObserver = class {};
  Object.assign(globalThis, { Document, document: new Document(), MutationObserver });
  installSdkEventGlobals();
  assert.equal(globalThis.MutationObserver, MutationObserver);
} else if (mode === "MutationObserver" || mode === "ResizeObserver") {
  const rejection = new TypeError(`Failed to execute 'observe' on '${mode}': parameter 1 is not of type 'ReactNativeElement'.`);
  const host = class { observe() { throw rejection; } disconnect() {} };
  Object.defineProperty(globalThis, mode, { value: host, configurable: false, writable: false });
  installSdkEventGlobals();
  const lockedObserverError = (error: unknown) => error instanceof Error && error.cause === rejection && error.message.includes(mode) && /locked/i.test(error.message);
  const instance = mode === "MutationObserver" ? unwatched(() => label({})) : unwatched(() => scrollArea({}));
  keep(instance);
  assert.throws(() => bind(instance, mode === "MutationObserver" ? "root" : "viewport"), lockedObserverError);
  const control = unwatched(() => toggle({}));
  keep(control);
  if (mode === "ResizeObserver") bind(control, "root");
  else {
    assert.throws(() => bind(control, "root"), lockedObserverError);
    process.once("uncaughtException", labelTreeObservationError => assert.equal(labelTreeObservationError, rejection));
  }
} else {
  const agent = createSdkAgent();
  const instance = unwatched(() => tabs({ id: "probe-text-tabs", defaultValue: "a" }));
  keep(instance);
  const root = bind(instance, "root");
  const list = bind(instance, "list");
  const a = bind(instance, "tab", { value: "a" });
  SdkDocument.body.append(root);
  root.append(list);
  list.append(a);
  if (mode === "snapshot") {
    a.textContent = "Inbox";
    const component = agent.snapshot().find(entry => entry.component === "tabs");
    assert.equal(component?.items?.find(item => item.value === "a")?.label, "Inbox", JSON.stringify(component));
    const text = SdkDocument.createTreeWalker(root).nextNode();
    assert.deepEqual(text, a.childNodes[0]);
    assert.equal(Reflect.get(text!, "data"), "Inbox");
  } else {
    assert.equal(mode, "mixed-tabs");
    const b = bind(instance, "tab", { value: "b" });
    a.focus();
    assert.ok(a.isConnected && b.isConnected);
    fireSdkEvent(list, "keydown", { key: "ArrowRight", target: a });
    assert.equal(SdkDocument.activeElement, b);
  }
}
