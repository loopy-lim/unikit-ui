// 섹션 14~15 — M3 카탈로그·하드웨어 키 호스트 — ui-sdk 계약 프로브 섹션. 공통 하네스(probe/harness.ts)를 쓰고
// 러너(ui-sdk-contract-probe.ts)가 순서대로 await한다 — 커널 전역 상태(에이전트
// 레지스트리 등)가 섹션 간 순서를 가정하므로 병렬·인터리브 실행은 금지.
import {
  attrs,
  commit,
  handlers,
  keep,
  partState,
  present,
  ref,
  release,
  subscribe,
  unwatched,
  toggle,
  checkbox,
  switchPrimitive,
  button,
  radioGroup,
  segmentedControl,
  input,
  field,
  createSdkAgent,
  installSdkAgentDom,
  bindSdkPart,
  dispatchSdkDocumentEvent,
  dispatchSdkWindowEvent,
  fireSdkEvent,
  installSdkFormGlobals,
  sdkKeyHostProps,
  setSdkElementFocusMode,
  setSdkElementPopupMode,
  setSdkRect,
  SdkWindow,
  typeSdkValue,
  settle,
  FakeDocument,
  FakeElement,
  host,
  hard,
  syntheticClick,
  type SdkElement,
  type SdkDocumentLike,
  type Attrs,
} from "./harness";

export async function run(): Promise<void> {
console.log("(14) M3 카탈로그 — 53종 export·패밀리 재스캔·이중 유지(카탈로그 단일 출처 검증)");
{
  const { existsSync, readFileSync, readdirSync, statSync } = await import("node:fs");
  const path = await import("node:path");
  const { createRequire } = await import("node:module");
  const { SDK_CATALOG, SDK_CATALOG_COUNT, SDK_OVERLAP, SDK_SCREEN_VERIFIED } = await import(
    "../../src/behaviors/ui-sdk-catalog"
  );
  const nodeRequire = createRequire(import.meta.url);
  const coreRoot = path.dirname(nodeRequire.resolve("@ui-sdk/core/package.json"));
  const pkgRoot = path.resolve(path.dirname(nodeRequire.resolve("../../package.json")), "..");

  // dist 파일 그래프 — 상대 import를 실제 파일로 해석(.js·index.js 폴백)
  const fileDeps = new Map<string, string[]>();
  const walkFiles = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walkFiles(p);
      else if (entry.name.endsWith(".js")) {
        const body = readFileSync(p, "utf8");
        const deps = [...body.matchAll(/from "(\.[^"]+)"/g)]
          .map((m) => {
            const resolved = path.resolve(path.dirname(p), m[1]);
            for (const candidate of [resolved, `${resolved}.js`, path.join(resolved, "index.js")]) {
              if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
            }
            return null;
          })
          .filter((v): v is string => v !== null);
        fileDeps.set(p, deps);
      }
    }
  };
  walkFiles(coreRoot);

  // 이행적 폐쇄(위치 불문 — components 내부도 통과) → foundation 의존 → 패밀리
  const familyOf = (rel: string): string | null => {
    const mod = rel.split("/")[0];
    const sub = rel.split("/")[1] ?? "";
    if (mod === "popups") return "popup";
    if (mod === "focus") return "roving";
    if (mod === "forms") return "form";
    if (mod === "direct-manipulation" || mod === "drag-and-drop") return "gesture";
    if (mod === "platform" && ["layers", "keyboard", "document", "scrollbar"].includes(sub)) return "modality";
    if (mod === "kernel" && sub === "modality") return "modality";
    if (mod === "motion") return "motion";
    return null;
  };
  const scanFamilies = (file: string): string[] => {
    const seen = new Set<string>();
    const stack = [file];
    const fams = new Set<string>();
    while (stack.length) {
      const f = stack.pop() as string;
      for (const dep of fileDeps.get(f) ?? []) {
        if (seen.has(dep)) continue;
        seen.add(dep);
        stack.push(dep);
        const marker = "/foundation/";
        const at = dep.lastIndexOf(marker);
        if (at !== -1) {
          const fam = familyOf(dep.slice(at + marker.length).replace(/\.js$/, ""));
          if (fam) fams.add(fam);
        }
      }
    }
    return fams.size ? [...fams].sort() : ["press"];
  };

  const factoryBad: string[] = [];
  const familyBad: string[] = [];
  const overlapBad: string[] = [];
  for (const entry of SDK_CATALOG) {
    const mod = (await import(`@ui-sdk/core/${entry.sdk}`)) as Record<string, unknown>;
    if (typeof mod[entry.factory] !== "function") factoryBad.push(`${entry.sdk}:${entry.factory}`);
    const scanned = scanFamilies(nodeRequire.resolve(`@ui-sdk/core/${entry.sdk}`));
    if (scanned.join(",") !== [...entry.families].sort().join(",")) {
      familyBad.push(`${entry.sdk} [${scanned}] ≠ [${entry.families}]`);
    }
    if (entry.unikit) {
      const flat = path.join(pkgRoot, "unikit", "src", "components", `${entry.unikit}.tsx`);
      const dirIndex = path.join(pkgRoot, "unikit", "src", "components", entry.unikit, "index.tsx");
      if (!existsSync(flat) && !existsSync(dirIndex)) overlapBad.push(`${entry.sdk}→${entry.unikit} 소스 부재`);
      else {
        const barrelFiles = ["index.ts", ...readdirSync(path.join(pkgRoot, "unikit", "src", "exports"))
          .filter((f) => f.endsWith(".ts"))
          .map((f) => path.join("exports", f))];
        const barrel = barrelFiles
          .map((f) => readFileSync(path.join(pkgRoot, "unikit", "src", f), "utf8"))
          .join("\n");
        if (!barrel.includes(`./components/${entry.unikit}`)) overlapBad.push(`${entry.unikit} 배럴 미수출`);
      }
    }
  }
  hard(
    "카탈로그 53종 — 전종 팩토리 export 존재·함수",
    SDK_CATALOG_COUNT === 53 && factoryBad.length === 0,
    `${SDK_CATALOG_COUNT}종·위반 ${factoryBad.join(" ") || "없음"}`,
  );
  hard(
    "families — dist 이행적 재스캔과 53종 전부 정확 일치",
    familyBad.length === 0,
    familyBad.join(" | ") || "완전 일치",
  );
  hard(
    "이중 유지 35종 — UniKit 소스·배럴 재수출 존재",
    SDK_OVERLAP.length === 35 && overlapBad.length === 0,
    `${SDK_OVERLAP.length}종·위반 ${overlapBad.join(" ") || "없음"}`,
  );

  // 역방향 — 패키지 exports의 컴포넌트급 서브경로가 전부 카탈로그에 있나
  const nonComponents = new Set([
    "overlays", "shortcuts", "async-options", "text-match", "date", "number", "color", "image",
    "agent", "observe", "history", "gesture", "renderer", "testing", "package.json", "web.css",
  ]);
  const corePkg = JSON.parse(readFileSync(path.join(coreRoot, "package.json"), "utf8")) as {
    exports: Record<string, unknown>;
  };
  const componentExports = Object.keys(corePkg.exports)
    .map((k) => k.replace(/^\.\//, ""))
    .filter((k) => k !== "." && !nonComponents.has(k));
  const catalogNames = new Set(SDK_CATALOG.map((e) => e.sdk));
  const unlisted = componentExports.filter((k) => !catalogNames.has(k));
  hard(
    "역방향 — 컴포넌트 export 전부 카탈로그 등재(드리프트 감지)",
    unlisted.length === 0,
    unlisted.join(", ") || `${componentExports.length}종 전부 등재`,
  );
  const newScreens = ["accordion", "collapsible", "color-picker", "label", "scroll-area", "toast"];
  hard("Android 실증 18종에 신규 화면 대상이 포함", SDK_SCREEN_VERIFIED.length === 18 && newScreens.every(sdk => SDK_SCREEN_VERIFIED.some(entry => entry.sdk === sdk)), String(SDK_SCREEN_VERIFIED.length));
}

console.log("(15) 하드웨어 키 호스트 — sdkKeyHostProps가 브리지 onKeyDown을 커널 발송으로(컨테이너 전략)");
{
  setSdkElementFocusMode(true);
  const { tabs } = await import("@ui-sdk/core/tabs");
  // manual 활성화 — 방향키는 activeElement(포커스)만 옮기고(tabs roving은
  // remember:false라 stop이 선택을 따라요), Enter가 값을 바꿔요. 발송 target은
  // «실제 포커스 항목 우선»(웹 keydown target과 같은 계약 — stop 아님).
  const changes: Array<{ value: string; reason: string }> = [];
  const instance = unwatched(() =>
    tabs({
      id: "probe-hwkeys",
      defaultValue: "a",
      activation: "manual",
      onValueChange: (value: string, details: { reason: string }) =>
        changes.push({ value, reason: details.reason }),
    }),
  );
  keep(instance);
  const tabProps = {
    a: { value: "a" },
    b: { value: "b" },
    c: { value: "c" },
    d: { value: "d", disabled: true },
  };
  const list = instance.part("list", {}, true);
  const tabA = instance.part("tab", tabProps.a, true);
  const tabB = instance.part("tab", tabProps.b, true);
  const tabC = instance.part("tab", tabProps.c, true);
  const tabD = instance.part("tab", tabProps.d, true);
  for (const [part, props] of [
    [list, {}],
    [tabA, tabProps.a],
    [tabB, tabProps.b],
    [tabC, tabProps.c],
    [tabD, tabProps.d],
  ] as const) {
    commit(part, props);
  }
  const bind = (part: unknown, props: Record<string, unknown>) =>
    bindSdkPart(part, props, attrs(part as never, props, instance.get()) as Attrs);
  const listEl = bind(list, {});
  const registry = new Map<string, unknown>();
  for (const [part, props] of [
    [tabA, tabProps.a],
    [tabB, tabProps.b],
    [tabC, tabProps.c],
    [tabD, tabProps.d],
  ] as const) {
    const bound = bind(part, props);
    registry.set(String(props.value), bound.element);
  }
  await settle();
  const state = () => instance.get() as { value: string; stop: string | null };
  const doc = (globalThis as unknown as { document: SdkDocumentLike }).document;
  /** 실제 포커스 항목 우선 — 웹 keydown의 event.target 계약(커널이 tab.el ===
   *  event.target으로 현재 항목을 찾아요). 포커스가 그룹 밖이면 stop 항목. */
  const currentItem = () => {
    for (const el of registry.values()) {
      if (el === doc.activeElement) return el;
    }
    return registry.get(state().stop ?? state().value);
  };
  const host = sdkKeyHostProps({
    event: () => ({ element: listEl.element, target: currentItem() }),
    focusElement: () => currentItem(),
  });
  hard(
    "호스트 props 모양 — focusable true·핸들러 4종",
    host.focusable === true &&
      typeof host.onKeyDown === "function" &&
      typeof host.onKeyUp === "function" &&
      typeof host.onFocus === "function" &&
      typeof host.onBlur === "function",
    "",
  );

  host.onFocus();
  hard("onFocus → 가상 포커스 동기(activeElement = a)", doc.activeElement === registry.get("a"), "");

  // repeat 필드 통과 판독 — 대상 요소 캡처 리스너로 init을 검증한다.
  const seen: Array<{ type: string; key: string; repeat?: boolean }> = [];
  (registry.get("a") as SdkElement).addEventListener("keydown", (event) => {
    seen.push({ type: event.type, key: (event as { key: string }).key, repeat: (event as { repeat?: boolean }).repeat });
  });
  for (const el of registry.values()) {
    (el as SdkElement).addEventListener("keyup", (event) => {
      seen.push({ type: event.type, key: (event as { key: string }).key });
    });
  }
  host.onKeyDown({ key: "ArrowRight", repeat: true });
  await settle();
  hard(
    "ArrowRight(repeat) → 포커스 b 이동·stop/value a 유지(manual·remember:false)·repeat 통과",
    doc.activeElement === registry.get("b") &&
      state().stop === "a" &&
      state().value === "a" &&
      seen.some((s) => s.type === "keydown" && s.key === "ArrowRight" && s.repeat === true),
    JSON.stringify({ s: state(), seen }),
  );

  host.onKeyDown({ key: "ArrowRight", ctrlKey: true });
  await settle();
  hard("ctrl+ArrowRight → 커널 게이트(무시) — 포커스 b 유지", doc.activeElement === registry.get("b"), "");

  host.onKeyDown({ key: "End" });
  await settle();
  hard(
    "End → 포커스 비활성 d 이동(활성화는 차단 — focusables 전 항목)",
    doc.activeElement === registry.get("d") && state().value === "a",
    JSON.stringify(state()),
  );

  host.onKeyDown({ key: "Enter" });
  await settle();
  hard("Enter on 비활성 d → 값 변화 없음(차단)", state().value === "a", JSON.stringify(changes));

  host.onKeyDown({ key: "Home" });
  host.onKeyDown({ key: "ArrowRight" });
  host.onKeyDown({ key: "Enter" });
  await settle();
  hard(
    "Home→ArrowRight→Enter → value b(item-press) — 커널이 직접 선택(파트 태그 BUTTON 아님)",
    state().value === "b" && changes.at(-1)?.reason === "item-press" && changes.at(-1)?.value === "b",
    JSON.stringify(changes),
  );

  host.onKeyUp({ key: "Enter" });
  await settle();
  hard("onKeyUp → keyup 발송(캡처 수신)", seen.some((s) => s.type === "keyup" && s.key === "Enter"), "");

  // dialog Escape 하드웨어 경로 전제 — 요소 keydown이 버블 끝의 창에 닿아요
  // (layers의 창 리스너 — 발송 요소 불문. hwkeys 화면에서 트리거·콘텐츠
  // 어느 쪽에 포커스가 남아 있어도 Escape가 레이어에 흐르는 근거).
  const windowKeys: string[] = [];
  SdkWindow.addEventListener("keydown", (event) => {
    windowKeys.push((event as { key: string }).key);
  });
  fireSdkEvent(registry.get("b") as SdkElement, "keydown", { key: "Escape" });
  await settle();
  hard(
    "요소 keydown Escape → 창 도달(발송 요소 불문 — layers 캡처 전제)",
    windowKeys.includes("Escape"),
    JSON.stringify(windowKeys),
  );

  host.onBlur();
  hard("onBlur → 가상 포커스 해제(activeElement null)", doc.activeElement === null, "");

  for (const el of registry.values()) (el as SdkElement).blur();
  listEl.unbind();
  release(instance);
  instance.destroy();
  setSdkElementFocusMode(false);
}

}
