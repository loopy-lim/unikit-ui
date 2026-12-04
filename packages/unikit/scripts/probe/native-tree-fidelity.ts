import assert from "node:assert/strict";
import { attrs, commit, keep, release, unwatched } from "@ui-sdk/core/renderer";
import { label } from "@ui-sdk/core/label";
import { toggle } from "@ui-sdk/core/toggle";
import { bindSdkPart, fireSdkEvent, installSdkEventGlobals, SdkDocument, SdkElement, SdkWindow, setSdkElementFocusMode, type SdkPrimitiveInstance } from "../../src/behaviors/ui-sdk-renderer";

const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const active = () => SdkDocument.activeElement?.id ?? null;
const describe = (record: { type: string; target: SdkElement; attributeName?: string }) => `${record.type}:${record.target.id}:${record.attributeName ?? ""}`;

function bind(instance: SdkPrimitiveInstance, tag: string) {
  const part = instance.part("root", {}, true);
  commit(part, {});
  return bindSdkPart(part, {}, attrs(part, {}, instance.get()), tag);
}

function withSlots<T>(ids: string[], run: (bindings: ReturnType<typeof bind>[]) => Promise<T>): Promise<T> {
  const instances = ids.map(id => unwatched(() => toggle({ id })));
  for (const instance of instances) keep(instance);
  const bindings = instances.map((instance, index) => bind(instance, index === 0 ? "div" : "button"));
  return run(bindings).finally(() => {
    for (const binding of bindings.reverse()) binding.unbind();
    for (const instance of instances.reverse()) {
      release(instance);
      instance.destroy();
    }
  });
}

async function implicitLabel() {
  const host = unwatched(() => toggle({ id: "tree-implicit-host" }));
  const labeller = unwatched(() => label({ id: "tree-nested-label" }));
  keep(host);
  keep(labeller);
  const hostBinding = bind(host, "div"), labelBinding = bind(labeller, "span");
  const input = new SdkElement("input");
  const hits: string[] = [];
  const listener = () => hits.push("body");
  input.id = "tree-implicit-label-input";
  try {
    labelBinding.element.setAttribute("for", input.id);
    labelBinding.element.textContent = "Display name";
    hostBinding.element.append(labelBinding.element, input);
    SdkDocument.body.addEventListener("focusin", listener);
    await settle();
    fireSdkEvent(labelBinding.element, "click", { detail: 1 });
    assert.deepEqual(
      [input.isConnected, input.getRootNode() === SdkDocument, SdkDocument.getElementById(input.id) === input, input.getAttribute("aria-labelledby"), SdkDocument.activeElement === input, hits],
      [true, true, true, labelBinding.element.id, true, ["body"]],
    );
  } finally {
    SdkDocument.body.removeEventListener("focusin", listener);
    labelBinding.unbind();
    hostBinding.unbind();
    release(host);
    release(labeller);
    host.destroy();
    labeller.destroy();
  }
}

async function unbindBlursDescendants() {
  await withSlots(["tree-unbind-host"], async ([binding]) => {
    const child = new SdkElement("button");
    binding.element.append(child);
    child.focus();
    assert.equal(SdkDocument.activeElement, child);
    binding.unbind();
    assert.deepEqual([binding.element.isConnected, child.isConnected, SdkDocument.activeElement], [false, false, null]);
    child.focus();
    assert.equal(SdkDocument.activeElement, null);
  });
}

async function focusRestoration() {
  const root = new SdkElement("main"), from = new SdkElement("button"), fallback = new SdkElement("button");
  root.append(from, fallback);
  SdkDocument.body.append(root);
  from.addEventListener("focusout", () => fallback.focus());
  from.focus();
  from.remove();
  assert.equal(SdkDocument.activeElement, fallback);
  fallback.blur();
  root.remove();
}

async function focusTransferDuringMove() {
  const root = new SdkElement("main"), source = new SdkElement("section"), destination = new SdkElement("section"), one = new SdkElement("button"), two = new SdkElement("button");
  const hits: string[] = [];
  root.append(source, destination);
  source.append(one, two);
  SdkDocument.body.append(root);
  one.addEventListener("focusout", () => {
    if (hits.length) return;
    hits.push("moved");
    two.focus();
  });
  one.focus();
  destination.append(source);
  assert.deepEqual([SdkDocument.activeElement, two.isConnected, hits], [two, true, ["moved"]]);
  two.blur();
  root.remove();
}

async function twoObservers() {
  const run = async (mutate: (removed: SdkElement) => void, second: string) => {
    const root = new SdkElement("div"), removed = new SdkElement("span");
    root.id = "tree-two-observers";
    removed.id = "tree-removed";
    root.append(removed);
    const callbacks: string[][] = [];
    const first = new SdkWindow.MutationObserver(records => {
      callbacks.push(["A", ...records.map(describe)]);
      mutate(removed);
    });
    const secondObserver = new SdkWindow.MutationObserver(records => callbacks.push(["B", ...records.map(describe)]));
    first.observe(root, { childList: true, subtree: true });
    secondObserver.observe(root, { childList: true, attributes: true, subtree: true });
    try {
      removed.remove();
      await settle();
      removed.setAttribute("data-after-b", "1");
      await settle();
      assert.deepEqual(callbacks, [["A", "childList:tree-two-observers:"], ["B", "childList:tree-two-observers:", second]]);
    } finally {
      first.disconnect();
      secondObserver.disconnect();
    }
  };
  await run(removed => removed.setAttribute("data-after-a", "1"), "attributes:tree-removed:data-after-a");
  await run(removed => removed.append(new SdkElement("i")), "childList:tree-removed:");
}

async function textReplacement() {
  const root = new SdkElement("div");
  root.id = "tree-text";
  root.textContent = "same";
  const previous = root.childNodes[0];
  const observer = new SdkWindow.MutationObserver(() => {});
  observer.observe(root, { childList: true });
  try {
    root.textContent = "same";
    assert.deepEqual([root.childNodes[0] === previous, observer.takeRecords().map(record => [[...record.addedNodes ?? []][0].textContent, [...record.removedNodes ?? []][0].textContent])], [false, [["same", "same"]]]);
    const second = root.childNodes[0];
    root.textContent = "changed";
    assert.deepEqual([second.parentElement, root.childNodes[0].parentNode, root.contains(root.childNodes[0]), observer.takeRecords()[0].removedNodes?.[0].parentElement], [null, root, true, null]);
  } finally {
    observer.disconnect();
  }
}

async function multiAppend() {
  const parent = new SdkElement("div"), a = new SdkElement("span"), b = new SdkElement("span"), c = new SdkElement("span");
  const observer = new SdkWindow.MutationObserver(() => {});
  for (const [index, node] of [a, b, c].entries()) node.id = `tree-node-${index}`;
  observer.observe(parent, { childList: true });
  parent.append(a, b, c);
  assert.deepEqual(observer.takeRecords().map(record => [...record.addedNodes ?? []].map(node => (node as SdkElement).id)), [["tree-node-0", "tree-node-1", "tree-node-2"]]);
  observer.disconnect();
}

async function eventPath() {
  const root = new SdkElement("main"), button = new SdkElement("button");
  const hits: string[] = [];
  const targets = [["element", root], ["body", SdkDocument.body], ["html", SdkDocument.documentElement], ["document", SdkDocument], ["window", SdkWindow]] as const;
  const listeners = targets.map(([name, target]) => [target, () => hits.push(name)] as const);
  SdkDocument.body.append(root);
  for (const [target, listener] of listeners) target.addEventListener("focusin", listener);
  root.append(button);
  button.focus();
  assert.deepEqual([hits, SdkDocument.documentElement.contains(button), SdkDocument.contains(button)], [["element", "body", "html", "document", "window"], true, true]);
  for (const [target, listener] of listeners) target.removeEventListener("focusin", listener);
  root.remove();
}

const scenarios: Record<string, () => Promise<void>> = {
  "implicit-label": implicitLabel,
  "unbind-blurs-descendants": unbindBlursDescendants,
  "focus-restoration": focusRestoration,
  "focus-transfer-during-move": focusTransferDuringMove,
  "two-observers": twoObservers,
  "text-replacement": textReplacement,
  "multi-append": multiAppend,
  "event-path": eventPath,
};

const mode = process.argv[2] ?? "";
assert.ok(Object.hasOwn(scenarios, mode), `unknown tree fidelity mode: ${mode}`);
installSdkEventGlobals();
setSdkElementFocusMode(true);
await scenarios[mode]();
await settle();
assert.equal(SdkDocument.activeElement, null);
