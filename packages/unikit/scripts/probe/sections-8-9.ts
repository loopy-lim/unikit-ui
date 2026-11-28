// 섹션 8~9 — 에이전트 브리지·popover 전 슬롯 — ui-sdk 계약 프로브 섹션. 공통 하네스(probe/harness.ts)를 쓰고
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
// --- 8. 에이전트 브리지 — 제품 진입점 ui-sdk-agent --------------------------
// «DOM을 얇게» 방향(2026-11-22)의 제품화 상시 검증. 제품 진입점을 직접
// 소비하는 것으로 검증한다: 스텁 설치 → createSdkAgent(문서 스텁 시 커널
// 감시자 install이 걸린다) → 이후 생성 인스턴스 자동 등록 → 접근명 라벨
// 탐색 → act 실행 → subscribe 통지. 요소는 FakeElement(제품 SdkElement와
// 같은 명세)로, useSdkPart의 접근명 시딩(aria-label ← accessibilityLabel)은
// 여기서 setAttribute로 미러한다. React 훅 경로는 기기 화면
// (apps/expo uisdk-agent)이 담당한다.
console.log("(8) 에이전트 브리지 — ui-sdk-agent 제품 진입점");
{
  // 최상단 installSdkEventGlobals()가 문서·창을 이미 설치했어요(M2-④⑤⑥). 에이전트
  // 설치기는 제품 설치자를 먼저 부르고 «미존재 멤버만» 패치하므로 문서 신원이
  // 유지돼야 해요 — 교체돼면 modality·layers의 등록이 끊어져요.
  const before = (globalThis as Record<string, unknown>).document;
  installSdkAgentDom();
  const doc = (globalThis as Record<string, unknown>).document as Record<string, unknown>;
  hard("사전조건: 설치 뒤에도 문서 신원 유지(멤버 패치 — 교체 아님)", (globalThis as Record<string, unknown>).document === before);
  hard(
    "document 5멤버(addEventListener·getElementById·createTreeWalker·documentElement·hidden) — 제품 문서가 제공",
    [doc.addEventListener, doc.getElementById, doc.createTreeWalker, doc.documentElement, doc.hidden].every(
      (member) => member !== undefined,
    ),
  );
  const win = (globalThis as Record<string, unknown>).window as Record<string, unknown>;
  hard("window addEventListener(modality blur 등록)", typeof win.addEventListener === "function");
  hard("NodeFilter 상수(marks 텍스트 순회)", (globalThis as Record<string, unknown>).NodeFilter !== undefined);

  const agent = createSdkAgent();
  hard("에이전트 생성·도구 3종(snapshot·query·act)", typeof agent.snapshot === "function" && typeof agent.query === "function" && typeof agent.act === "function");

  // 에이전트 생성 «이후» 만들어지는 인스턴스 — 커널 감시자가 자동 등록한다.
  const instance = unwatched(() => toggle({ id: "agent-probe-toggle" }));
  keep(instance);
  const part = instance.part("root", {}, true);
  commit(part, {});
  const el = new FakeElement("unknown");
  el.setAttribute("aria-label", "알림");
  el.isConnected = true; // agent 모드 SdkElement 계약 미러(bound 필터 통과)
  ref(part, host)(el as unknown as HTMLElement);
  subscribe(part, () => {});

  const list = agent.snapshot();
  const mine = list.find((c) => c.label === "알림");
  hard("인스턴스 자동 등록·접근명 라벨 노출", mine !== undefined, JSON.stringify(list));
  // toggle의 agent api는 setPressed(button 계열의 press와 다르다 — 실측).
  hard("actions에 setPressed", mine?.actions.includes("setPressed") === true);

  const events: unknown[] = [];
  agent.subscribe((change) => events.push(change));
  const result = await agent.act({ steps: [{ ref: "알림", action: "setPressed", args: [true] }] });
  hard("act(ref 라벨 → setPressed) ok", result.ok === true, JSON.stringify(result.error ?? result.steps));
  const after = partState(part, {}, instance.get()) as { pressed?: boolean };
  hard("act 후 pressed=true", after.pressed === true);
  hard("subscribe 통지 source='agent'", events.length >= 1 && (events[0] as Record<string, unknown>).source === "agent");

  release(instance);
  instance.destroy();
}

// --- 9. M2-② 팝업 슬라이스 — popover 전 슬롯·createPopup 비공개 커널 경로 ---
// 이슈 #39. popover의 createPopup이 커널 Context(store·element·props·parts)를
// 소비해 RN(=DOM 없는 런타임)에서 개폐·배치까지 도는지 검증한다. 요소는
// 제품 SdkElement의 팝업 표면과 같은 명세(rect 캐시·SdkStyle observer·
// nodeType·querySelectorAll 등 — ui-sdk-renderer.ts M2-②). 전역은 window·
// document 최소 스텁(position()의 뷰포트 판정·getComputedStyle·bind 정리의
// activeElement 읽기)을 «멤버 단위 패치»로 깐다(ui-sdk-dom installDomStubs와
// 같은 원칙 — bun은 react-native 의존 프로브가 import할 수 없어 여기서 미러).
// isBrowser(env.js)는 최상위 import 시점에 이미 false로 평가됐다 — 기기(RN)도
// 마찬가지(문서 스텁은 컴포넌트 몸통에서 늦게 설치)므로 프로브와 기기가 같은
// 경로를 검증한다. 이 섹션의 요소는 isConnected true(팝업 모드 미러).
console.log("(9) M2-② popover 전 슬롯 — createPopup 커널 경로");
{
  // 전역 멤버 — 최상단의 installSdkEventGlobals()가 문서·창(실 이벤트 대상,
  // documentElement 390×844 제공자·getComputedStyle)을 이미 설치했어요. 섹션 8의
  // installSdkAgentDom 선행 설치는 이제 제품 설치자를 먼저 부르므로 같은 문서
  // 신원이에요(M2-④⑤⑥ — 문서를 «교체»하던 예전 계약은 뷰포트 제공자로 대체).
  const g = globalThis as Record<string, unknown>;
  const probeWin = g.window as Record<string, unknown>;
  const probeDoc = g.document as Record<string, unknown>;
  hard(
    "전역 기반 — window·document 이벤트 대상·documentElement 390×844",
    typeof probeWin.addEventListener === "function" &&
      typeof probeDoc.addEventListener === "function" &&
      (probeDoc as SdkDocumentLike).documentElement.clientWidth === 390 &&
      (probeDoc as SdkDocumentLike).documentElement.clientHeight === 844 &&
      typeof probeWin.getComputedStyle === "function",
  );
  // moves.js(watchMoves → listen)가 가드 없이 `new MutationObserver(...)`로
  // 생성해요 — bun에는 없으므로 no-op 클래스를 설치(제품 렌더러의 바인딩
  // 마스크과 같은 명세, ui-sdk-dom installDomStubs과 같은 가드).
  if (typeof g.MutationObserver !== "function") {
    g.MutationObserver = class {
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    };
  }

  // 팝업 표면 요소 — 제품 SdkElement(ui-sdk-renderer M2-②)와 같은 명세.
  class PopupElement extends FakeElement {
    nodeType = 1;
    isConnected = true;
    nextElementSibling: PopupElement | undefined = undefined;
    previousElementSibling: PopupElement | undefined = undefined;
    style = new (class {
      [key: string]: unknown;
      transformOrigin = "0px 0px";
      transform = "none";
      observer?: (key: string, value: string) => void;
      setProperty(key: string, value: string) {
        if (this[key] !== value) this.observer?.(key, value);
        this[key] = value;
      }
      getPropertyValue(key: string) {
        return typeof this[key] === "string" ? (this[key] as string) : "";
      }
      removeProperty(key: string) {
        delete this[key];
      }
    })();
    rect = { x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 };
    showPopover() {}
    hidePopover() {}
    querySelectorAll() {
      return [] as unknown[];
    }
    contains() {
      return false;
    }
    getRootNode() {
      return this.ownerDocument;
    }
    scrollTo() {}
    getBoundingClientRect() {
      const left = parseFloat(this.style.left as string) || 0;
      const top = parseFloat(this.style.top as string) || 0;
      const x = this.style.left !== undefined ? left : this.rect.x;
      const y = this.style.top !== undefined ? top : this.rect.y;
      return {
        x,
        y,
        width: this.rect.width,
        height: this.rect.height,
        top: y,
        left: x,
        right: x + this.rect.width,
        bottom: y + this.rect.height,
      };
    }
    getClientRects() {
      return [this.getBoundingClientRect()];
    }
    get clientLeft() {
      return 0;
    }
    get clientTop() {
      return 0;
    }
    get clientWidth() {
      return this.rect.width;
    }
    get clientHeight() {
      return this.rect.height;
    }
    get offsetWidth() {
      return this.rect.width;
    }
    get offsetHeight() {
      return this.rect.height;
    }
  }
  const fill = (
    el: PopupElement,
    x: number,
    y: number,
    width: number,
    height: number,
  ) => {
    Object.assign(el.rect, { x, y, width, height, top: y, left: x, right: x + width, bottom: y + height });
  };

  const { popover } = await import("@ui-sdk/core/popover");
  const openChanges: Array<{ open: boolean; reason: string }> = [];
  const instance = unwatched(() =>
    popover({
      id: "probe-popover",
      onOpenChange: (open: boolean, closed?: { reason: string }) =>
        openChanges.push({ open, reason: closed?.reason ?? "" }),
    }),
  );
  keep(instance);
  hard("popover 인스턴스 생성 — createPopup 비공개 커널 경로 무예외", true);

  const api = (instance as { api?: Record<string, unknown> }).api as Record<
    string,
    (arg?: unknown) => unknown
  >;
  hard("api setOpen·close·toggle 노출", typeof api?.setOpen === "function" && typeof api?.close === "function" && typeof api?.toggle === "function");

  // 전 슬롯 part 확보 — popover는 trigger·content·viewport·title·description·
  // close·arrow·shortcut·backdrop. 소비 표면 6종(trigger·content·title·
  // description·close·arrow)을 bind한다(viewport는 sheet 전용·shortcut는
  // 장식·backdrop는 popover가 렌더하지 않는 경로).
  const triggerPart = instance.part("trigger", {}, true);
  const contentPart = instance.part("content", {}, true);
  const titlePart = instance.part("title", {}, true);
  const descriptionPart = instance.part("description", {}, true);
  const closePart = instance.part("close", {}, true);
  const arrowPart = instance.part("arrow", {}, true);
  for (const part of [triggerPart, contentPart, titlePart, descriptionPart, closePart, arrowPart]) {
    commit(part, {});
  }

  const triggerEl = new PopupElement("button");
  // P2 실측 수치 — 앵커 (100, 200)·120×40, side bottom·offset 8 → top 248.
  fill(triggerEl, 100, 200, 120, 40);
  const contentEl = new PopupElement("div");
  fill(contentEl, 100, 200, 224, 124);
  const titleEl = new PopupElement("h2");
  const descriptionEl = new PopupElement("p");
  const closeEl = new PopupElement("button");
  const arrowEl = new PopupElement("span");
  fill(arrowEl, 150, 240, 12, 12);
  const styleWrites: Array<[string, string]> = [];
  contentEl.style.observer = (key, value) => styleWrites.push([key, value]);

  ref(triggerPart, host)(triggerEl as unknown as HTMLElement);
  hard("trigger bind 무예외(bindTrigger·adoptPlatform·shortcut 경유)", true);
  const state1 = instance.get() as { trigger: string | null };
  hard("bind 후 store.trigger 설정", state1.trigger !== null, JSON.stringify(state1.trigger));

  const triggerAttrs = attrs(triggerPart, {}, instance.get()) as Attrs;
  hard("trigger aria-haspopup='dialog'", triggerAttrs["aria-haspopup"] === "dialog", JSON.stringify(triggerAttrs));
  hard("trigger type='button'", triggerAttrs.type === "button");
  hard("trigger 초기 aria-expanded='false'", triggerAttrs["aria-expanded"] === "false");

  // 개방 — trigger press(pressOpening.press → control.show → createOpenSteps).
  subscribe(triggerPart, () => {});
  handlers(triggerPart).click?.(syntheticClick());
  const opened = instance.get() as { open: boolean; mounted: boolean; presentation: string };
  hard("press → open=true", opened.open === true);
  hard("open → mounted=true(콘텐츠 렌더 계약)", opened.mounted === true);
  hard("onOpenChange(true) 통지", openChanges.some((c) => c.open));
  const triggerAttrsOpen = attrs(triggerPart, {}, instance.get()) as Attrs;
  hard("열림 중 trigger aria-expanded='true'", triggerAttrsOpen["aria-expanded"] === "true");
  hard("trigger aria-controls 노출", typeof triggerAttrsOpen["aria-controls"] === "string");

  // 콘텐츠 bind — attach 경로(position() 호출·layer push·animateIn·
  // initialFocus 크마이크로태스크)가 여기서 돈다.
  ref(contentPart, host)(contentEl as unknown as HTMLElement);
  ref(titlePart, host)(titleEl as unknown as HTMLElement);
  ref(descriptionPart, host)(descriptionEl as unknown as HTMLElement);
  ref(closePart, host)(closeEl as unknown as HTMLElement);
  ref(arrowPart, host)(arrowEl as unknown as HTMLElement);
  hard("content·title·description·close·arrow bind 무예외(attach·position 경유)", true);

  const contentAttrs = attrs(contentPart, {}, instance.get()) as Attrs;
  hard("content role='dialog'", contentAttrs.role === "dialog", JSON.stringify(contentAttrs));
  hard("content aria-labelledby=«id»-title(titled 플래그)", contentAttrs["aria-labelledby"] === "probe-popover-title");
  hard("content aria-describedby=«id»-description", contentAttrs["aria-describedby"] === "probe-popover-description");

  // position() 수치 검증 — P2 실측과 같은 앵커(100,200·120×40)·side bottom
  // 기본·sideOffset 4 기본 → top=200+40+4=244. align은 popover 슬롯 기본
  // «center»(bindPopupContent가 placement.options에 넘기는 기본값) →
  // left=100+120/2−224/2=48(클램프 대역 [8,58] 안).
  await new Promise((resolve) => setTimeout(resolve, 60));
  const left = contentEl.style.left as string | undefined;
  const top = contentEl.style.top as string | undefined;
  hard("position() left='48px'(앵커 중심 정렬)", left === "48px", String(left));
  hard("position() top='244px'(앵커 y+높이+sideOffset)", top === "244px", String(top));
  const side = contentEl.getAttribute("data-side");
  hard("data-side='bottom'", side === "bottom", String(side));
  const availableHeight = contentEl.style.getPropertyValue("--available-height");
  hard("--available-height 기록(뷰포트 844 클램프)", availableHeight === `${844 - 244 - 8}px`, String(availableHeight));
  hard("style observer 통지(left 쓰기)", styleWrites.some(([key]) => key === "left"));

  // close press — popupClose.press → control.hide → mounted 해제.
  handlers(closePart).click?.(syntheticClick());
  await new Promise((resolve) => setTimeout(resolve, 30));
  const closed = instance.get() as { open: boolean; mounted: boolean };
  hard("close press → open=false", closed.open === false);
  hard("close → mounted=false", closed.mounted === false);
  hard("onOpenChange(false, close-press) 통지", openChanges.some((c) => !c.open && c.reason === "close-press"), JSON.stringify(openChanges));

  // api.setOpen(true) 재개방 — 공개 api 경로.
  api.setOpen(true);
  const reopened = instance.get() as { open: boolean };
  hard("api.setOpen(true) → 재개방", reopened.open === true);
  api.close({ reason: "outside-press" });
  const reclosed = instance.get() as { open: boolean };
  hard("api.close({reason:'outside-press'}) — RN 바깥누름 소비 경로", reclosed.open === false);

  release(instance);
  let destroyed = true;
  try {
    instance.destroy();
  } catch {
    destroyed = false;
  }
  hard("release·destroy 무예외", destroyed);
}

}
