import { expect, open, test } from "nsh/test";

const button = (name: string) => `role:button[${name}]`;
const gallery = "./App.tsx";

test("collapsed desktop rail keeps destinations, while collections select nested routes", async () => {
  const app = await open(gallery, { width: 860, height: 900 });
  await app.press(button("Wayfinding"));
  await app.press(button("Collapse sidebar"));
  await app.press(button("Archive"));
  await app.waitFor("text:Archive");
  await app.press(button("Expand sidebar"));
  await app.press(button("Assets"));
  await app.press(button("Covers"));
  await app.waitFor("text:Assets / Covers");
  expect(app.texts()).not.toContain("Logos");
  await app.press(button("Next page"));
  await app.waitFor("text:Brief · page 2");
  await app.press(button("Previous page"));
  await app.waitFor("text:Brief · page 1");
  await app.setViewport(380, 760);
  await app.press(button("Browse sidebar"));
  await app.press(button("Overview"));
  await app.waitFor("text:Overview");
});

test("adjacent menus move by arrow keys and execute a command", async () => {
  const app = await open(gallery, { platform: "linux", width: 860, height: 900 });
  await app.press(button("Menus"));
  await app.press("label:File");
  await app.waitFor("text:Archive proof");
  await app.keyboard.press("right");
  await app.waitFor("text:Select all");
  expect(app.texts()).not.toContain("Archive proof");
  await app.press(button("Select all"));
  await app.waitFor("text:Selected: Select all");
});

test("thread can pause for history, return to latest, and inspect the local cover", async () => {
  const app = await open(gallery, { width: 860, height: 900 });
  await app.press(button("Conversation"));
  const incoming = app.layout("text:The first proof is ready.");
  const outgoing = app.layout("text:Thanks, reviewing now.");
  expect(incoming).not.toBeNull();
  expect(outgoing).not.toBeNull();
  if (!incoming || !outgoing) throw new Error("Missing conversation messages");
  expect(outgoing.x).toBeGreaterThan(incoming.x);
  for (let n = 0; n < 5; n++) await app.press(button("Add review note"));
  await app.press(button("First message"));
  await app.waitFor("text:Follow paused");
  await app.waitFor("text:More messages below");
  await app.press(button("Add review note"));
  await app.waitFor("text:Follow paused");
  await app.press(button("Latest message"));
  await app.waitFor("text:Following latest");
  await app.waitFor("text:Latest message in view");
  await app.press(button("Preview cover"));
  await app.waitFor("label:Proof cover: gold circle on green");
  await app.press(button("Remove file"));
  await app.press(button("Attach sample"));
  await app.waitFor("text:Local cover available");
  expect(app.texts()).not.toContain("Close preview");
});

test("toast actions affect their own entries without clearing the stack", async () => {
  const app = await open(gallery, { width: 860, height: 900 });
  await app.press(button("Notifications"));
  await app.press(button("Show notification"));
  await app.press(button("Show notification"));
  await app.press(button("Acknowledge 2"));
  await app.waitFor("text:Acknowledged proof 2");
  await app.waitFor("text:Proof 1 ready");
  await app.press(button("Dismiss 3"));
  expect(app.texts()).not.toContain("Acknowledged proof 2");
});

test("a pending toast remains actionable after leaving its chapter", async () => {
  const app = await open(gallery, { width: 860, height: 900 });
  await app.press(button("Notifications"));
  await app.press(button("Show notification"));
  await app.press(button("All samples"));
  await app.press(button("Acknowledge 1"));
  await app.waitFor("text:Acknowledged proof 1");
});
