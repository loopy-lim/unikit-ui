import { accordion } from "@ui-sdk/core/accordion";
import { collapsible } from "@ui-sdk/core/collapsible";
import {
  sdkBridgeProps,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { attrs, bindSdkPart, commit, fireSdkEvent, hard, keep, present, release, settle, unwatched, type Attrs } from "./harness";

function mount(instance: SdkPrimitiveInstance) {
  keep(instance);
  const cleanups: Array<() => void> = [];
  return {
    part(slot: string, props: Record<string, unknown> = {}) {
      const part = instance.part(slot, props, true) as never;
      commit(part, props);
      const read = () => attrs(part, props, instance.get()) as Attrs;
      const tag = slot === "trigger" ? "button" : "div";
      const { element, unbind } = bindSdkPart(part, props, read(), tag);
      cleanups.push(unbind);
      return {
        expanded: () => sdkBridgeProps(read(), tag)["aria-expanded"],
        disabled: () => sdkBridgeProps(read(), tag).disabled === true,
        visible: () => present(part, props, instance.get()) && read().hidden === undefined,
        controls: () => element.getAttribute("aria-controls"),
        id: () => read().id,
        press: () => fireSdkEvent(element, "click"),
      };
    },
    close() {
      for (const unbind of cleanups.reverse()) unbind();
      release(instance);
      instance.destroy();
    },
  };
}

export async function run(): Promise<void> {
  console.log("(16) Accordion·Collapsible — 실제 파트 개폐와 비활성 항목");
  const changes: string[][] = [];
  const group = mount(unwatched(() => accordion({
    id: "probe-accordion",
    defaultValue: ["a"],
    onValueChange: value => changes.push([...value]),
  })));
  try {
    group.part("root");
    const item = (value: string, disabled = false) => {
      group.part("item", { value, disabled });
      group.part("header", { value });
      return { trigger: group.part("trigger", { value }), panel: group.part("panel", { value }) };
    };
    const a = item("a");
    const b = item("b");
    const c = item("c", true);
    await settle();
    hard("Accordion: 기본 항목만 열림, 컨트롤이 패널 ID를 가리킴", a.trigger.expanded() === true && a.panel.visible() && !b.panel.visible() && a.trigger.controls() === a.panel.id());
    b.trigger.press();
    await settle();
    hard("Accordion: 두 번째 항목을 누르면 첫 번째 패널이 닫힘", a.trigger.expanded() === false && !a.panel.visible() && b.trigger.expanded() === true && b.panel.visible());
    c.trigger.press();
    hard("Accordion: 비활성 항목은 눌러도 열리지 않음", c.trigger.disabled() && !c.panel.visible() && b.panel.visible() && changes.length === 1 && changes[0]?.join() === "b");
    b.trigger.press();
    await settle();
    hard("Accordion: 열린 항목을 다시 누르면 모두 닫힘", b.trigger.expanded() === false && !b.panel.visible() && changes.length === 2 && changes[1]?.length === 0);
  } finally {
    group.close();
  }

  const openChanges: boolean[] = [];
  const disclosure = mount(unwatched(() => collapsible({
    id: "probe-collapsible",
    onOpenChange: open => openChanges.push(open),
  })));
  try {
    disclosure.part("root");
    const trigger = disclosure.part("trigger");
    const panel = disclosure.part("panel");
    hard("Collapsible: 처음에는 패널이 숨겨짐", trigger.expanded() === false && !panel.visible());
    trigger.press();
    await settle();
    hard("Collapsible: 누르면 패널이 열림", trigger.expanded() === true && panel.visible() && trigger.controls() === panel.id());
    trigger.press();
    await settle();
    hard("Collapsible: 다시 누르면 닫힘", trigger.expanded() === false && !panel.visible() && openChanges.join() === "true,false");
  } finally {
    disclosure.close();
  }
}
