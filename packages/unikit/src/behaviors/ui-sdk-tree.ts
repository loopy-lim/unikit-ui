import type { SdkElement } from "./ui-sdk-element";
import { getSdkActiveElement, sdkSetFocus } from "./ui-sdk-state";
import { sdkMutation, type SdkMutationChange } from "./ui-sdk-mutation";

export class SdkTextNode {
  readonly nodeType = 3;
  readonly children: readonly SdkElement[] = [];

  constructor(public parentElement: SdkElement | null, readonly data: string) {}

  get parentNode(): SdkElement | null {
    return this.parentElement;
  }
  get nodeValue(): string {
    return this.data;
  }
  get textContent(): string {
    return this.data;
  }
}

export class SdkHierarchyError extends Error {
  readonly name = "HierarchyRequestError";
}

const parents = new WeakMap<SdkElement, SdkElement>();

export const sdkParentOf = (element: SdkElement): SdkElement | undefined => parents.get(element);

export function sdkRootOf(element: SdkElement): SdkElement {
  let root = element;
  for (let parent = parents.get(root); parent; parent = parents.get(root)) root = parent;
  return root;
}

function branch(element: SdkElement): SdkElement[] {
  const path: SdkElement[] = [];
  for (let node: SdkElement | undefined = element; node; node = parents.get(node)) path.push(node);
  return path.reverse();
}

export function compareSdkTreePosition(
  a: SdkElement,
  b: SdkElement,
  sequence: (element: SdkElement) => number,
): number {
  const left = branch(a);
  const right = branch(b);
  if (left[0] !== right[0]) return sequence(left[0]) < sequence(right[0]) ? 4 : 2;
  let i = 1;
  while (i < left.length && i < right.length && left[i] === right[i]) i++;
  if (i === left.length) return 4 | 16;
  if (i === right.length) return 2 | 8;
  const siblings = left[i - 1].children;
  const first = siblings.indexOf(left[i]);
  const second = siblings.indexOf(right[i]);
  if (first === -1 && second === -1) return sequence(left[i]) < sequence(right[i]) ? 4 : 2;
  return second === -1 || first !== -1 && first < second ? 4 : 2;
}

function blurSdkSubtree(root: SdkElement): void {
  const active = getSdkActiveElement();
  if (active && root.contains(active)) sdkSetFocus(null);
}

function linkSdkChild(child: SdkElement, parent: SdkElement): void {
  const previous = parent.children.at(-1);
  if (previous) previous.nextElementSibling = child;
  child.previousElementSibling = previous;
  child.nextElementSibling = undefined;
  parents.set(child, parent);
  parent.children.push(child);
}

function unlinkSdkChild(element: SdkElement): SdkElement | undefined {
  const parent = parents.get(element);
  if (parent) {
    const index = parent.children.indexOf(element);
    if (index >= 0) parent.children.splice(index, 1);
  }
  if (element.previousElementSibling) element.previousElementSibling.nextElementSibling = element.nextElementSibling;
  if (element.nextElementSibling) element.nextElementSibling.previousElementSibling = element.previousElementSibling;
  element.previousElementSibling = element.nextElementSibling = undefined;
  parents.delete(element);
  return parent;
}

function childList(target: SdkElement, addedNodes: SdkElement[], removedNodes: SdkElement[]): SdkMutationChange {
  return { target, type: "childList", addedNodes, removedNodes };
}

function assertSdkCanInsert(parent: SdkElement, child: SdkElement): void {
  if (child.contains(parent)) throw new SdkHierarchyError("A UI SDK element cannot contain one of its ancestors");
}

function detachSdkChild(child: SdkElement, destination?: SdkElement): void {
  if (child.isConnected && parents.get(child) !== destination) blurSdkSubtree(child);
  const oldParent = unlinkSdkChild(child);
  if (oldParent) sdkMutation(childList(oldParent, [], [child]));
}

function clearSdkDetachedFocus(): void {
  const active = getSdkActiveElement();
  if (active && !active.isConnected) sdkSetFocus(null, true);
}

export function linkSdkElement(child: SdkElement, parent: SdkElement | undefined): void {
  if (parent) appendSdkChildren(parent, [child]);
  else removeSdkElement(child);
}

export function appendSdkChildren(parent: SdkElement, children: SdkElement[]): void {
  if (!children.length) return;
  for (const child of children) assertSdkCanInsert(parent, child);
  const batch = new Set<SdkElement>();
  try {
    for (const child of children) {
      detachSdkChild(child, parent);
      batch.delete(child);
      batch.add(child);
    }
    for (const child of batch) assertSdkCanInsert(parent, child);
    for (const child of batch) linkSdkChild(child, parent);
    sdkMutation(childList(parent, [...batch], []));
  } finally {
    clearSdkDetachedFocus();
  }
}

export function removeSdkElement(element: SdkElement): void {
  detachSdkChild(element);
  clearSdkDetachedFocus();
}

export function replaceSdkContent(parent: SdkElement, previous: SdkTextNode | null, next: SdkTextNode | null): void {
  const removed: Array<SdkTextNode | SdkElement> = [];
  if (previous) {
    previous.parentElement = null;
    removed.push(previous);
  }
  for (const child of [...parent.children]) {
    blurSdkSubtree(child);
    unlinkSdkChild(child);
    removed.push(child);
  }
  sdkMutation({ target: parent, type: "childList", addedNodes: next ? [next] : [], removedNodes: removed });
  clearSdkDetachedFocus();
}

export function findSdkDescendants(root: SdkElement, predicate: (element: SdkElement) => boolean): SdkElement[] {
  const found: SdkElement[] = [];
  function visit(parent: SdkElement) {
    for (const child of parent.children) {
      if (predicate(child)) found.push(child);
      visit(child);
    }
  }
  visit(root);
  return found;
}

export function sdkMatchesSelector(element: SdkElement, selector: string): boolean {
  return selector.split(",").some((group) => {
    const text = group.trim();
    const parts = text.match(/[a-zA-Z][\w-]*|\[[^\]]*\]|:[\w-]+(?:\([^)]*\))?/g) ?? [];
    if (parts.map((part) => part.replace(/\s+/g, "")).join("") !== text.replace(/\s+/g, "")) {
      return false;
    }
    let index = 0;
    const first = parts[0];
    if (first !== undefined && /^[a-zA-Z]/.test(first)) {
      if (first.toUpperCase() !== element.tagName) return false;
      index = 1;
    }
    for (; index < parts.length; index++) {
      const part = parts[index];
      if (part === ":focus") {
        if (getSdkActiveElement() !== element) return false;
        continue;
      }
      if (part === ":disabled") {
        if (!element.hasAttribute("disabled")) return false;
        continue;
      }
      let negate = false;
      let inner = part;
      if (part.startsWith(":not(") && part.endsWith(")")) {
        negate = true;
        inner = part.slice(5, -1);
      }
      const attribute = inner.match(/^\[\s*([\w-]+)\s*(?:=\s*["']?([^"'\]]*?)["']?\s*)?\]$/);
      if (!attribute) return false;
      const has =
        element.hasAttribute(attribute[1]) &&
        (attribute[2] === undefined || element.getAttribute(attribute[1]) === attribute[2]);
      if (has === negate) return false;
    }
    return true;
  });
}
