import { attrs, commit, keep, release, unwatched } from "@ui-sdk/core/renderer";
import {
  bindSdkPart,
  fireSdkEvent,
  SdkDocument,
  setSdkRect,
  typeSdkValue,
  type SdkElement,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import type { InteractionCase } from "./case-types";

export const settle = () => new Promise<void>(resolve => setTimeout(resolve, 55));

export async function runInteraction(test: InteractionCase) {
  const instance = unwatched(() => test.create(`interaction-${test.sdk}`));
  const elements: Record<string, SdkElement> = {};
  const cleanup: (() => void)[] = [];
  let assertions = 0;
  keep(instance);
  try {
    for (const { slot, name = slot, props = {}, text, tag } of test.parts) {
      const part = instance.part(slot, props, true) as never;
      commit(part, props);
      const attributes = attrs(part, props, instance.get()) as Record<string, string | undefined>;
      const bound = bindSdkPart(part, props, attributes, tag ?? (attributes.type === "button" ? "button" : "div"));
      cleanup.push(bound.unbind);
      elements[name] = bound.element;
      if (text) bound.element.textContent = text;
      SdkDocument.body.append(bound.element);
      setSdkRect(bound.element, 0, 0, 200, 100);
    }
    const element = (name: string) => {
      const found = elements[name];
      if (!found) throw new Error(`${test.sdk}: unknown part ${name}`);
      return found;
    };
    await settle();
    await test.run({
      instance,
      elements,
      click: name => { fireSdkEvent(element(name), "click"); },
      key: (name, key) => { fireSdkEvent(element(name), "keydown", { key }); },
      input: (name, value) => { typeSdkValue(element(name), value); },
      expect: (actual, expected) => {
        assertions++;
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
          throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
        }
      },
      settle,
    });
    if (!assertions) throw new Error("No state assertion ran");
  } finally {
    for (const unbind of cleanup.reverse()) unbind();
    release(instance);
    instance.destroy();
  }
  return assertions;
}
