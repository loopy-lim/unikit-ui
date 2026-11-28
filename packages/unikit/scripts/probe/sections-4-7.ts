// 섹션 4~7 — M2-① button·switch·radio·segmented-control 전 슬롯 — ui-sdk 계약 프로브 섹션. 공통 하네스(probe/harness.ts)를 쓰고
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
// --- 4. M2-① button — press가 실행하는 action 상태기계(pending·error·억제) ----
console.log("(4) button root — action pending·error·disabled");
{
  let resolveAction!: () => void;
  const actionPromise = new Promise<void>((resolve) => {
    resolveAction = resolve;
  });
  const instance = unwatched(() =>
    button({ id: "probe-button", action: () => actionPromise }),
  );
  keep(instance);
  const part = instance.part("root", {}, true);
  commit(part, {});
  ref(part, host)(new FakeElement("unknown") as unknown as HTMLElement);

  const beforeAttrs = attrs(part, {}, instance.get()) as Attrs;
  hard("bind 후 role='button' 합성", beforeAttrs.role === "button", JSON.stringify(beforeAttrs));
  hard("bind 후 tabindex='0'", beforeAttrs.tabindex === "0");
  hard("초기 pending=false", (partState(part, {}, instance.get()) as { pending: boolean }).pending === false);

  const events = handlers(part);
  events.click?.(syntheticClick());
  const midAttrs = attrs(part, {}, instance.get()) as Attrs;
  hard("click → pending 진입", (partState(part, {}, instance.get()) as { pending: boolean }).pending === true);
  hard("pending 중 aria-busy='true'", midAttrs["aria-busy"] === "true", JSON.stringify(midAttrs));
  hard("pending 중 aria-disabled·data-pending", midAttrs["aria-disabled"] === "true" && midAttrs["data-pending"] === "");

  const pendingEvent = syntheticClick();
  events.click?.(pendingEvent);
  hard("pending 중 재클릭 억제(defaultPrevented)", pendingEvent.defaultPrevented === true);

  // runAction의 .then 핸들러가 이 대기보다 먼저 큐에 들어가 해제도 보장한다.
  resolveAction();
  await actionPromise;
  const doneAttrs = attrs(part, {}, instance.get()) as Attrs;
  hard("resolve → pending 해제", (partState(part, {}, instance.get()) as { pending: boolean }).pending === false);
  hard("해제 후 aria-busy 제거", doneAttrs["aria-busy"] === undefined, JSON.stringify(doneAttrs));
  release(instance);
  instance.destroy();
}
{
  const instance = unwatched(() =>
    button({
      id: "probe-button-error",
      action: () => {
        throw new Error("boom");
      },
    }),
  );
  keep(instance);
  const part = instance.part("root", {}, true);
  commit(part, {});
  ref(part, host)(new FakeElement("unknown") as unknown as HTMLElement);
  handlers(part).click?.(syntheticClick());
  hard("동기 실패 → error 상태", (partState(part, {}, instance.get()) as { error?: unknown }).error instanceof Error);
  release(instance);
  instance.destroy();
}
{
  let ran = false;
  const instance = unwatched(() =>
    button({
      id: "probe-button-disabled",
      disabled: true,
      action: () => {
        ran = true;
      },
    }),
  );
  keep(instance);
  const part = instance.part("root", {}, true);
  commit(part, {});
  ref(part, host)(new FakeElement("unknown") as unknown as HTMLElement);
  const disabledEvent = syntheticClick();
  handlers(part).click?.(disabledEvent);
  hard("disabled 클릭 억제·action 미실행", disabledEvent.defaultPrevented === true && ran === false);
  hard("disabled aria-disabled='true'", (attrs(part, {}, instance.get()) as Attrs)["aria-disabled"] === "true");
  release(instance);
  instance.destroy();
}

// --- 5. M2-① switch — root+input+thumb 전 슬롯 -------------------------------
console.log("(5) switch root+input+thumb 전 슬롯");
{
  let checkedSeen: unknown;
  const instance = unwatched(() =>
    switchPrimitive({
      id: "probe-switch",
      onCheckedChange: (checked: unknown) => (checkedSeen = checked),
    }),
  );
  keep(instance);
  const rootPart = instance.part("root", {}, true);
  const inputPart = instance.part("input", {}, true);
  const thumbPart = instance.part("thumb", {}, true);
  commit(rootPart, {});
  commit(inputPart, {});
  commit(thumbPart, {});

  const rootBind = ref(rootPart, host);
  const inputBind = ref(inputPart, host);
  const thumbBind = ref(thumbPart, host);
  rootBind(new FakeElement("unknown") as unknown as HTMLElement);
  // hidden input bind — associate의 ownerDocument 리스너 + checked 프로퍼티 쓰기.
  inputBind(new FakeElement("unknown") as unknown as HTMLElement);
  thumbBind(new FakeElement("unknown") as unknown as HTMLElement);
  hard("3슬롯 bind 무예외", true);

  const rootAttrs = attrs(rootPart, {}, instance.get()) as Attrs;
  hard("root role='switch'", rootAttrs.role === "switch", JSON.stringify(rootAttrs));
  hard("root aria-checked='false'", rootAttrs["aria-checked"] === "false");
  const inputAttrs = attrs(inputPart, {}, instance.get()) as Attrs;
  hard("input type='checkbox'·aria-hidden", inputAttrs.type === "checkbox" && inputAttrs["aria-hidden"] === "true", JSON.stringify(inputAttrs));
  hard("thumb data-unchecked", (attrs(thumbPart, {}, instance.get()) as Attrs)["data-unchecked"] === "");

  subscribe(thumbPart, () => {});
  handlers(rootPart).click?.(syntheticClick());
  hard("click → aria-checked='true'", (attrs(rootPart, {}, instance.get()) as Attrs)["aria-checked"] === "true");
  hard("onCheckedChange(true) 발화", checkedSeen === true, String(checkedSeen));
  hard("thumb data-checked", (attrs(thumbPart, {}, instance.get()) as Attrs)["data-checked"] === "");

  rootBind(null);
  inputBind(null);
  thumbBind(null);
  release(instance);
  instance.destroy();
}

// --- 6. M2-① radio — group+root(item)+input+indicator 전 슬롯 ----------------
// 항목 파트는 props.value 키로 분리돼요(keyOf). indicator의 value prop은
// 슬롯 스키마가 "from: root" 선언 — 명시적 전달이 이 진입점의 소비 계약.
console.log("(6) radio group+item+input+indicator 전 슬롯");
{
  const propsA = { value: "a" };
  const propsB = { value: "b" };
  const propsC = { value: "c", disabled: true };
  let valueSeen: unknown;
  const instance = unwatched(() =>
    radioGroup({
      id: "probe-radio",
      defaultValue: "a",
      onValueChange: (value: unknown) => (valueSeen = value),
    }),
  );
  keep(instance);
  const groupPart = instance.part("group", {}, true);
  const itemA = instance.part("root", propsA, true);
  const itemB = instance.part("root", propsB, true);
  const itemC = instance.part("root", propsC, true);
  const inputPart = instance.part("input", propsA, true);
  const indicatorA = instance.part("indicator", propsA, true);
  const indicatorB = instance.part("indicator", propsB, true);
  for (const [part, props] of [
    [groupPart, {}],
    [itemA, propsA],
    [itemB, propsB],
    [itemC, propsC],
    [inputPart, propsA],
    [indicatorA, propsA],
    [indicatorB, propsB],
  ] as const) {
    commit(part, props);
  }

  const groupEl = new FakeElement("unknown");
  const itemAEl = new FakeElement("unknown");
  const itemBEl = new FakeElement("unknown");
  const itemCEl = new FakeElement("unknown");
  const indicatorAEl = new FakeElement("unknown");
  const indicatorBEl = new FakeElement("unknown");
  ref(groupPart, host)(groupEl as unknown as HTMLElement);
  // 그룹 bind — bindRadioGroup의 ownerDocument 리스너(pointerdown 캡처).
  ref(itemA, host)(itemAEl as unknown as HTMLElement);
  ref(itemB, host)(itemBEl as unknown as HTMLElement);
  ref(itemC, host)(itemCEl as unknown as HTMLElement);
  ref(inputPart, host)(new FakeElement("unknown") as unknown as HTMLElement);
  ref(indicatorA, host)(indicatorAEl as unknown as HTMLElement);
  ref(indicatorB, host)(indicatorBEl as unknown as HTMLElement);
  hard("7파트 bind 무예외(roving·bindRadioGroup·bindHiddenInput 경유)", true);

  hard("group role='radiogroup'", (attrs(groupPart, {}, instance.get()) as Attrs).role === "radiogroup");
  const aBefore = attrs(itemA, propsA, instance.get()) as Attrs;
  hard("itemA 초기 aria-checked='true'", aBefore["aria-checked"] === "true", JSON.stringify(aBefore));
  const cAttrs = attrs(itemC, propsC, instance.get()) as Attrs;
  hard("itemC disabled aria-disabled·data-disabled", cAttrs["aria-disabled"] === "true" && cAttrs["data-disabled"] === "", JSON.stringify(cAttrs));
  hard("indicatorA present(초기값 a)", present(indicatorA, propsA, instance.get()) === true);
  hard("indicatorB 미표시", present(indicatorB, propsB, instance.get()) === false);

  subscribe(indicatorA, () => {}, propsA);
  subscribe(indicatorB, () => {}, propsB);
  handlers(itemB).click?.(syntheticClick());
  hard("click → onValueChange('b')", valueSeen === "b", String(valueSeen));
  hard("itemB aria-checked='true'", (attrs(itemB, propsB, instance.get()) as Attrs)["aria-checked"] === "true");
  hard("itemA aria-checked='false' 복귀", (attrs(itemA, propsA, instance.get()) as Attrs)["aria-checked"] === "false");
  // roving 정차(stop)는 order.list()가 el.isConnected로 항목을 걸러 문서
  // 순서를 계산하는데(core order.js sorted), RN 표면 요소엔 연결 개념이 없어
  // 목록이 비면 check()가 no-op예요 — stop은 null을 유지해요. tabindex는
  // 브리지 번역표가 버리는 웹 전용 속성이고 roving 키보드 이동은 하드웨어
  // 키 경로(이슈 #19 벽 뒤)라 이 슬라이스의 소비 계약에 영향이 없어요.
  hard("roving stop null 유지 — 문서 순서(isConnected) 계약 없음", (instance.get() as { stop: string | null }).stop === null);
  hard("indicatorB 표시 전환", present(indicatorB, propsB, instance.get()) === true);
  hard("indicatorA 미표시 전환", present(indicatorA, propsA, instance.get()) === false);
  hard("indicator 요소 표면 — B data-checked·A data-unchecked", indicatorBEl.hasAttribute("data-checked") && indicatorAEl.hasAttribute("data-unchecked"));

  const disabledEvent = syntheticClick();
  handlers(itemC).click?.(disabledEvent);
  hard("disabled 항목 클릭 억제", valueSeen === "b" && disabledEvent.defaultPrevented === true);

  release(instance);
  instance.destroy();
}

// --- 7. M2-① segmented-control — root(group)+item+input+indicator 전 슬롯 ---
// indicator bind는 bindIndicator → el.style.setProperty/removeProperty 쓰기.
// RN 표면은 측정(isConnected)이 없어 write(undefined) 제거 경로가 온다.
console.log("(7) segmented-control root+item+input+indicator 전 슬롯");
{
  const propsA = { value: "a" };
  const propsB = { value: "b" };
  let valueSeen: unknown;
  const instance = unwatched(() =>
    segmentedControl({
      id: "probe-segmented",
      defaultValue: "a",
      onValueChange: (value: unknown) => (valueSeen = value),
    }),
  );
  keep(instance);
  const rootPart = instance.part("root", {}, true);
  const itemA = instance.part("item", propsA, true);
  const itemB = instance.part("item", propsB, true);
  const inputPart = instance.part("input", propsA, true);
  const indicatorPart = instance.part("indicator", {}, true);
  for (const [part, props] of [
    [rootPart, {}],
    [itemA, propsA],
    [itemB, propsB],
    [inputPart, propsA],
    [indicatorPart, {}],
  ] as const) {
    commit(part, props);
  }

  ref(rootPart, host)(new FakeElement("unknown") as unknown as HTMLElement);
  ref(itemA, host)(new FakeElement("unknown") as unknown as HTMLElement);
  ref(itemB, host)(new FakeElement("unknown") as unknown as HTMLElement);
  ref(inputPart, host)(new FakeElement("unknown") as unknown as HTMLElement);
  const indicatorEl = new FakeElement("unknown");
  ref(indicatorPart, host)(indicatorEl as unknown as HTMLElement);
  hard("5파트 bind 무예외(bindIndicator style 쓰기 경유)", true);

  const rootAttrs = attrs(rootPart, {}, instance.get()) as Attrs;
  hard("root role='radiogroup'", rootAttrs.role === "radiogroup", JSON.stringify(rootAttrs));
  hard("root data-orientation='horizontal'", rootAttrs["data-orientation"] === "horizontal");
  hard("itemA 초기 aria-checked='true'", (attrs(itemA, propsA, instance.get()) as Attrs)["aria-checked"] === "true");
  const indicatorAttrs = attrs(indicatorPart, {}, instance.get()) as Attrs;
  hard("indicator role='presentation'·data-orientation", indicatorAttrs.role === "presentation" && indicatorAttrs["data-orientation"] === "horizontal", JSON.stringify(indicatorAttrs));

  subscribe(indicatorPart, () => {});
  handlers(itemB).click?.(syntheticClick());
  hard("click → onValueChange('b')", valueSeen === "b", String(valueSeen));
  const indicatorState = partState(indicatorPart, {}, instance.get()) as { value: string | null };
  hard("indicator 상태 value='b'", indicatorState.value === "b", JSON.stringify(indicatorState));
  hard("itemB aria-checked='true'", (attrs(itemB, propsB, instance.get()) as Attrs)["aria-checked"] === "true");

  release(instance);
  instance.destroy();
}

}
