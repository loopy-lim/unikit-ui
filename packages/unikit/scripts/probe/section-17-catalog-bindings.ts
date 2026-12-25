import { createOverlays, overlays } from "@ui-sdk/core/overlays";
import { schemaOf } from "@ui-sdk/core/renderer";
import { createToaster, toastRegion } from "@ui-sdk/core/toast";
import { SDK_CATALOG, type SdkCatalogEntry } from "@unikit-bridge/ui/behaviors/ui-sdk-catalog";
import type { SdkPrimitiveInstance } from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { attrs, bindSdkPart, commit, hard, keep, partState, present, release, settle, unwatched, type Attrs } from "./harness";

type Factory = Parameters<typeof schemaOf>[0] & ((options: { id: string }) => SdkPrimitiveInstance);

async function checkBindings(entry: SdkCatalogEntry) {
  const toaster = entry.sdk === "toast" ? createToaster({ overlays: createOverlays() }) : null;
  const module = toaster ? null : (await import(`@ui-sdk/core/${entry.sdk}`)) as Record<string, unknown>;
  const factory = (module ? module[entry.factory] : toastRegion) as Factory;
  const schema = schemaOf(factory);
  hard(`${entry.sdk}: 스키마에 슬롯이 존재`, Object.keys(schema.slots).length > 0);

  const instance = unwatched(() => factory({ id: `probe-catalog-${entry.sdk}`, ...(toaster ? { toaster } : {}) }));
  keep(instance);
  const unbinds: Array<() => void> = [];
  const failed: string[] = [];
  try {
    for (const [slot, shape] of Object.entries(schema.slots)) {
      const sample: Record<string, unknown> = {
        id: `sample-${slot}`,
        value: slot === "day" ? "2026-12-03" : "sample",
        index: 0,
        group: "sample",
        file: new File(["sample"], "sample.txt"),
        toast: "sample",
      };
      const props = Object.fromEntries(Object.keys(shape).filter(key => sample[key] !== undefined).map(key => [key, sample[key]]));
      try {
        const part = instance.part(slot, props, true) as never;
        commit(part, props);
        const state = instance.get();
        const attributes = attrs(part, props, state) as Attrs;
        present(part, props, state);
        partState(part, props, state);
        const tag = slot === "area-canvas" ? "canvas" : attributes.type === "button" ? "button" : slot === "input" ? "input" : "div";
        unbinds.push(bindSdkPart(part, props, attributes, tag).unbind);
      } catch (error) {
        failed.push(`${slot}: ${String(error)}`);
      }
    }
    await settle();
    const slotCount = Object.keys(schema.slots).length;
    hard(`${entry.sdk}: 기본 슬롯 바인딩`, unbinds.length === slotCount, `${unbinds.length}/${slotCount} 슬롯${failed.length ? ` — ${failed.join(" · ")}` : ""}`);
    return { bound: unbinds.length, total: slotCount };
  } finally {
    try {
      for (const unbind of unbinds.reverse()) unbind();
    } finally {
      release(instance);
      instance.destroy();
    }
  }
}

export async function run(): Promise<void> {
  console.log("(17) 카탈로그 바인딩 스모크 — 기본 슬롯 생성·연결·해제, 기기 동작 검증과 별개");
  const before = overlays.entries().length;
  let boundComponents = 0;
  let boundSlots = 0;
  let totalSlots = 0;
  for (const entry of SDK_CATALOG) {
    const { bound, total } = await checkBindings(entry);
    if (total > 0 && bound === total) boundComponents++;
    boundSlots += bound;
    totalSlots += total;
  }
  console.log(`  바인딩 ${boundComponents}/${SDK_CATALOG.length}종 · ${boundSlots}/${totalSlots}슬롯`);
  hard("공용 오버레이 레지스트리에 항목을 남기지 않음", overlays.entries().length === before);
}
