// 섹션 11~12 — M2-④ 키·포커스·M2-⑤ 제스처·레이아웃 — ui-sdk 계약 프로브 섹션. 공통 하네스(probe/harness.ts)를 쓰고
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
// --- 11. M2-④ 키·포커스 — 가상 포커스 레지스트리·roving(tabs·radio 대조) --------
// 벽의 정체(#19 «문서 벽»): roving의 focusOn은 `el.focus()` 뒤
// `ownerDocument.activeElement === el`을 읽고, order.list()는 isConnected로
// 항목을 걸러요. 가짜 요소(FakeElement — (6))에서는 stop이 영원히 null이었어요.
// 제품 SdkElement + 포커스 모드에서 stop이 선택 항목으로 정해지고, 화살표·
// Home/End 키가 목록 파트 핸들러(onKeyDown — event.target으로 항목을 찾음)를
// 거쳐 포커스를 옮기고 선택까지 이어져요. 키 이벤트는 RN 화면이 onKeyDown에서
// fire로 넣어요(하드웨어 키 경로 자체는 #19 — 여기선 커널 계약만).
console.log("(11) M2-④ 키·포커스 — tabs roving·radio 대조·가상 포커스 레지스트리");
{
  setSdkElementFocusMode(true);
  const doc = (globalThis as unknown as { document: SdkDocumentLike }).document;
  hard("초기 document.activeElement === null", doc.activeElement === null, String(doc.activeElement));

  const { tabs } = await import("@ui-sdk/core/tabs");
  const changes: Array<{ value: string; reason: string }> = [];
  const instance = unwatched(() =>
    tabs({
      id: "probe-tabs",
      defaultValue: "a",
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
  const panelProps = { a: { value: "a" }, b: { value: "b" }, c: { value: "c" } };
  const list = instance.part("list", {}, true);
  const tabA = instance.part("tab", tabProps.a, true);
  const tabB = instance.part("tab", tabProps.b, true);
  const tabC = instance.part("tab", tabProps.c, true);
  const tabD = instance.part("tab", tabProps.d, true);
  const panelA = instance.part("panel", panelProps.a, true);
  const panelB = instance.part("panel", panelProps.b, true);
  const panelC = instance.part("panel", panelProps.c, true);
  for (const [part, props] of [
    [list, {}],
    [tabA, tabProps.a],
    [tabB, tabProps.b],
    [tabC, tabProps.c],
    [tabD, tabProps.d],
    [panelA, panelProps.a],
    [panelB, panelProps.b],
    [panelC, panelProps.c],
  ] as const) {
    commit(part, props);
  }
  /** 제품 useSdkPart의 바인딩 본체(bindSdkPart) — 계산된 attrs를 심고 ref 바인딩.
   *  요소 생성 순서 = 문서 순서(compareDocumentPosition 계약). */
  const bind = (part: unknown, props: Record<string, unknown>) =>
    bindSdkPart(part, props, attrs(part as never, props, instance.get()) as Attrs);
  const listEl = bind(list, {});
  const a = bind(tabA, tabProps.a);
  const b = bind(tabB, tabProps.b);
  const c = bind(tabC, tabProps.c);
  const d = bind(tabD, tabProps.d);
  await settle();
  const state = () => instance.get() as { value: string; stop: string | null };
  hard("tabs 바인딩 후 stop = 선택 탭(a) — roving.check", state().stop === "a", JSON.stringify(state()));
  const attrOf = (part: unknown, props: Record<string, unknown>) =>
    attrs(part as never, props, instance.get()) as Attrs;
  hard(
    "tabindex a=0·b/c/d=-1",
    attrOf(tabA, tabProps.a).tabindex === "0" &&
      attrOf(tabB, tabProps.b).tabindex === "-1" &&
      attrOf(tabC, tabProps.c).tabindex === "-1" &&
      attrOf(tabD, tabProps.d).tabindex === "-1",
    [tabA, tabB, tabC, tabD].map((part, i) => attrOf(part, [tabProps.a, tabProps.b, tabProps.c, tabProps.d][i]).tabindex).join("/"),
  );
  hard(
    "문서 순서 — compareDocumentPosition(a→b 뒤따름·b→a 아님·b→c 뒤따름)",
    (a.element.compareDocumentPosition(b.element) & 4) === 4 &&
      (b.element.compareDocumentPosition(a.element) & 4) === 0 &&
      (b.element.compareDocumentPosition(c.element) & 4) === 4,
    `${a.element.compareDocumentPosition(b.element)}/${b.element.compareDocumentPosition(a.element)}`,
  );
  hard(
    "contains — 자신 true·형제 false·null false",
    a.element.contains(a.element) === true &&
      a.element.contains(b.element) === false &&
      a.element.contains(null as never) === false,
  );

  let focusSeen = 0;
  let blurSeen = 0;
  b.element.addEventListener("focus", () => {
    focusSeen += 1;
  });
  a.element.addEventListener("blur", () => {
    blurSeen += 1;
  });
  const right = fireSdkEvent(listEl.element, "keydown", { key: "ArrowRight", target: a.element });
  await settle();
  hard("list keydown ArrowRight(target a) → preventDefault", right.defaultPrevented === true);
  hard(
    "→ value b·stop b·onValueChange(b, list-navigation)",
    state().value === "b" &&
      state().stop === "b" &&
      changes.at(-1)?.value === "b" &&
      changes.at(-1)?.reason === "list-navigation",
    JSON.stringify({ s: state(), c: changes.at(-1) }),
  );
  hard("→ 가상 포커스 이동(document.activeElement === tab b)", doc.activeElement === b.element);
  hard(
    "→ focus 이벤트 1회(b)·blur 0회(a는 포커스를 받은 적 없음)",
    focusSeen === 1 && blurSeen === 0,
    `${focusSeen}/${blurSeen}`,
  );
  hard(
    "panel a 미표시·panel b 표시",
    present(panelA as never, panelProps.a, instance.get()) === false &&
      present(panelB as never, panelProps.b, instance.get()) === true,
  );

  const pressC = fireSdkEvent(c.element, "click", { detail: 1 });
  await settle();
  hard(
    "tab c press(opensElsewhere의 MouseEvent 브랜드 통과) → value c(item-press)·포커스 c",
    pressC.defaultPrevented === false &&
      state().value === "c" &&
      changes.at(-1)?.reason === "item-press" &&
      doc.activeElement === c.element,
    JSON.stringify(changes.at(-1)),
  );

  const pressD = fireSdkEvent(d.element, "click", { detail: 1 });
  hard("disabled tab d press → preventDefault·값 유지(c)", pressD.defaultPrevented === true && state().value === "c");

  const home = fireSdkEvent(listEl.element, "keydown", { key: "Home", target: c.element });
  await settle();
  hard(
    "Home(target c) → value a·포커스 a·preventDefault",
    home.defaultPrevented === true && state().value === "a" && doc.activeElement === a.element,
    JSON.stringify(state()),
  );

  (instance.api as { focus?: () => void }).focus?.();
  hard("api.focus() → stop 탭(a)에 포커스", doc.activeElement === a.element);

  a.element.blur();
  hard("blur() → document.activeElement null", doc.activeElement === null);
  a.element.focus();
  hard("focus() → 재포커스", doc.activeElement === a.element);

  // 라디오 대조 — (6)은 FakeElement라 stop이 null로 유지됐어요. 제품 요소에선
  // stop이 선택 항목, ArrowDown이 포커스를 옮기고 값까지 바꿔요(list-navigation).
  let radioValue: unknown;
  let radioReason = "";
  const radio = unwatched(() =>
    radioGroup({
      id: "probe-radio-focus",
      defaultValue: "a",
      onValueChange: (value: unknown, details?: { reason: string }) => {
        radioValue = value;
        radioReason = details?.reason ?? "";
      },
    }),
  );
  keep(radio);
  const rA = { value: "a" };
  const rB = { value: "b" };
  const rC = { value: "c", disabled: true };
  const group = radio.part("group", {}, true);
  const itemA = radio.part("root", rA, true);
  const itemB = radio.part("root", rB, true);
  const itemC = radio.part("root", rC, true);
  const inputA = radio.part("input", rA, true);
  const indA = radio.part("indicator", rA, true);
  const indB = radio.part("indicator", rB, true);
  for (const [part, props] of [
    [group, {}],
    [itemA, rA],
    [itemB, rB],
    [itemC, rC],
    [inputA, rA],
    [indA, rA],
    [indB, rB],
  ] as const) {
    commit(part, props);
  }
  const radioBind = (part: unknown, props: Record<string, unknown>) =>
    bindSdkPart(part, props, attrs(part as never, props, radio.get()) as Attrs);
  const groupEl = radioBind(group, {});
  const itemAEl = radioBind(itemA, rA);
  const itemBEl = radioBind(itemB, rB);
  const itemCEl = radioBind(itemC, rC);
  const inputAEl = radioBind(inputA, rA);
  const indAEl = radioBind(indA, rA);
  const indBEl = radioBind(indB, rB);
  await settle();
  const rState = () => radio.get() as { value: string; stop: string | null };
  hard("radio 대조 — 연결 요소에선 stop = 선택 항목(a) ((6)의 null과 대비)", rState().stop === "a", JSON.stringify(rState()));
  const down = fireSdkEvent(itemAEl.element, "keydown", { key: "ArrowDown" });
  await settle();
  hard(
    "radio ArrowDown → value b·stop b·포커스 b·onValueChange(b, list-navigation)",
    down.defaultPrevented === true &&
      rState().value === "b" &&
      rState().stop === "b" &&
      doc.activeElement === itemBEl.element &&
      radioValue === "b" &&
      radioReason === "list-navigation",
    JSON.stringify({ s: rState(), v: radioValue, r: radioReason }),
  );
  const enter = fireSdkEvent(itemBEl.element, "keydown", { key: "Enter" });
  hard("radio Enter → preventDefault(암시 제출 경로 — 폼 없음 통과)", enter.defaultPrevented === true);

  for (const bound of [groupEl, itemAEl, itemBEl, itemCEl, inputAEl, indAEl, indBEl]) bound.unbind();
  release(radio);
  radio.destroy();
  for (const bound of [listEl, a, b, c, d]) bound.unbind();
  hard("언바인딩 후 activeElement null(요소가 떠나면 포커스도 떠나요)", doc.activeElement === null);
  release(instance);
  instance.destroy();
  setSdkElementFocusMode(false);
}

// --- 12. M2-⑤ 제스처·레이아웃 — slider 트랙 press·드래그·키 스텝 --------------
// 드래그 커널(bindDrag)은 `el.ownerDocument.defaultView`(rAF)와 문서 리스너
// (pointermove/pointerup/pointercancel)로 추적해요 — 문서가 실 이벤트 대상이
// 되어야 성립해요. RN 화면은 PanResponder/추적 터치의 이동·끝을
// dispatchSdkDocumentEvent로 넣어요(동기 레이아웃 읽기 대신 rect 주입).
console.log("(12) M2-⑤ 제스처·레이아웃 — slider 트랙 press·드래그(document pointermove)·키 스텝");
{
  setSdkElementFocusMode(true);
  const doc = (globalThis as unknown as { document: SdkDocumentLike }).document;
  const { slider } = await import("@ui-sdk/core/slider");
  const changes: Array<{ value: unknown; reason: string }> = [];
  const commits: Array<{ value: unknown; reason: string }> = [];
  const instance = unwatched(() =>
    slider({
      id: "probe-slider",
      defaultValue: 20,
      min: 0,
      max: 100,
      step: 1,
      onValueChange: (value: unknown, details: { reason: string }) =>
        changes.push({ value, reason: details.reason }),
      onValueCommit: (value: unknown, details: { reason: string }) =>
        commits.push({ value, reason: details.reason }),
    }),
  );
  keep(instance);
  const slots = [
    ["root", {}],
    ["control", {}],
    ["track", {}],
    ["indicator", {}],
    ["thumb", { index: 0 }],
    // 키 계약: 커널이 `element("thumb-input", String(index))`로 조회하고
    // keyOf(props) = props.id ?? String(props.value) — 소비자가 id를 줘야
    // «0» 키가 돼요(checkShared 경고문 «id 또는 value»와 같은 계약).
    ["thumb-input", { index: 0, id: "0" }],
    ["value", {}],
    ["input", {}],
  ] as const;
  const parts = slots.map(([slot, props]) => [instance.part(slot, props, true), props] as const);
  for (const [part, props] of parts) commit(part, props);
  const bound: Array<ReturnType<typeof bindSdkPart>> = [];
  for (const [part, props] of parts) {
    bound.push(bindSdkPart(part, props, attrs(part, props, instance.get()) as Attrs));
  }
  const [rootEl, controlEl, trackEl, , thumbEl, thumbInputEl] = bound;
  setSdkRect(trackEl.element, 0, 0, 200, 20);
  await settle();
  const sState = () => instance.get() as { value: number; active: number | null };
  hard("slider 8슬롯 bind 무예외(root bindInternals·bindPageLocale·input bindValueInput 경유)", true);
  hard("초기 value 20·active null·포커스 없음", sState().value === 20 && sState().active === null && doc.activeElement === null, JSON.stringify(sState()));

  const touch = (pointerId: number, clientX: number) => ({
    clientX,
    clientY: 10,
    pointerId,
    pointerType: "touch",
    button: 0,
    buttons: 1,
    isPrimary: true,
  });
  const down = fireSdkEvent(controlEl.element, "pointerdown", touch(1, 100));
  await settle();
  hard(
    "control pointerdown(x=100/200) → value 50(track-press)·preventDefault",
    down.defaultPrevented === true &&
      sState().value === 50 &&
      changes.at(-1)?.value === 50 &&
      changes.at(-1)?.reason === "track-press",
    JSON.stringify({ s: sState(), c: changes.at(-1) }),
  );
  hard(
    "드래그 시작 — active 0·root data-dragging·thumb-input 포커스",
    sState().active === 0 &&
      (attrs(parts[0][0], {}, instance.get()) as Attrs)["data-dragging"] === "" &&
      doc.activeElement === thumbInputEl.element,
    JSON.stringify({ a: sState().active, focused: doc.activeElement === thumbInputEl.element }),
  );

  // 다른 포인터의 이동은 무시(pointerId 계약).
  dispatchSdkDocumentEvent("pointermove", touch(9, 180));
  await settle();
  hard("다른 pointerId의 pointermove는 무시(값 50 유지)", sState().value === 50);

  dispatchSdkDocumentEvent("pointermove", touch(1, 150));
  await settle();
  hard(
    "document pointermove(x=150, rAF flush) → value 75(drag)",
    sState().value === 75 && changes.at(-1)?.reason === "drag",
    JSON.stringify({ s: sState(), c: changes.at(-1) }),
  );

  dispatchSdkDocumentEvent("pointerup", { ...touch(1, 150), buttons: 0 });
  // click은 pointerup과 같은 틱에 와야 해요 — swallowNextClick은
  // view.setTimeout(forget)으로 다음 틱에 삼킴 리스너를 거둬요(웹에서
  // pointerup→click은 같은 작업 안에서 연속 발송). 화면도 같은 순서로.
  const swallowed = dispatchSdkDocumentEvent("click", { detail: 1, pointerId: 1 });
  await settle();
  hard(
    "document pointerup → onValueCommit(75, drag)·active null",
    commits.at(-1)?.value === 75 && commits.at(-1)?.reason === "drag" && sState().active === null,
    JSON.stringify(commits.at(-1)),
  );
  hard("드래그 직후 click 삼킴(swallowNextClick — 문서 캡처)", swallowed.defaultPrevented === true);

  const right = fireSdkEvent(thumbInputEl.element, "keydown", { key: "ArrowRight" });
  hard(
    "thumb-input ArrowRight → value 76(step-key)·preventDefault",
    right.defaultPrevented === true && sState().value === 76 && changes.at(-1)?.reason === "step-key",
    JSON.stringify({ s: sState(), c: changes.at(-1) }),
  );
  fireSdkEvent(thumbInputEl.element, "keyup", { key: "ArrowRight" });
  await settle();
  hard("thumb-input keyup → onValueCommit(76, step-key)", commits.at(-1)?.value === 76 && commits.at(-1)?.reason === "step-key", JSON.stringify(commits.at(-1)));

  // 시스템 취소(onResponderTerminate 등가) — pointercancel → end(canceled) → commit.
  fireSdkEvent(controlEl.element, "pointerdown", touch(2, 50));
  await settle();
  hard("재누름(x=50) → value 25(track-press)", sState().value === 25 && changes.at(-1)?.reason === "track-press", JSON.stringify(sState()));
  dispatchSdkDocumentEvent("pointermove", touch(2, 60));
  await settle();
  hard("이동(x=60) → value 30(drag)", sState().value === 30 && changes.at(-1)?.reason === "drag", JSON.stringify(sState()));
  dispatchSdkDocumentEvent("pointercancel", { ...touch(2, 60), buttons: 0 });
  await settle();
  hard(
    "document pointercancel → 드래그 종료·onValueCommit(30, drag)·active null",
    sState().active === null && commits.at(-1)?.value === 30 && commits.at(-1)?.reason === "drag",
    JSON.stringify({ s: sState(), c: commits.at(-1) }),
  );
  // 종료 뒤 문서 리스너는 떨어져야 해요 — 이동이 더는 값을 바꾸지 않아요.
  dispatchSdkDocumentEvent("pointermove", touch(2, 120));
  await settle();
  hard("종료 후 pointermove는 값 불변(문서 리스너 해제)", sState().value === 30);

  for (const entry of bound) entry.unbind();
  release(instance);
  instance.destroy();
  setSdkElementFocusMode(false);
}

}
