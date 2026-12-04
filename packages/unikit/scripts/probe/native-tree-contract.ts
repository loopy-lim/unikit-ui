import assert from "node:assert/strict";
import { attrs, commit, keep, release, unwatched } from "@ui-sdk/core/renderer";
import { tabs } from "@ui-sdk/core/tabs";
import { bindSdkPart, fireSdkEvent, installSdkEventGlobals, SdkDocument, SdkElement, SdkWindow, setSdkElementFocusMode } from "../../src/behaviors/ui-sdk-renderer";

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

function mountTabs(id: string) {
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
  return {
    instance,
    slot,
    async dispose() {
      for (const binding of bound.reverse()) binding.unbind();
      release(instance);
      instance.destroy();
      await settle();
    },
  };
}

type Step = { value: unknown; active: string | null };

function useTabs(id: string) {
  const mounted = mountTabs(id);
  const root = mounted.slot("root");
  const list = mounted.slot("list");
  const tab = (value: string) => mounted.slot("tab", { value });
  const state = (): Step => ({ value: mounted.instance.get().value, active: SdkDocument.activeElement?.id ?? null });
  const key = (target: SdkElement, key: string) => fireSdkEvent(list, "keydown", { key, target }).defaultPrevented;
  const attach = (...groups: SdkElement[]) => {
    SdkDocument.body.append(root);
    root.append(list);
    list.append(...groups);
  };
  return { ...mounted, root, list, tab, state, key, attach };
}

type TabsKit = ReturnType<typeof useTabs>;

async function detachedGroup(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b");
  const group = new SdkElement("div");
  s.attach(group);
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
  s.attach(group, c);
  a.parentElement = group;
  b.parentElement = group;
  await settle();
  a.focus();
  assert.equal(s.key(a, "ArrowRight"), true);
  assert.deepEqual(s.state(), { value: "b", active: b.id });
  group.remove();
  assert.deepEqual([a, b, c].map(tab => tab.isConnected), [false, false, true]);
  assert.deepEqual(s.state(), { value: "b", active: null });
  assert.equal(s.key(b, "ArrowLeft"), false);
  b.focus();
  await settle();
  assert.deepEqual(s.state(), { value: "b", active: null });
}

async function remainingSibling(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b"), c = s.tab("c");
  const group = new SdkElement("div");
  s.attach(group, c);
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
  s.attach(first, second);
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
  s.attach(a, b, c);
  await settle();
  a.focus();
  s.list.append(b);
  await settle();
  s.key(a, "ArrowRight");
  assert.deepEqual(s.state(), { value: "c", active: c.id });
}

async function lateTabOtherGroup(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b");
  const first = new SdkElement("div"), second = new SdkElement("div");
  s.attach(first, second);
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

async function legacyAppendedBeforeNavigation(s: TabsKit) {
  const a = s.tab("a"), b = s.tab("b"), c = s.tab("c");
  s.attach();
  assert.ok([a, b, c].every(tab => tab.isConnected));
  s.list.append(a, c, b);
  await settle();
  a.focus();
  s.key(a, "ArrowRight");
  assert.deepEqual(s.state(), { value: "c", active: c.id });
}

async function observerScope() {
  const container = new SdkElement("main");
  const component = new SdkElement("section");
  SdkDocument.body.append(container);
  container.append(component);
  const calls = { own: 0, subtree: 0, parent: 0 };
  const watched = [
    { name: "own", target: component, options: { childList: true } },
    { name: "subtree", target: container, options: { childList: true, subtree: true } },
    { name: "parent", target: container, options: { childList: true } },
  ] as const;
  const observers = watched.map(watch => {
    const observer = new SdkWindow.MutationObserver(() => { calls[watch.name]++; });
    observer.observe(watch.target, watch.options);
    return observer;
  });
  component.remove();
  assert.deepEqual(observers[0].takeRecords(), []);
  assert.deepEqual(observers[1].takeRecords().map(record => [record.target, record.removedNodes]), [[container, [component]]]);
  assert.deepEqual(observers[2].takeRecords().map(record => record.target), [container]);
  await settle();
  component.append(new SdkElement("p"));
  await settle();
  assert.deepEqual(calls, { own: 1, subtree: 0, parent: 0 });
  for (const observer of observers) observer.disconnect();
}

const scenarios: Record<string, (s: TabsKit) => Promise<void>> = {
  "detached-group": detachedGroup,
  "linked-group": linkedGroup,
  "remaining-sibling": remainingSibling,
  "ancestor-move": ancestorMove,
  "same-parent-move": sameParentMove,
  "late-tab-other-group": lateTabOtherGroup,
  "legacy-appended-before-navigation": legacyAppendedBeforeNavigation,
};

const mode = process.argv[2] ?? "";
assert.ok(mode === "observer-scope" || Object.hasOwn(scenarios, mode), `unknown tree contract mode: ${mode}`);
installSdkEventGlobals();
setSdkElementFocusMode(true);
if (mode === "observer-scope") {
  await observerScope();
} else {
  const tabs = useTabs(`tree-${mode}`);
  try {
    await scenarios[mode](tabs);
  } finally {
    await tabs.dispose();
  }
  await settle();
}
assert.equal(SdkDocument.activeElement, null);
