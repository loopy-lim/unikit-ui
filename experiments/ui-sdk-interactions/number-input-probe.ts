import { strict as assert } from "node:assert";
import { fireSdkEvent, installSdkEventGlobals } from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";
import { installNumberInputFormat, nativeCases, type NumberInputCommit } from "./native-cases";
import { runInteraction } from "./runner";

const mode = process.argv[2] ?? "apple-intl";
assert.ok(["apple-intl", "unpatched-apple-intl", "native-intl"].includes(mode));
if (mode !== "native-intl") {
  assert.ok(Reflect.deleteProperty(Intl, "Locale"));
  assert.ok(Reflect.deleteProperty(Intl.NumberFormat.prototype, "formatToParts"));
  assert.equal(typeof Intl.NumberFormat.prototype.formatToParts, "undefined");
}
const original = Intl.NumberFormat;
if (mode !== "unpatched-apple-intl") installNumberInputFormat();
if (mode === "native-intl") assert.equal(Intl.NumberFormat, original);

installSdkEventGlobals();
const test = nativeCases.find(({ sdk }) => sdk === "number-input");
assert.ok(test);
const commits: Parameters<NumberInputCommit>[] = [];

await runInteraction({
  sdk: test.sdk,
  create: id => test.create(id, (value, reason) => { commits.push([value, reason]); }),
  parts: test.slots.map(({ name, ...slot }) => ({ ...slot, slot: name })),
  run: ({ elements, instance, expect }) => {
    expect(test.read(instance), "4");
    expect(commits, []);
    fireSdkEvent(elements.increment, "click", { detail: 0 });
    expect(test.read(instance), "6");
    expect(commits, [[6, "increment-press"]]);
    fireSdkEvent(elements.decrement, "click", { detail: 0 });
    expect(test.read(instance), "4");
    expect(commits, [[6, "increment-press"], [4, "decrement-press"]]);
  },
});

console.log(`${mode}: number-input 4 → 6 → 4; commits ${JSON.stringify(commits)}`);
