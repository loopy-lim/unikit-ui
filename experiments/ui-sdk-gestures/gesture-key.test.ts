import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { radioGroup } from "@ui-sdk/core/radio";
import { slider } from "@ui-sdk/core/slider";
import { attrs, commit, keep, unwatched } from "@ui-sdk/core/renderer";
import {
  bindSdkPart,
  fireSdkEvent,
  installSdkEventGlobals,
  sdkKeyHostProps,
  SdkDocument,
  setSdkElementFocusMode,
  setSdkRect,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { radioKeys } from "../../apps/expo/parts/uisdk-hwkeys-radio";
import { sliderTouchCallbacks } from "../../apps/expo/parts/uisdk-slider-touch";

before(() => {
  installSdkEventGlobals();
  setSdkElementFocusMode(true);
});
after(() => setSdkElementFocusMode(false));

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 35));

function bind(instance: SdkPrimitiveInstance, slot: string, props: Record<string, unknown> = {}) {
  const part = instance.part(slot, props, true) as never;
  commit(part, props);
  return bindSdkPart(part, props, attrs(part, props, instance.get() as never)).element;
}

type Touch = { identifier: number; pageX: number };
const primary = { identifier: 0, pageX: 100 };
const secondary = { identifier: 1, pageX: 180 };
const event = (current: Touch, changedTouches: Touch[] = [current]) =>
  ({ nativeEvent: { ...current, changedTouches } });

async function setupSlider() {
  const commits: [number | number[], string][] = [];
  const instance = unwatched(() => slider({
    id: "slider-gesture-check",
    defaultValue: 20,
    min: 0,
    max: 100,
    onValueCommit: (value, { reason }) => commits.push([value, reason]),
  }));
  keep(instance);
  bind(instance, "root");
  const control = bind(instance, "control");
  const track = bind(instance, "track");
  bind(instance, "thumb-input", { index: 0, id: "0" });
  setSdkRect(track, 0, 0, 200, 20);
  await settle();
  const handlers = sliderTouchCallbacks(() => control);
  handlers.onPanResponderGrant(event(primary));
  return { commits, handlers, instance };
}

test("slider ignores a second finger and cancels with the last owner position", async () => {
  const { commits, handlers, instance } = await setupSlider();
  try {
    handlers.onPanResponderMove(event(secondary));
    handlers.onPanResponderEnd(event(secondary));
    await settle();
    assert.equal(instance.get().value, 50);
    assert.equal(instance.get().active, 0);
    assert.deepEqual(commits, []);
    handlers.onPanResponderEnd(event(secondary, [secondary, primary]));
    handlers.onPanResponderTerminate();
    await settle();
    assert.deepEqual(commits, [[50, "track-press"]]);
    assert.equal(instance.get().active, null);
  } finally {
    instance.destroy();
  }
});

test("slider commits an owner lift while a second finger remains exactly once", async () => {
  const { commits, handlers, instance } = await setupSlider();
  try {
    const moved = { ...primary, pageX: 140 };
    handlers.onPanResponderMove(event(secondary, [secondary, moved]));
    await settle();
    handlers.onPanResponderEnd(event(moved));
    await settle();
    handlers.onPanResponderMove(event(secondary));
    handlers.onPanResponderRelease();
    assert.deepEqual(commits, [[70, "drag"]]);
    assert.equal(instance.get().value, 70);
    assert.equal(instance.get().active, null);
  } finally {
    instance.destroy();
  }
});

test("iOS radio captures ArrowRight but leaves Home to UIKit", async () => {
  const instance = unwatched(() => radioGroup({ id: "radio-keys-check", defaultValue: "a" }));
  keep(instance);
  bind(instance, "group");
  const a = bind(instance, "root", { value: "a" });
  const b = bind(instance, "root", { value: "b" });
  try {
    await settle();
    a.focus();
    const host = sdkKeyHostProps({ event: () => ({ element: SdkDocument.activeElement }) });
    const captured: readonly string[] = radioKeys;
    assert.ok(captured.includes("ArrowRight"));
    host.onKeyDown({ key: "ArrowRight" });
    await settle();
    assert.equal(instance.get().value, "b");
    assert.equal(SdkDocument.activeElement, b);
    assert.ok(!captured.includes("Home"));
    assert.equal(fireSdkEvent(b, "keydown", { key: "Home" }).defaultPrevented, false);
  } finally {
    instance.destroy();
  }
});
