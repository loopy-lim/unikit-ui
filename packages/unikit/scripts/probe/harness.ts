// ui-sdk 계약 프로브 — 공통 하네스(설치·헬퍼). 본문은 섹션별 모듈(probe/sections-*.ts)에
// 있고 scripts/ui-sdk-contract-probe.ts가 import 순서로 실행한다(ESM 평가 순서 = 섹션 순서,
// top-level await 포함). 원래 단일 파일이었으나 500줄 상한(refactor)으로 분리했다 —
// 섹션 구성·근거는 각 섹션 파일 머리주석과 원본 머리주석(아래)을 보세요.
//
// 목적: @ui-sdk/core를 고정 버전(package.json 0.1.0-beta.6 — caret 금지,
// beta churn은 renderer 비공개 API를 바꿀 수 있어 수동 승급 + 이 프로브
// 재실행이 계약이에요)에서 소비하는 RN 어댑터(src/behaviors/
// ui-sdk-renderer.ts)가 세운 가정 3종이 여전히 성립하는지 매번 검증한다.
//
//   1. renderer 비공개 진입점이 어댑터가 쓰는 심볼 10종(attrs·handlers·
//      present·partState·subscribe·commit·ref·keep·release·unwatched)을
//      export하는가.
//   2. toggle 상태 기계가 DOM 없는 런타임(bun)에서 파트 계약으로 완전
//      동작하는가 — 스파이크(이슈 #17)가 기기로 실증한 흐름의 상시 재현.
//   3. checkbox root+indicator(+input) 슬롯 bind·press — 슬롯 전부를 소비해야
//      닿는 indicator bind의 toggleAttribute 경로와 hidden input bind의
//      ownerDocument 리스너까지 (M1 기기 회귀 2건 재현 + input 보강).
//   4. M2-① 상태기계+press 슬라이스(이슈 #37)의 전 슬롯 소비 — button(root)·
//      switch(root·input·thumb)·radio(group·root·input·indicator)·
//      segmented-control(root·item·input·indicator). "요소 표면은 슬롯
//      전부를 소비해야 측정된다"(M1 회귀 교훈) — root만 검사하면 hidden input
//      bind(associate→ownerDocument 리스너)·그룹 bind(bindRadioGroup)·thumb
//      상태·indicator bind(bindIndicator→style 쓰기) 경로가 아예 실행되지
//      않는다. 슬롯 멤버 실측 근거는 이슈 #37 PR 본문.
//
// bun 런타임에는 MutationObserver가 없어 RN 0.88 폴리필과의 충돌 경로
// (followId 마스킹 — 어댑터 참조)가 원래 발생하지 않는다. 반대로 RN·웹에
// 항상 있는 requestAnimationFrame이 bun에는 없어(checkbox indicator의
// animateIn이 사용) 타이머 기반 최소 폴리필을 깔고 시작한다 — 어댑터 쪽에는
// 불필요하다(RN·웹 런타임이 모두 네이티브 제공). 기기 쪽 계약은
// apps/expo uisdk-toggle 화면이 담당한다.
const globalScope = globalThis as {
  requestAnimationFrame?: unknown;
  cancelAnimationFrame?: unknown;
};
globalScope.requestAnimationFrame ??= (cb: (t: number) => void) =>
  setTimeout(() => cb(Date.now()), 16) as unknown as number;
globalScope.cancelAnimationFrame ??= (id: unknown) =>
  clearTimeout(id as number);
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
} from "@ui-sdk/core/renderer";
import { toggle } from "@ui-sdk/core/toggle";
import { checkbox } from "@ui-sdk/core/checkbox";
import { switchPrimitive } from "@ui-sdk/core/switch";
import { button } from "@ui-sdk/core/button";
import { radioGroup } from "@ui-sdk/core/radio";
import { segmentedControl } from "@ui-sdk/core/segmented-control";
import { input } from "@ui-sdk/core/input";
import { field } from "@ui-sdk/core/field";
// 제품 에이전트 진입점을 직접 소비한다(섹션 8) — 프로브는 계약을 검증하는
// 소비자 역할.
import { createSdkAgent, installSdkAgentDom } from "../../src/behaviors/ui-sdk-agent";
// M2-③ 폼 글로벌 설치 — 제품 렌더러 export(화면과 같은 경로로 소비).
// M2-④⑤⑥ — 가상 문서·창(실 이벤트 대상) 설치자·바인딩 본체·발송 헬퍼.
import {
  bindSdkPart,
  dispatchSdkDocumentEvent,
  dispatchSdkWindowEvent,
  fireSdkEvent,
  installSdkEventGlobals,
  installSdkFormGlobals,
  sdkKeyHostProps,
  setSdkElementFocusMode,
  setSdkElementPopupMode,
  setSdkRect,
  setSdkViewport,
  SdkWindow,
  typeSdkValue,
  type SdkElement,
} from "../../src/behaviors/ui-sdk-renderer";

export {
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
};
export type { SdkElement };

// M2-④⑤⑥ 공통 기반 — 실 이벤트 대상 문서·창을 «코어 import 뒤·섹션 1 앞»에
// 설치해요. env.js의 isBrowser는 import 시점(문서 부재)에 false로 확정되고,
// 그 뒤에 사는 문서가 생기므로 modality.install()·layers listenIn()이 살아
// 있는 레지스트리에 등록돼요(modality의 installed 플래그는 한 번만 —
// 섹션 8·9의 noop 문서가 먼저였다면 영영 재등록이 없어요). 뷰포트는 설치자의
// 제공자로 정한다(섹션 9의 배치 수치가 이 값을 읽어요).
installSdkEventGlobals();
setSdkViewport(() => ({ width: 390, height: 844 }));

/** 마이크로태스크·rAF 폴리필(16ms)·setTimeout(0)이 모두 흐를 만큼. */
export const settle = () => new Promise((resolve) => setTimeout(resolve, 40));

/** 프로브가 읽는 제품 문서 표면 — document.activeElement(가상 포커스)·documentElement. */
export type SdkDocumentLike = { activeElement: unknown; documentElement: SdkElement };

/** hidden input bind(associate)·그룹 bind(bindRadioGroup)가 리스너를 붙이는
 *  최소 문서 — reset·pointerdown 이벤트는 bun·RN 런타임에 오지 않아요. */
export const FakeDocument = {
  addEventListener() {},
  removeEventListener() {},
};

/** 어댑터가 요소 계약으로 세운 최소 형태 — ui-sdk-renderer.ts SdkElement와 같은 명세 */
export class FakeElement {
  isConnected = false;
  tagName: string;
  parentElement: FakeElement | undefined = undefined;
  ownerDocument = FakeDocument;
  /** segmented-control indicator bind의 CSS 변수 쓰기(write) — 측정이
   *  없으면(isConnected false → 활성 항목 없음) 제거 경로만 와요. */
  style = {
    setProperty() {},
    removeProperty() {},
  };
  private attributes = new Map<string, string>();
  constructor(tag: string) {
    this.tagName = tag.toUpperCase();
  }
  setAttribute(name: string, value = "") {
    this.attributes.set(name, String(value));
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  toggleAttribute(name: string, force?: boolean) {
    const present = force ?? !this.attributes.has(name);
    if (present) this.setAttribute(name, "");
    else this.removeAttribute(name);
    return present;
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  getAttribute(name: string) {
    return this.attributes.has(name) ? this.attributes.get(name) ?? "" : null;
  }
  matches() {
    return false;
  }
  closest() {
    return null;
  }
  querySelector() {
    return null;
  }
  querySelectorAll() {
    return [];
  }
  getAnimations() {
    return [];
  }
  focus() {}
  click() {}
  addEventListener() {}
  removeEventListener() {}
  dispatchEvent() {
    return true;
  }
  /** 에이전트 브리지 미러 — 제품 SdkElement(ui-sdk-renderer) agent 모드와
   *  같은 명세: checkVisibility(isShown)·getBoundingClientRect(0 직사각형)·
   *  빈 자식 순회(childNodes/children — Node/Element 글로벌 없이 통과).
   *  isConnected는 섹션 8에서 true로 바꿔 bound() 필터를 통과시킨다. */
  checkVisibility() {
    return !this.hasAttribute("hidden") && this.getAttribute("aria-hidden") !== "true";
  }
  getBoundingClientRect() {
    return { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 };
  }
  childNodes: unknown[] = [];
  children: unknown[] = [];
}

/** 프레임워크 렌더러 선언 — 비-attaches 이벤트를 요소에 직접 붙이지 않는다 */
export const host = { by: "framework", attaches: ["click", "keydown", "keyup"] } as const;

let failed = 0;
export function hard(name: string, ok: boolean, detail = "") {
  if (!ok) failed += 1;
  console.log(`  [${ok ? "OK" : "FAIL"}] ${name}${detail ? ` — ${detail}` : ""}`);
}

/** core 핸들러가 읽는 이벤트 최소형(defaultPrevented·preventDefault) */
export function syntheticClick() {
  const event = { defaultPrevented: false } as {
    defaultPrevented: boolean;
    preventDefault(): void;
  };
  event.preventDefault = () => {
    event.defaultPrevented = true;
  };
  return event as unknown as Event;
}

export type Attrs = Record<string, string | undefined>;


/** 프로브 종료 — 마지막 섹션 실행 뒤 러너(ui-sdk-contract-probe.ts)가 호출. */
export function finishProbe(): void {
  console.log(failed === 0 ? "probe:ui-sdk PASS" : `probe:ui-sdk FAIL — 위반 ${failed}건`);
  process.exit(failed === 0 ? 0 : 1);
}
