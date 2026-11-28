// 섹션 1~3 — renderer 심볼·toggle 완전 흐름·checkbox 이중 슬롯 — ui-sdk 계약 프로브 섹션. 공통 하네스(probe/harness.ts)를 쓰고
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
// --- 1. renderer 심볼 10종 -------------------------------------------------
console.log("(1) renderer 비공개 심볼 10종");
const symbols = { attrs, commit, handlers, keep, partState, present, ref, release, subscribe, unwatched };
for (const [name, fn] of Object.entries(symbols)) {
  hard(`renderer.${name}`, typeof fn === "function");
}

// --- 2. toggle 완전 흐름(헤드리스) ------------------------------------------
console.log("(2) toggle 파트 계약 — 스파이크 흐름 재현");
{
  const instance = unwatched(() => toggle({ id: "probe-toggle" }));
  keep(instance);
  const part = instance.part("root", {}, true);
  commit(part, {});
  hard("instance.part('root')·commit", true);

  const state = instance.get();
  hard("present(root) === true", present(part, {}, state) === true);

  const domAttrs = attrs(part, {}, state) as Attrs;
  hard("attrs aria-pressed='false'", domAttrs["aria-pressed"] === "false", JSON.stringify(domAttrs));

  const snapshot = partState(part, {}, state) as { pressed: boolean };
  hard("partState.pressed === false", snapshot.pressed === false);

  // 바인딩 요소는 어댑터(ui-sdk-renderer.ts useSdkPart)와 동일하게 인스턴스
  // 상태에서 시작 — 초기값 "unknown"이라 buttonElement(el)의 el.matches
  // 경로(foundation/platform/button.js 8:17)를 반드시 지나가요. M1 첫 리로드에
  // 이 멤버가 없어 화면이 죽던 회귀(2026-11-21 기기 실측)의 상시 재현 지점.
  const bindElement = ref(part, host);
  const elementBefore = (instance.get() as { element?: string }).element ?? "unknown";
  hard("초기 state.element === 'unknown'", elementBefore === "unknown", elementBefore);
  bindElement(new FakeElement(elementBefore) as unknown as HTMLElement);
  // matches 거짓 → "other" 분류 → 역할 합성(role="button") 계약.
  const elementAfter = (instance.get() as { element?: string }).element;
  hard("bind 후 element === 'other'", elementAfter === "other", String(elementAfter));

  let notified = 0;
  const unsubscribe = subscribe(part, () => {
    notified += 1;
  });
  const events = handlers(part);
  hard("handlers.click 존재", typeof events.click === "function");

  events.click?.(syntheticClick());
  const after = instance.get();
  const afterAttrs = attrs(part, {}, after) as Attrs;
  hard("click → pressed 전환", (partState(part, {}, after) as { pressed: boolean }).pressed === true);
  hard("전환 후 attrs aria-pressed='true'", afterAttrs["aria-pressed"] === "true");
  hard("구독 통지 1회 이상", notified >= 1, `notified=${notified}`);

  events.click?.(syntheticClick());
  hard("재클릭 → idle 복귀", (partState(part, {}, instance.get()) as { pressed: boolean }).pressed === false);

  unsubscribe();
  bindElement(null);
  release(instance);
  let destroyed = false;
  try {
    instance.destroy();
    destroyed = true;
  } catch {
    destroyed = false;
  }
  hard("release·destroy 무예외", destroyed);
}
{
  const instance = unwatched(() => toggle({ id: "probe-disabled", disabled: true }));
  keep(instance);
  const part = instance.part("root", {}, true);
  commit(part, {});
  handlers(part).click?.(syntheticClick());
  hard("disabled 클릭 억제", (partState(part, {}, instance.get()) as { pressed: boolean }).pressed === false);
  release(instance);
  instance.destroy();
}

// --- 3. checkbox root+indicator 이중 슬롯 — M1 기기 회귀의 상시 재현 ----------
// 위 (2)가 unknown 요소의 matches 경로(회귀 1)를 잡으면요, 여기는 indicator
// bind의 store.subscribe 콜백 el.toggleAttribute("data-checked"…) 경로(회귀 2,
// checkbox.js — press 시 화면 사망)를 잡아요. root만 소비하면 이 경로가
// 아예 실행되지 않아 기기에서만 발견됐어요.
console.log("(3) checkbox root+indicator 이중 슬롯");
{
  let checkedSeen: unknown;
  const instance = unwatched(() =>
    checkbox({
      id: "probe-checkbox",
      onCheckedChange: (checked: unknown) => (checkedSeen = checked),
    }),
  );
  keep(instance);
  const rootPart = instance.part("root", {}, true);
  const indicatorPart = instance.part("indicator", {}, true);
  const inputPart = instance.part("input", {}, true);
  commit(rootPart, {});
  commit(indicatorPart, {});
  commit(inputPart, {});

  const rootBind = ref(rootPart, host);
  const indicatorBind = ref(indicatorPart, host);
  const inputBind = ref(inputPart, host);
  rootBind(new FakeElement("unknown") as unknown as HTMLElement);
  indicatorBind(new FakeElement("unknown") as unknown as HTMLElement);
  // hidden input bind — associate가 ownerDocument에 reset 리스너를 붙여요.
  inputBind(new FakeElement("unknown") as unknown as HTMLElement);
  hard("root+indicator+input 슬롯 bind 무예외", true);

  const beforeAttrs = attrs(rootPart, {}, instance.get()) as Attrs;
  hard("bind 후 aria-checked='false'", beforeAttrs["aria-checked"] === "false", JSON.stringify(beforeAttrs));

  subscribe(indicatorPart, () => {});
  handlers(rootPart).click?.(syntheticClick());

  const afterAttrs = attrs(rootPart, {}, instance.get()) as Attrs;
  hard("click → aria-checked='true'", afterAttrs["aria-checked"] === "true", JSON.stringify(afterAttrs));
  hard("onCheckedChange(true) 발화", checkedSeen === true, String(checkedSeen));
  const indicatorAttrs = attrs(indicatorPart, {}, instance.get()) as Attrs;
  hard("indicator data-checked", indicatorAttrs["data-checked"] === "", JSON.stringify(indicatorAttrs));

  rootBind(null);
  indicatorBind(null);
  inputBind(null);
  release(instance);
  instance.destroy();
}

}
