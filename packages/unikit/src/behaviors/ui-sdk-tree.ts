import type { SdkElement } from "./ui-sdk-element";
import { getSdkActiveElement } from "./ui-sdk-state";
import { sdkMutation } from "./ui-sdk-mutation";

export function appendSdkChildren(parent: SdkElement, children: SdkElement[]): void {
  for (const child of children) {
    if (child.contains(parent)) throw new Error("A UI SDK element cannot contain itself");
    child.remove();
    const previous = parent.children.at(-1);
    if (previous) previous.nextElementSibling = child;
    child.previousElementSibling = previous;
    child.parentElement = parent;
    parent.children.push(child);
    sdkMutation({ target: parent, type: "childList", addedNodes: [child], removedNodes: [] });
  }
}

export function removeSdkElement(element: SdkElement): void {
  const parent = element.parentElement;
  const siblings = parent?.children;
  const index = siblings?.indexOf(element) ?? -1;
  if (parent && index >= 0) {
    parent.children.splice(index, 1);
    sdkMutation({ target: parent, type: "childList", addedNodes: [], removedNodes: [element] });
  }
  if (element.previousElementSibling) element.previousElementSibling.nextElementSibling = element.nextElementSibling;
  if (element.nextElementSibling) element.nextElementSibling.previousElementSibling = element.previousElementSibling;
  element.parentElement = element.previousElementSibling = element.nextElementSibling = undefined;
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
