import assert from "node:assert/strict";
import { attrs, commit, keep, release, unwatched } from "@ui-sdk/core/renderer";
import { tabs } from "@ui-sdk/core/tabs";
import { label } from "@ui-sdk/core/label";
import { bindSdkPart, fireSdkEvent, installSdkEventGlobals, SdkDocument, SdkElement, SdkWindow, setSdkElementFocusMode } from "../../src/behaviors/ui-sdk-renderer";

const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const active = () => SdkDocument.activeElement?.id ?? null;

type Step = { value: unknown; active: string | null };

function useTabs(id: string) {
  const instance = unwatched(() => tabs({ id, defaultValue: "a" }));
  keep(instance);
  const bound: { unbind: () => void }[] = [];
  const slot = (name: string, props: Record<string, unknown> = {}) => {
    const part = instance.part(name, props, true);
    commit(part, props);
    const binding = bindSdkPart(part, props, attrs(part, props, instance.get()));
    bound.push(binding);
    return binding.element;
  };
  const root = slot("root");
  const list = slot("list");
  SdkDocument.body.append(root);
  root.append(list);
  return {
    instance,
    root,
    list,
    tab: (value: string) => slot("tab", { value }),
    state: (): Step => ({ value: instance.get().value, active: active() }),
    key: (target: SdkElement, key: string) => fireSdkEvent(list, "keydown", { key, target }).defaultPrevented,
    async dispose() {
      for (const binding of bound.reverse()) binding.unbind();
      release(instance);
      instance.destroy();
      root.remove();
      await settle();
    },
  };
}

type TabsKit = ReturnType<typeof useTabs>;

async function detachedGroup(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b");
  const group = new SdkElement("div");
  s.list.append(group);
  group.append(a, b);
  await settle();
  a.focus();
  s.key(a, "ArrowRight");
  assert.deepEqual(s.state(), { value: "b", active: b.id });
  b.focus();
  group.remove();
  assert.equal(b.isConnected, false);
  assert.deepEqual(s.state(), { value: "b", active: null });
  assert.equal(s.key(b, "ArrowLeft"), false);
  await settle();
  assert.deepEqual(s.state(), { value: "b", active: null });
}

async function linkedGroup(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b"), c = s.tab("c");
  const group = new SdkElement("div");
  s.list.append(group, c);
  a.parentElement = group;
  b.parentElement = group;
  assert.deepEqual(group.children, [a, b]);
  await settle();
  a.focus();
  assert.equal(s.key(a, "ArrowRight"), true);
  assert.deepEqual(s.state(), { value: "b", active: b.id });
  const hits: string[] = [];
  for (const [name, target] of [["list", s.list], ["group", group]] as const) {
    target.addEventListener("review", () => hits.push(name));
  }
  SdkDocument.addEventListener("review", () => hits.push("document"));
  SdkWindow.addEventListener("review", () => hits.push("window"));
  group.remove();
  assert.deepEqual([a, b, c].map(tab => tab.isConnected), [false, false, true]);
  assert.deepEqual(s.state(), { value: "b", active: null });
  assert.equal(s.key(b, "ArrowLeft"), false);
  fireSdkEvent(s.list, "review", { target: b });
  assert.deepEqual(hits, ["group"]);
  b.focus();
  await settle();
  assert.deepEqual(s.state(), { value: "b", active: null });
}

async function removedLeaf(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b"), c = s.tab("c");
  s.list.append(a, b, c);
  await settle();
  a.focus();
  s.key(a, "ArrowRight");
  assert.deepEqual(s.state(), { value: "b", active: b.id });
  b.remove();
  assert.equal(b.isConnected, false);
  const hits: string[] = [];
  for (const [name, target] of [["list", s.list], ["document", SdkDocument], ["window", SdkWindow]] as const) {
    target.addEventListener("review", () => hits.push(name));
  }
  assert.equal(s.key(b, "ArrowLeft"), false);
  fireSdkEvent(s.list, "review", { target: b });
  assert.deepEqual(hits, []);
  assert.deepEqual(s.state(), { value: "b", active: null });
}

async function remainingSibling(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b"), c = s.tab("c");
  const group = new SdkElement("div");
  s.list.append(group, c);
  group.append(a, b);
  await settle();
  a.focus();
  s.key(a, "ArrowRight");
  group.remove();
  await settle();
  c.focus();
  assert.equal(s.key(c, "ArrowRight"), true);
  await settle();
  assert.deepEqual(s.state(), { value: "b", active: c.id });
}

async function ancestorMove(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b");
  const first = new SdkElement("div"), second = new SdkElement("div");
  s.list.append(first, second);
  first.append(a, b);
  await settle();
  a.focus();
  s.key(a, "ArrowRight");
  assert.deepEqual(s.state(), { value: "b", active: b.id });
  const c = s.tab("c");
  second.append(c);
  await settle();
  s.key(b, "ArrowRight");
  assert.deepEqual(s.state(), { value: "c", active: c.id });
  s.list.append(first);
  assert.deepEqual(s.list.children, [second, first]);
  assert.equal(c.compareDocumentPosition(a) & 4, 4);
  assert.equal(SdkDocument.activeElement, c);
  await settle();
  assert.equal(s.key(b, "Home"), true);
  assert.deepEqual(s.state(), { value: "a", active: a.id });
}

async function sameParentMove(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b"), c = s.tab("c");
  s.list.append(a, b, c);
  await settle();
  a.focus();
  s.list.append(b);
  assert.deepEqual([s.list.children, active()], [[a, c, b], a.id]);
  await settle();
  s.key(a, "ArrowRight");
  assert.deepEqual(s.state(), { value: "c", active: c.id });
}

async function lateTabOtherGroup(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b");
  const first = new SdkElement("div"), second = new SdkElement("div");
  s.list.append(first, second);
  first.append(a, b);
  await settle();
  a.focus();
  s.key(a, "ArrowRight");
  const c = s.tab("c");
  second.append(c);
  await settle();
  s.key(b, "ArrowRight");
  assert.deepEqual(s.state(), { value: "c", active: c.id });
  first.remove();
  await settle();
  assert.equal(a.isConnected, false);
  c.focus();
  assert.equal(s.key(c, "ArrowRight"), true);
  await settle();
  assert.deepEqual(s.state(), { value: "a", active: c.id });
}

async function mountedAfterSettling(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b"), c = s.tab("c");
  await settle();
  assert.ok([a, b, c].every(tab => tab.isConnected && tab.parentNode === SdkDocument.body));
  s.list.append(a, c, b);
  await settle();
  assert.ok([a, b, c].every(tab => tab.parentNode === s.list));
  a.focus();
  s.key(a, "ArrowRight");
  assert.deepEqual(s.state(), { value: "c", active: c.id });
}

async function linkedLeaf() {
  const parent = new SdkElement("div"), child = new SdkElement("button");
  SdkDocument.body.append(parent);
  child.parentElement = parent;
  assert.deepEqual(parent.children, [child]);
  child.focus();
  assert.deepEqual([child.isConnected, active()], [true, child.id]);
  child.remove();
  assert.deepEqual([child.isConnected, active(), parent.children], [false, null, []]);
  child.focus();
  assert.equal(active(), null);
  parent.remove();
}

async function detachedLabelRoot() {
  const instance = unwatched(() => label({ id: "tree-detached-label" }));
  keep(instance);
  const part = instance.part("root", {}, true);
  commit(part, {});
  const { element: labelElement, unbind } = bindSdkPart(part, {}, attrs(part, {}, instance.get()));
  const wrapper = new SdkElement("section"), input = new SdkElement("input");
  input.id = "tree-still-connected";
  labelElement.setAttribute("for", input.id);
  SdkDocument.body.append(wrapper, input);
  wrapper.append(labelElement);
  await settle();
  assert.equal(labelElement.getRootNode(), SdkDocument);
  fireSdkEvent(labelElement, "click", { detail: 1 });
  assert.equal(active(), input.id);
  input.blur();
  wrapper.remove();
  await settle();
  assert.equal(labelElement.isConnected, false);
  assert.equal(labelElement.getRootNode(), wrapper);
  fireSdkEvent(labelElement, "click", { detail: 1 });
  assert.equal(active(), null);
  unbind();
  release(instance);
  instance.destroy();
}

async function textContentReplacesChildren() {
  const instance = unwatched(() => label({ id: "tree-replaced-label" }));
  keep(instance);
  const part = instance.part("root", {}, true);
  commit(part, {});
  const { element: labelElement, unbind } = bindSdkPart(part, {}, attrs(part, {}, instance.get()));
  const parent = new SdkElement("div"), control = new SdkElement("input");
  control.id = "tree-control";
  labelElement.setAttribute("for", control.id);
  SdkDocument.body.append(labelElement, parent);
  parent.append(control);
  await settle();
  assert.equal(control.getAttribute("aria-labelledby"), labelElement.id);
  parent.textContent = "replacement";
  await settle();
  assert.deepEqual(parent.children, []);
  assert.deepEqual([control.isConnected, SdkDocument.getElementById(control.id), control.getAttribute("aria-labelledby")], [false, null, null]);
  unbind();
  release(instance);
  instance.destroy();
}

async function implicitSlotChildren() {
  const instances = ["tree-host-append", "tree-guest-append", "tree-host-link", "tree-guest-link"].map(id => unwatched(() => label({ id })));
  for (const instance of instances) keep(instance);
  const bound = instances.map(instance => {
    const part = instance.part("root", {}, true);
    commit(part, {});
    return bindSdkPart(part, {}, attrs(part, {}, instance.get()));
  });
  const [appendHost, appendGuest, linkHost, linkGuest] = bound.map(binding => binding.element);
  const state = (host: SdkElement, guest: SdkElement) => [host.isConnected, guest.isConnected, host.parentNode === SdkDocument.body, host.getRootNode() === SdkDocument];
  try {
    assert.deepEqual(state(appendHost, appendGuest), [true, true, true, true]);
    appendHost.focus();
    appendHost.append(appendGuest);
    assert.deepEqual([state(appendHost, appendGuest), SdkDocument.activeElement], [[true, true, true, true], appendHost]);
    appendGuest.focus();
    assert.equal(SdkDocument.activeElement, appendGuest);
    appendGuest.blur();
    linkHost.focus();
    linkGuest.parentElement = linkHost;
    assert.deepEqual([state(linkHost, linkGuest), SdkDocument.activeElement], [[true, true, true, true], linkHost]);
    linkGuest.focus();
    assert.equal(SdkDocument.activeElement, linkGuest);
    linkHost.remove();
    assert.deepEqual([linkHost.isConnected, linkGuest.isConnected, linkGuest.getRootNode()], [false, false, linkHost]);
  } finally {
    for (const binding of bound.reverse()) binding.unbind();
    for (const instance of instances.reverse()) {
      release(instance);
      instance.destroy();
    }
  }
}

async function transientObserverLifecycle() {
  const record = (entry: { type: string; target: SdkElement; attributeName?: string }) => `${entry.type}:${entry.target.id}:${entry.attributeName ?? ""}`;
  const mount = () => {
    const parent = new SdkElement("section"), child = new SdkElement("div");
    parent.id = "tree-parent";
    child.id = "tree-child";
    SdkDocument.body.append(parent);
    parent.append(child);
    return { parent, child };
  };
  {
    const { parent, child } = mount();
    const delivered: string[] = [];
    const observer = new SdkWindow.MutationObserver(records => delivered.push(...records.map(record)));
    observer.observe(parent, { subtree: true, childList: true, attributes: true });
    child.remove();
    observer.disconnect();
    child.setAttribute("data-phase", "after-disconnect");
    await settle();
    assert.deepEqual(delivered, []);
    parent.remove();
  }
  {
    const { parent, child } = mount();
    const observer = new SdkWindow.MutationObserver(() => {});
    observer.observe(parent, { subtree: true, childList: true, attributes: true });
    child.remove();
    observer.observe(parent, { childList: true, subtree: false });
    child.setAttribute("data-phase", "after-reobserve");
    assert.deepEqual(observer.takeRecords().map(record), ["childList:tree-parent:"]);
    observer.disconnect();
    parent.remove();
    await settle();
  }
  {
    const { parent, child } = mount();
    const delivered: string[][] = [];
    const observer = new SdkWindow.MutationObserver(records => {
      delivered.push(records.map(record));
      child.setAttribute("data-phase", "inside-callback");
    });
    observer.observe(parent, { subtree: true, childList: true, attributes: true });
    child.remove();
    await settle();
    assert.deepEqual(delivered, [["childList:tree-parent:"]]);
    observer.disconnect();
    parent.remove();
  }
}

async function focusoutOnRemoval() {
  const root = new SdkElement("section"), button = new SdkElement("button");
  SdkDocument.body.append(root);
  root.append(button);
  button.focus();
  const events: string[] = [];
  for (const [name, target] of [["button", button], ["root", root], ["document", SdkDocument], ["window", SdkWindow]] as const) {
    target.addEventListener("focusout", () => events.push(name));
  }
  button.remove();
  assert.deepEqual([SdkDocument.activeElement, events], [null, ["button", "root", "document", "window"]]);
  root.remove();
}

async function crossParentMove() {
  const root = new SdkElement("main"), one = new SdkElement("section"), two = new SdkElement("section"), button = new SdkElement("button");
  SdkDocument.body.append(root);
  root.append(one, two);
  one.append(button);
  button.focus();
  assert.equal(SdkDocument.activeElement, button);
  two.append(button);
  assert.deepEqual([SdkDocument.activeElement, button.parentNode, one.children], [null, two, []]);
  button.focus();
  assert.equal(SdkDocument.activeElement, button);
  button.blur();
  root.remove();
}

async function textContentRecords() {
  const outer = new SdkElement("section"), child = new SdkElement("span");
  outer.id = "tree-outer";
  SdkDocument.body.append(outer);
  const observed: { type: string; added: string[]; removed: string[] }[] = [];
  const observer = new SdkWindow.MutationObserver(records => {
    for (const record of records) observed.push({ type: record.type, added: [...record.addedNodes ?? []].map(node => node.textContent), removed: [...record.removedNodes ?? []].map(node => node.textContent) });
  });
  observer.observe(outer, { childList: true, characterData: true, subtree: true });
  outer.textContent = "outer";
  child.textContent = "inner";
  outer.append(child);
  await settle();
  assert.deepEqual([outer.textContent, observed], ["outerinner", [{ type: "childList", added: ["outer"], removed: [] }, { type: "childList", added: ["inner"], removed: [] }]]);
  observed.length = 0;
  outer.textContent = "replacement";
  await settle();
  assert.deepEqual([outer.textContent, outer.children.length, observed], ["replacement", 0, [{ type: "childList", added: ["replacement"], removed: ["outer", "inner"] }]]);
  observer.disconnect();
  outer.remove();
}

async function observerScope() {
  const container = new SdkElement("main"), component = new SdkElement("section");
  SdkDocument.body.append(container);
  container.append(component);
  const calls = { own: 0, subtree: 0, parent: 0 };
  const watched = [
    { name: "own", target: component, options: { childList: true } },
    { name: "subtree", target: container, options: { childList: true, subtree: true, attributes: true } },
    { name: "parent", target: container, options: { childList: true } },
  ] as const;
  const observers = watched.map(watch => {
    const observer = new SdkWindow.MutationObserver(() => { calls[watch.name]++; });
    observer.observe(watch.target, watch.options);
    return observer;
  });
  const targets = (observer: InstanceType<typeof SdkWindow.MutationObserver>) => observer.takeRecords().map(record => `${record.type}:${(record.target as SdkElement).localName}`);
  component.remove();
  assert.deepEqual(observers.map(targets), [[], ["childList:main"], ["childList:main"]]);
  component.setAttribute("data-phase", "before-report");
  assert.deepEqual(targets(observers[1]), ["attributes:section"]);
  await settle();
  component.setAttribute("data-phase", "after-report");
  assert.deepEqual(observers.map(targets), [[], [], []]);
  component.append(new SdkElement("p"));
  await settle();
  assert.deepEqual(calls, { own: 1, subtree: 0, parent: 0 });
  for (const observer of observers) observer.disconnect();
}

const tabsScenarios: Record<string, (s: TabsKit) => Promise<void>> = {
  "detached-group": detachedGroup,
  "linked-group": linkedGroup,
  "removed-leaf": removedLeaf,
  "remaining-sibling": remainingSibling,
  "ancestor-move": ancestorMove,
  "same-parent-move": sameParentMove,
  "late-tab-other-group": lateTabOtherGroup,
  "mounted-after-settling": mountedAfterSettling,
};

const elementScenarios: Record<string, () => Promise<void>> = {
  "linked-leaf": linkedLeaf,
  "implicit-slot-children": implicitSlotChildren,
  "detached-label-root": detachedLabelRoot,
  "text-content-replaces": textContentReplacesChildren,
  "text-content-records": textContentRecords,
  "transient-observer-lifecycle": transientObserverLifecycle,
  "focusout-on-removal": focusoutOnRemoval,
  "cross-parent-move": crossParentMove,
  "observer-scope": observerScope,
};

const mode = process.argv[2] ?? "";
assert.ok(Object.hasOwn(tabsScenarios, mode) || Object.hasOwn(elementScenarios, mode), `unknown tree contract mode: ${mode}`);
installSdkEventGlobals();
setSdkElementFocusMode(true);
if (Object.hasOwn(tabsScenarios, mode)) {
  const s = useTabs(`tree-${mode}`);
  try {
    await tabsScenarios[mode](s);
  } finally {
    await s.dispose();
  }
} else {
  await elementScenarios[mode]();
}
await settle();
assert.equal(SdkDocument.activeElement, null);
