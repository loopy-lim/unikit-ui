import assert from "node:assert/strict";
import { attrs, commit, keep, release, unwatched } from "@ui-sdk/core/renderer";
import { tabs } from "@ui-sdk/core/tabs";
import { label } from "@ui-sdk/core/label";
import { scrollArea } from "@ui-sdk/core/scroll-area";
import { createSdkAgent } from "../../src/behaviors/ui-sdk-agent";
import { bindSdkPart, fireSdkEvent, installSdkEventGlobals, SdkDocument, SdkElement, type SdkPrimitiveInstance } from "../../src/behaviors/ui-sdk-renderer";

function bind(instance: SdkPrimitiveInstance, slot: string, props: Record<string, unknown> = {}) {
  const part = instance.part(slot, props, true) as never;
  commit(part, props);
  return bindSdkPart(part, props, attrs(part, props, instance.get()));
}

const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const observerKeys = ["MutationObserver", "ResizeObserver"];
const descriptors = () => [...observerKeys, "document", "window", "Event"].map(key => Object.getOwnPropertyDescriptor(globalThis, key));
const mode = process.argv[2];
if (mode === "browser") {
  const Document = class {};
  Object.assign(globalThis, { Document, document: new Document() });
  for (const key of observerKeys) {
    Object.defineProperty(globalThis, key, { value: class {}, configurable: false, writable: false });
  }
  const before = descriptors();
  installSdkEventGlobals();
  assert.deepEqual(descriptors(), before);
} else if (mode === "MutationObserver" || mode === "ResizeObserver" || mode === "late-lock") {
  let hostCalls = 0;
  const host = class {
    constructor() { hostCalls++; }
    observe() { throw new TypeError("Host observers do not support virtual nodes"); }
  };
  if (mode === "late-lock") installSdkEventGlobals();
  const key = mode === "late-lock" ? "ResizeObserver" : mode;
  const lockedObserverError = (error: unknown) => error instanceof Error && error.message.includes(key) && /locked/i.test(error.message);
  Object.defineProperty(globalThis, key, { value: host, configurable: false, writable: false });
  const before = descriptors();
  if (mode !== "late-lock") {
    for (let attempt = 0; attempt < 2; attempt++) {
      assert.throws(installSdkEventGlobals, lockedObserverError);
      assert.deepEqual(descriptors(), before);
      assert.equal(SdkDocument.documentElement.parentNode, null);
    }
  }
  const labeller = unwatched(() => label({}));
  const scroll = unwatched(() => scrollArea({}));
  const scrollTo = SdkElement.prototype.scrollTo;
  let scrolls = 0;
  SdkElement.prototype.scrollTo = () => { scrolls++; };
  try {
    for (const [instance, slot] of [[labeller, "root"], [scroll, "viewport"]] as const) {
      keep(instance);
      try {
        const part = instance.part(slot, {}, true);
        assert.throws(() => bind(instance, slot), lockedObserverError);
        for (const field of ["ref", "el", "binding"]) assert.equal(Reflect.get(part, field), undefined);
        assert.deepEqual(descriptors(), before);
      } finally {
        release(instance);
        instance.destroy();
      }
    }
    scroll.api.scrollToEnd({ behavior: "instant" });
    await settle();
    assert.equal(scrolls, 0);
    assert.equal(hostCalls, 0);
  } finally {
    SdkElement.prototype.scrollTo = scrollTo;
  }
} else {
  const agent = createSdkAgent();
  const instance = unwatched(() => tabs({ id: "probe-text-tabs", defaultValue: "a" }));
  keep(instance);
  const bindings: ReturnType<typeof bind>[] = [];
  const mount = (slot: string, props?: Record<string, unknown>) => {
    const binding = bind(instance, slot, props);
    bindings.push(binding);
    return binding.element;
  };
  try {
    const root = mount("root");
    const list = mount("list");
    const a = mount("tab", { value: "a" });
    SdkDocument.body.append(root);
    root.append(list);
    if (mode === "snapshot") {
      list.append(a);
      a.textContent = "Inbox";
      const component = agent.snapshot().find(entry => entry.component === "tabs");
      assert.equal(component?.items?.find(item => item.value === "a")?.label, "Inbox", JSON.stringify(component));
      const text = SdkDocument.createTreeWalker(root).nextNode();
      assert.deepEqual(text, a.childNodes[0]);
      assert.equal(Reflect.get(text!, "data"), "Inbox");
    } else if (mode === "mixed-tabs") {
      const legacy = mount("tab", { value: "legacy" });
      const c = mount("tab", { value: "c" });
      const linked = ["linked-1", "linked-2"].map(value => mount("tab", { value }));
      const detached = mount("tab", { value: "detached" });
      list.append(c, a);
      for (const tab of linked) tab.parentElement = list;
      new SdkElement("div").append(detached);
      const expected = [c, a, ...linked, legacy];
      assert.ok(expected.every(tab => tab.isConnected));
      assert.equal(detached.isConnected, false);
      assert.equal(legacy.parentElement, SdkDocument.body);
      for (const [index, tab] of expected.entries()) {
        for (const next of expected.slice(index + 1)) {
          assert.equal(tab.compareDocumentPosition(next) & 4, 4);
          assert.equal(next.compareDocumentPosition(tab) & 2, 2);
        }
      }
      a.focus();
      fireSdkEvent(list, "keydown", { key: "ArrowLeft", target: a });
      assert.equal(SdkDocument.activeElement, c);
      for (const [index, tab] of expected.slice(0, -1).entries()) {
        fireSdkEvent(list, "keydown", { key: "ArrowRight", target: tab });
        assert.equal(SdkDocument.activeElement, expected[index + 1]);
      }
    } else {
      assert.equal(mode, "detached-tabs");
      const group = new SdkElement("div");
      const b = mount("tab", { value: "b" });
      list.append(group);
      group.append(a, b);
      await settle();
      a.focus();
      assert.equal(fireSdkEvent(list, "keydown", { key: "ArrowRight", target: a }).defaultPrevented, true);
      assert.equal(SdkDocument.activeElement, b);
      assert.equal(instance.get().value, "b");
      let blurs = 0;
      b.blurObserver = () => { blurs++; };
      group.append(b);
      assert.equal(SdkDocument.activeElement, b);
      assert.equal(blurs, 0);
      await settle();
      group.remove();
      assert.equal(blurs, 1);
      assert.equal(SdkDocument.activeElement, null);
      assert.ok(!a.isConnected && !b.isConnected && list.isConnected);
      b.focus();
      assert.equal(SdkDocument.activeElement, null);
      assert.equal(fireSdkEvent(list, "keydown", { key: "ArrowLeft", target: b }).defaultPrevented, false);
      assert.equal(instance.get().value, "b");
      await settle();
      assert.equal(fireSdkEvent(list, "keydown", { key: "ArrowLeft", target: b }).defaultPrevented, false);
      assert.equal(SdkDocument.activeElement, null);
      list.append(group);
      b.focus();
      fireSdkEvent(list, "keydown", { key: "ArrowLeft", target: b });
      assert.equal(SdkDocument.activeElement, a);
      assert.equal(instance.get().value, "a");
      const staging = new SdkElement("div");
      staging.append(group);
      assert.equal(SdkDocument.activeElement, null);
      assert.equal(fireSdkEvent(list, "keydown", { key: "ArrowRight", target: a }).defaultPrevented, false);
      assert.equal(instance.get().value, "a");
      group.remove();
    }
  } finally {
    for (const binding of bindings.reverse()) binding.unbind();
    release(instance);
    instance.destroy();
  }
  await settle();
  assert.equal(SdkDocument.activeElement, null);
}
