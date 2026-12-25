import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { tabs } from "@ui-sdk/core/tabs";
import { sdkMutationObserver } from "../../src/behaviors/ui-sdk-mutation";
import { inflateSync } from "node:zlib";
import { colorPicker } from "@ui-sdk/core/color-picker";
import { label } from "@ui-sdk/core/label";
import { scrollArea } from "@ui-sdk/core/scroll-area";
import { createOverlays } from "@ui-sdk/core/overlays";
import { createToaster, toastRegion } from "@ui-sdk/core/toast";
import { SdkDocument, SdkElement, sdkCanvasDataUri, sdkCanvasPng, setSdkScrollContent, setSdkScrollOffset, type SdkCanvasFrame, type SdkPrimitiveInstance } from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { attrs, bindSdkPart, commit, fireSdkEvent, hard, keep, release, setSdkRect, settle, unwatched, type Attrs } from "./harness";

function mount(instance: SdkPrimitiveInstance) {
  keep(instance);
  const cleanup: Array<() => void> = [];
  return {
    part(slot: string, props: Record<string, unknown> = {}, tag = "div"): SdkElement {
      const part = instance.part(slot, props, true) as never;
      commit(part, props);
      const bound = bindSdkPart(part, props, attrs(part, props, instance.get()) as Attrs, tag);
      cleanup.push(bound.unbind);
      return bound.element;
    },
    dispose() {
      for (const unbind of cleanup.reverse()) unbind();
      release(instance);
      instance.destroy();
    },
  };
}

function pixelBytes(png: Uint8Array) {
  const buffer = Buffer.from(png);
  const data = [];
  for (let offset = 8; offset < buffer.length;) {
    const size = buffer.readUInt32BE(offset);
    if (buffer.toString("ascii", offset + 4, offset + 8) === "IDAT") data.push(buffer.subarray(offset + 8, offset + 8 + size));
    offset += 12 + size;
  }
  return inflateSync(Buffer.concat(data));
}

export async function run(): Promise<void> {
  console.log("(18) 네이티브 표면 — 색상 영역·스크롤 왕복·토스트 수명");
  for (const mode of ["writable", "configurable", "accessor"]) {
    const probe = fileURLToPath(new URL("./observer-descriptor.ts", import.meta.url));
    const result = spawnSync(process.execPath, [probe, mode], { encoding: "utf8" });
    hard(`Observer: ${mode} 전역에서 설치·바인딩·복원`, result.status === 0, result.stderr.trim());
  }
  for (const mode of ["snapshot", "mixed-tabs", "detached-tabs", "browser", "MutationObserver", "ResizeObserver", "late-lock"]) {
    const probe = fileURLToPath(new URL("./native-dom-contract.ts", import.meta.url));
    const result = spawnSync(process.execPath, [probe, mode], { encoding: "utf8" });
    hard(`Native DOM: ${mode}`, result.status === 0, result.stderr.trim());
  }
  const treeProbes: Array<[string, string[]]> = [
    ["native-tree-contract.ts", ["detached-group", "linked-group", "removed-leaf", "remaining-sibling", "ancestor-move", "same-parent-move", "late-tab-other-group", "mounted-after-settling", "linked-leaf", "implicit-slot-children", "detached-label-root", "text-content-replaces", "text-content-records", "transient-observer-lifecycle", "focusout-on-removal", "cross-parent-move", "observer-scope"]],
    ["native-tree-fidelity.ts", ["implicit-label", "unbind-blurs-descendants", "focus-restoration", "focus-transfer-during-move", "two-observers", "text-replacement", "multi-append", "event-path", "observer-error-continues", "filtered-transient", "focus-fixup-in-detached-subtree", "focus-target-removed-by-handler", "batch-moves", "invalid-batch", "top-level-queries"]],
    ["native-form-globals.ts", [""]],
  ];
  for (const [file, modes] of treeProbes) {
    const probe = fileURLToPath(new URL(`./${file}`, import.meta.url));
    for (const mode of modes) {
      const result = spawnSync(process.execPath, [probe, mode], { encoding: "utf8" });
      hard(`Native tree: ${mode || file}`, result.status === 0, result.stderr.trim());
    }
  }
  const Observer = sdkMutationObserver(class { observe() {} disconnect() {} });
  const observer = new Observer(() => {});
  const observed = new SdkElement("div");
  observer.observe(observed, { attributes: true });
  observed.setAttribute("id", "observed");
  hard("MutationObserver: 호스트 takeRecords 없이 가상 레코드 소비", observer.takeRecords()[0]?.target === observed && observer.takeRecords().length === 0);
  observer.disconnect();

  const tabset = unwatched(() => tabs({ id: "probe-reorder", defaultValue: "a" }));
  const tabMount = mount(tabset);
  try {
    const list = tabMount.part("list");
    const [a, b, c] = ["a", "b", "c"].map(value => tabMount.part("tab", { value }));
    SdkDocument.body.append(list);
    list.append(a, b, c);
    await settle();
    list.append(b);
    fireSdkEvent(list, "keydown", { key: "ArrowRight", target: a });
    await settle();
    hard("Tabs: 재배치한 뒤 오른쪽 키로 다음 형제 선택", tabset.get().value === "c");
  } finally {
    tabMount.dispose();
  }
  for (const encode of [sdkCanvasPng, sdkCanvasDataUri]) {
    hard(`${encode.name}: 소수·상한 초과·길이 불일치 거부`, [[1.5, 1, 6], [1, 1.5, 6], [1025, 1024, 1025 * 1024 * 4], [1, 1, 3]].every(([width, height, length]) => {
      try { encode({ width, height, data: new Uint8ClampedArray(length), colorSpace: "srgb" }); }
      catch (error) { return error instanceof RangeError; }
      return false;
    }));
  }
  const globalResize = Object.getOwnPropertyDescriptor(globalThis, "ResizeObserver");
  const color = mount(unwatched(() => colorPicker({ id: "probe-color", space: "oklch", defaultValue: "#4f46e5" })));
  try {
    const canvas = color.part("area-canvas", { x: "chroma", y: "lightness" }, "canvas");
    const frames: SdkCanvasFrame[] = [];
    const unsubscribe = canvas.canvas?.subscribe(frame => frames.push(frame));
    setSdkRect(canvas, 0, 0, 160, 160);
    await settle();
    const frame = frames.at(-1);
    hard("Color Picker: 실제 크기로 다시 그린 픽셀과 알파 값", !!frame && frame.width === 160 && frame.height === 160 && frame.data.some((byte, index) => index % 4 === 3 && byte === 0) && frame.data.some((byte, index) => index % 4 === 3 && byte === 255));
    if (frame) {
      const scanlines = pixelBytes(sdkCanvasPng(frame));
      const stride = frame.width * 4;
      hard("Color Picker: 다중 DEFLATE 블록의 PNG 픽셀 복원", scanlines.length === (stride + 1) * frame.height && Array.from({ length: frame.height }, (_, row) => {
        const start = row * (stride + 1);
        return scanlines[start] === 0 && scanlines.subarray(start + 1, start + stride + 1).equals(Buffer.from(frame.data.subarray(row * stride, (row + 1) * stride)));
      }).every(Boolean));
    }
    unsubscribe?.();
    const published = frames.length;
    setSdkRect(canvas, 0, 0, 160, 80);
    await settle();
    hard("Color Picker: 구독 해제 후 프레임 미전달", frames.length === published);
  } finally {
    color.dispose();
  }

  const scroll = unwatched(() => scrollArea({ id: "probe-scroll", type: "always" }));
  const scroller = mount(scroll);
  const requests: number[] = [];
  try {
    scroller.part("root");
    const viewport = scroller.part("viewport");
    const scrollbar = scroller.part("scrollbar", { orientation: "vertical" });
    setSdkRect(viewport, 0, 0, 180, 100);
    setSdkRect(scrollbar, 0, 0, 4, 100);
    setSdkScrollContent(viewport, 180, 400);
    await settle();
    hard("Scroll Area: 실제 크기 변경에서 넘침과 썸 길이 계산", scroll.get().overflowY && scrollbar.style.getPropertyValue("--scroll-area-thumb-height") === "25px");
    setSdkScrollOffset(viewport, 0, 120);
    await settle();
    hard("Scroll Area: 호스트 스크롤이 썸을 이동", scrollbar.style.getPropertyValue("--scroll-area-thumb-offset") === "30px");
    viewport.scrollObserver = ({ y }) => requests.push(y);
    scroll.api.scrollToEnd({ behavior: "instant" });
    scroll.api.scrollToStart({ behavior: "instant" });
    hard("Scroll Area: 커널 양쪽 끝 이동이 호스트까지 도달", requests.join() === "300,0" && viewport.scrollTop === 0);
    setSdkScrollContent(viewport, 180, 100);
    await settle();
    hard("Scroll Area: 콘텐츠 축소 후 넘침 해제", scroll.get().overflowY === false);
  } finally {
    scroller.dispose();
    const before = requests.length;
    scroll.api.scrollToEnd({ behavior: "instant" });
    hard("Scroll Area: 해제한 뷰포트에 이동 요청 미전달", requests.length === before);
  }

  const toaster = createToaster({ overlays: createOverlays() });
  const instance = unwatched(() => toastRegion({ id: "probe-toast", toaster, shortcut: null }));
  const toast = mount(instance);
  const messages: string[] = [];
  const unsubscribe = SdkDocument.subscribeAnnouncements(text => messages.push(text));
  try {
    SdkDocument.body.append(toast.part("region"));
    const first = toaster("첫 알림", { duration: Infinity });
    const second = toaster("두 번째 알림", { duration: Infinity });
    await settle();
    const firstRoot = toast.part("root", { id: first });
    const secondRoot = toast.part("root", { id: second });
    firstRoot.textContent = "첫 알림";
    const content = new SdkElement("div");
    content.textContent = "두 번째 알림";
    secondRoot.append(content);
    SdkDocument.body.append(firstRoot, secondRoot);
    setSdkRect(firstRoot, 0, 0, 200, 40);
    setSdkRect(secondRoot, 0, 0, 200, 60);
    setSdkRect(content, 0, 0, 172, 32);
    await settle();
    hard("Toast: 발행한 알림 2개가 영역에 올라오고 높이로 스택을 배치", instance.get().items.length === 2 && firstRoot.style.getPropertyValue("--toast-offset") === "60px");
    setSdkRect(secondRoot, 0, 0, 200, 90);
    setSdkRect(content, 0, 0, 172, 62);
    await settle();
    hard("Toast: 문구와 너비가 그대로여도 콘텐츠 높이 변경을 스택에 반영", firstRoot.style.getPropertyValue("--toast-offset") === "90px");
    await new Promise(resolve => setTimeout(resolve, 230));
    hard("Toast: 표시한 두 알림의 텍스트를 호스트에 공지", messages.some(message => message.includes("첫 알림") && message.includes("두 번째 알림")), messages.join(" · "));
    const close = toast.part("close", { id: "close-second", toast: second }, "button");
    fireSdkEvent(close, "click");
    await settle();
    hard("Toast: 닫기 버튼이 실제 큐를 갱신", toaster.toasts().map(item => item.id).join() === first);
  } finally {
    unsubscribe();
    toast.dispose();
  }
  const after = Object.getOwnPropertyDescriptor(globalThis, "ResizeObserver");
  hard("ResizeObserver: SDK 바인딩 바깥의 전역 속성을 보존", after?.value === globalResize?.value && after?.get === globalResize?.get && after?.set === globalResize?.set && after?.configurable === globalResize?.configurable && after?.enumerable === globalResize?.enumerable && after?.writable === globalResize?.writable);

  const labeller = mount(unwatched(() => label({ id: "probe-dynamic-label" })));
  const input = new SdkElement("input");
  input.id = "probe-dynamic-input";
  const replacement = new SdkElement("input");
  replacement.id = input.id;
  const { accessibleName } = await import(new URL("./testing/aria.js", import.meta.resolve("@ui-sdk/core/testing")).href);
  let focused = 0;
  input.focusObserver = () => focused++;
  try {
    const text = labeller.part("root", {}, "label");
    text.textContent = "알림 이름";
    text.setAttribute("for", input.id);
    SdkDocument.body.append(text);
    await settle();
    SdkDocument.body.append(input);
    await settle();
    hard("Label: 늦게 연결한 컨트롤의 이름을 갱신", input.getAttribute("aria-labelledby") === text.id);
    hard("Label: 연결된 입력의 접근 가능한 이름", accessibleName(input) === "알림 이름");
    fireSdkEvent(text, "click");
    hard("Label: 누르면 연결된 컨트롤에 포커스 전달", focused === 1);
    input.blur();
    fireSdkEvent(text, "click");
    hard("Label: 초점을 잃은 뒤 다시 누르면 초점 복구", focused === 2);
    input.setAttribute("aria-label", "직접 지정한 이름");
    await settle();
    hard("Label: 직접 지정한 이름을 덮어쓰지 않음", input.getAttribute("aria-labelledby") === null);
    input.remove();
    SdkDocument.body.append(replacement);
    await settle();
    hard("Label: 같은 ID로 교체한 입력의 이름 복구", !input.isConnected && replacement.getAttribute("aria-labelledby") === text.id && accessibleName(replacement) === "알림 이름");
  } finally {
    labeller.dispose();
    hard("Label: 해제하면 입력에 남은 이름 연결 제거", replacement.getAttribute("aria-labelledby") === null);
    replacement.remove();
    input.blur();
    input.remove();
  }
}
