// 섹션 13 — M2-⑥ modality(dialog 레이어) — ui-sdk 계약 프로브 섹션. 공통 하네스(probe/harness.ts)를 쓰고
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
// --- 13. M2-⑥ modality — dialog 레이어(초기 포커스·Tab 트랩·Escape·바깥누름·잠금) --
// layers.js는 `doc.defaultView`가 없으면 듣지 않았어요(no-op 반환). 창이 실
// 이벤트 대상이 되자 M2-②가 남긴 «바깥누름·ESC 벽»이 내려와요 — 터치는
// pointerdown(대기) → click, 마우스는 pointerdown(소비·click으로 지연) →
// pointerup에서 닫아요. 안쪽 판정은 composedHops(parentElement 체인)의
// contains예요(화면이 내부 슬롯 요소를 콘텐츠에 연결). lockScroll은
// documentElement.style에 쓰고(SdkStyle), inert는 HTMLElement 브랜드 밖에서
// 정직한 no-op예요.
console.log("(13) M2-⑥ modality — dialog 레이어(초기 포커스·Tab 트랩·Escape·바깥누름·스크롤 잠금)");
{
  setSdkElementPopupMode(true);
  setSdkElementFocusMode(true);
  const doc = (globalThis as unknown as { document: SdkDocumentLike }).document;
  const docEl = doc.documentElement;
  const { dialog } = await import("@ui-sdk/core/dialog");
  const openChanges: Array<{ open: boolean; reason?: string }> = [];
  const onOpenChange = (open: boolean, details?: { reason: string }) =>
    openChanges.push({ open, reason: details?.reason });
  const instance = unwatched(() => dialog({ id: "probe-dialog", onOpenChange }));
  keep(instance);
  const trigger = instance.part("trigger", {}, true);
  const content = instance.part("content", {}, true);
  const title = instance.part("title", {}, true);
  const description = instance.part("description", {}, true);
  const close = instance.part("close", {}, true);
  const backdrop = instance.part("backdrop", {}, true);
  for (const part of [trigger, content, title, description, close, backdrop]) commit(part, {});
  const bind = (part: unknown) => bindSdkPart(part, {}, attrs(part as never, {}, instance.get()) as Attrs);
  const triggerEl = bind(trigger);
  setSdkRect(triggerEl.element, 100, 200, 120, 40);
  const dState = () => instance.get() as { open: boolean; modal: boolean };
  const api = instance.api as { setOpen?: (open: boolean) => void };
  hard("dialog 초기 closed·modal true(기본)", dState().open === false && dState().modal === true, JSON.stringify(dState()));
  hard("닫힘 상태 documentElement.style overflow 없음", docEl.style.getPropertyValue("overflow") === "");

  /** 열림마다 콘텐츠 트리를 마운트해요(웹의 언마운트/마운트와 같은 수명). */
  const mountContent = () => {
    const contentEl = bind(content);
    const titleEl = bind(title);
    const descriptionEl = bind(description);
    const closeEl = bind(close);
    const backdropEl = bind(backdrop);
    setSdkRect(contentEl.element, 20, 300, 350, 300);
    for (const inner of [titleEl, descriptionEl, closeEl]) inner.element.parentElement = contentEl.element;
    const mounted = [contentEl, titleEl, descriptionEl, closeEl, backdropEl];
    return {
      contentEl,
      closeEl,
      unmount() {
        for (const inner of mounted) inner.unbind();
      },
    };
  };

  // 터치 개방 — modality가 문서 pointerdown(pointerType touch)을 보고
  // lastPointer=touch → click(detail 1)의 소스 «touch» → 초점 계획 «popup».
  dispatchSdkDocumentEvent("pointerdown", { pointerType: "touch", pointerId: 1, button: 0, isPrimary: true, clientX: 20, clientY: 20 });
  fireSdkEvent(triggerEl.element, "click", { detail: 1 });
  await settle();
  hard("터치 개방(문서 pointerdown → trigger click) → open·onOpenChange(true)", dState().open === true && openChanges.at(-1)?.open === true, JSON.stringify(openChanges));
  const first = mountContent();
  await settle();
  hard("초기 포커스 — 터치 개방 계획 «popup» → 콘텐츠 자신에 포커스", doc.activeElement === first.contentEl.element, `active=${doc.activeElement === first.closeEl.element ? "close" : String(doc.activeElement)}`);
  hard("스크롤 잠금 — documentElement.style overflow hidden(lockScroll 쓰기)·--scrollbar-width 0px", docEl.style.getPropertyValue("overflow") === "hidden" && docEl.style.getPropertyValue("--scrollbar-width") === "0px", `${docEl.style.getPropertyValue("overflow")}/${docEl.style.getPropertyValue("--scrollbar-width")}`);
  const contentAttrs = attrs(content, {}, instance.get()) as Attrs;
  hard("content role=dialog·aria-modal=true", contentAttrs.role === "dialog" && contentAttrs["aria-modal"] === "true", JSON.stringify({ r: contentAttrs.role, m: contentAttrs["aria-modal"] }));
  hard("title/description → aria-labelledby·aria-describedby 연결", typeof contentAttrs["aria-labelledby"] === "string" && typeof contentAttrs["aria-describedby"] === "string", JSON.stringify(contentAttrs));

  const tab = fireSdkEvent(first.contentEl.element, "keydown", { key: "Tab" });
  hard("Tab 트랩(tabbables 없음 → 콘텐츠 유지·preventDefault)", tab.defaultPrevented === true && doc.activeElement === first.contentEl.element);

  const esc = fireSdkEvent(first.closeEl.element, "keydown", { key: "Escape" });
  await settle();
  hard(
    "Escape(close 요소 keydown → 버블 → 문서 keydown 리스너 → 레이어 onEscape) → 닫힘(escape-key)·preventDefault",
    dState().open === false && openChanges.at(-1)?.open === false && openChanges.at(-1)?.reason === "escape-key" && esc.defaultPrevented === true,
    JSON.stringify(openChanges.at(-1)),
  );
  // 비브라우저 경로는 닫힘 때 hide()를 부르지 않아요(웹은 exit 애니메이션 끝에
  // 언마운트) — 잠금 해제(thawPage)는 콘텐츠 «언마운트»에 묶여 있어요. 화면은
  // showing=false로 콘텐츠를 지우고, 그때 잠금이 풀려요.
  hard("닫힘 직후(콘텐츠 언마운트 전) 잠금은 유지 — 웹의 exit 언마운트와 같은 수명", docEl.style.getPropertyValue("overflow") === "hidden", docEl.style.getPropertyValue("overflow"));
  first.unmount();
  hard("콘텐츠 언마운트 → 스크롤 잠금 해제(overflow 복원 «»)", docEl.style.getPropertyValue("overflow") === "", docEl.style.getPropertyValue("overflow"));

  // 명령형 재개방 → 계획 auto → tabbable 없음 → 콘텐츠.
  api.setOpen?.(true);
  await settle();
  hard("setOpen(true) → 재개방", dState().open === true, JSON.stringify(openChanges.at(-1)));
  const second = mountContent();
  await settle();
  hard("명령형 개방 초점 계획 auto → 콘텐츠 포커스", doc.activeElement === second.contentEl.element);

  // 바깥 누름(터치) — pointerdown은 대기, click에서 닫아요(10px 이내).
  dispatchSdkWindowEvent("pointerdown", { pointerType: "touch", pointerId: 2, button: 0, isPrimary: true, clientX: 10, clientY: 10, target: null });
  const clickOutside = dispatchSdkWindowEvent("click", { pointerType: "touch", detail: 1, button: 0, clientX: 12, clientY: 12, target: null });
  await settle();
  hard(
    "바깥 누름(터치 — click에서 닫힘) → onOpenChange(false, outside-press)·소비(preventDefault)",
    dState().open === false && openChanges.at(-1)?.reason === "outside-press" && clickOutside.defaultPrevented === true,
    JSON.stringify(openChanges.at(-1)),
  );
  second.unmount();
  hard("바깥 누름 닫힘 후 잠금 해제", docEl.style.getPropertyValue("overflow") === "");

  // 재개방 + 안쪽 누름(마우스) — close 요소가 content를 parentElement로 두면
  // composedHops → contains 체인으로 «안» 판정. 유지돼요.
  api.setOpen?.(true);
  await settle();
  const third = mountContent();
  await settle();
  const inside = { pointerType: "mouse", pointerId: 3, button: 0, buttons: 1, clientX: 200, clientY: 580, target: third.closeEl.element };
  dispatchSdkWindowEvent("pointerdown", inside);
  dispatchSdkWindowEvent("pointerup", { ...inside, buttons: 0 });
  await settle();
  hard("안쪽 누름(close — contains 체인) → 열린 채 유지", dState().open === true, JSON.stringify(dState()));
  fireSdkEvent(third.closeEl.element, "click", { detail: 1 });
  await settle();
  hard("close press → 닫힘(close-press)", dState().open === false && openChanges.at(-1)?.reason === "close-press", JSON.stringify(openChanges.at(-1)));
  third.unmount();

  // 재개방 + 바깥 누름(마우스) — pointerdown에서 소비하고(click 지연) pointerup에서 닫아요.
  api.setOpen?.(true);
  await settle();
  const fourth = mountContent();
  await settle();
  const outside = { pointerType: "mouse", pointerId: 4, button: 0, buttons: 1, clientX: 10, clientY: 10, target: null };
  const downOut = dispatchSdkWindowEvent("pointerdown", outside);
  hard("마우스 바깥 pointerdown → 소비(preventDefault)·아직 열림(click으로 지연)", downOut.defaultPrevented === true && dState().open === true);
  dispatchSdkWindowEvent("pointerup", { ...outside, buttons: 0 });
  await settle();
  hard("마우스 바깥 pointerup → 닫힘(outside-press)", dState().open === false && openChanges.at(-1)?.reason === "outside-press", JSON.stringify(openChanges.at(-1)));
  fourth.unmount();
  hard("마우스 바깥 누름 닫힘 후 잠금 해제", docEl.style.getPropertyValue("overflow") === "");

  // 비모달 대조 — modal false는 잠금·inert를 건너뛰어요.
  const plain = unwatched(() => dialog({ id: "probe-dialog-plain", modal: false, onOpenChange }));
  keep(plain);
  const plainTrigger = plain.part("trigger", {}, true);
  const plainContent = plain.part("content", {}, true);
  commit(plainTrigger, {});
  commit(plainContent, {});
  const plainTriggerEl = bindSdkPart(plainTrigger, {}, attrs(plainTrigger as never, {}, plain.get()) as Attrs);
  // layers의 swallowClick(마우스 바깥누름 소비 → 그 제스처의 click 삼킴)은 다음
  // pointerdown에서 지워져요 — 브라우저는 click 앞에 반드시 pointerdown이 오고,
  // fire/dispatchSdk*도 같은 순서를 지켜요(화면: onPressIn → pointerdown, onPress → click).
  dispatchSdkDocumentEvent("pointerdown", { pointerType: "mouse", pointerId: 5, button: 0, isPrimary: true, clientX: 20, clientY: 20 });
  fireSdkEvent(plainTriggerEl.element, "click", { detail: 1 });
  await settle();
  const plainContentEl = bindSdkPart(plainContent, {}, attrs(plainContent as never, {}, plain.get()) as Attrs);
  await settle();
  const plainState = () => plain.get() as { open: boolean; modal: boolean };
  hard(
    "비모달(modal false) → open·modal false·스크롤 잠금 없음·aria-modal 없음",
    plainState().open === true &&
      plainState().modal === false &&
      docEl.style.getPropertyValue("overflow") === "" &&
      (attrs(plainContent as never, {}, plain.get()) as Attrs)["aria-modal"] === undefined,
    JSON.stringify({ s: plainState(), o: docEl.style.getPropertyValue("overflow") }),
  );
  plainContentEl.unbind();
  plainTriggerEl.unbind();
  triggerEl.unbind();
  release(plain);
  plain.destroy();
  release(instance);
  instance.destroy();
  setSdkElementPopupMode(false);
  setSdkElementFocusMode(false);
}

}
