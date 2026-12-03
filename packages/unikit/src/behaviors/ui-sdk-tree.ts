import type { SdkElement } from "./ui-sdk-element";
import { getSdkActiveElement, sdkSetFocus } from "./ui-sdk-state";
import { sdkMutation } from "./ui-sdk-mutation";

const treeMembers = new WeakSet<SdkElement>();

export const isSdkTreeMember = (element: SdkElement) => treeMembers.has(element);

function branch(element: SdkElement): SdkElement[] {
  const path: SdkElement[] = [];
  for (let node: SdkElement | undefined = element; node; node = node.parentElement) path.push(node);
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

function clearSdkDetachedFocus(root: SdkElement): void {
  const active = getSdkActiveElement();
  if (active && root.contains(active) && !active.isConnected) sdkSetFocus(null);
}

export function appendSdkChildren(parent: SdkElement, children: SdkElement[]): void {
  for (const child of children) {
    if (child.contains(parent)) throw new Error("A UI SDK element cannot contain itself");
    const parentWasConnected = parent.isConnected;
    const wasConnected = child.isConnected;
    const oldParent = unlinkSdkChild(child);
    const previous = parent.children.at(-1);
    if (previous) previous.nextElementSibling = child;
    child.previousElementSibling = previous;
    child.parentElement = parent;
    parent.children.push(child);
    treeMembers.add(child);
    treeMembers.add(parent);
    const affected = parentWasConnected !== parent.isConnected ? parent : wasConnected !== child.isConnected ? child : undefined;
    if (oldParent) sdkMutation({ target: oldParent, type: "childList", addedNodes: [], removedNodes: [child] });
    sdkMutation({ target: parent, type: "childList", addedNodes: [child], removedNodes: [] }, affected);
    if (affected) clearSdkDetachedFocus(affected);
  }
}

function unlinkSdkChild(element: SdkElement): SdkElement | undefined {
  const parent = element.parentElement;
  if (parent) {
    const index = parent.children.indexOf(element);
    if (index >= 0) parent.children.splice(index, 1);
  }
  if (element.previousElementSibling) element.previousElementSibling.nextElementSibling = element.nextElementSibling;
  if (element.nextElementSibling) element.nextElementSibling.previousElementSibling = element.previousElementSibling;
  element.parentElement = element.previousElementSibling = element.nextElementSibling = undefined;
  return parent;
}

export function removeSdkElement(element: SdkElement): void {
  const wasConnected = element.isConnected;
  const parent = unlinkSdkChild(element);
  if (parent) {
    const disconnected = wasConnected && !element.isConnected ? element : undefined;
    sdkMutation({ target: parent, type: "childList", addedNodes: [], removedNodes: [element] }, disconnected);
  }
  clearSdkDetachedFocus(element);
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
