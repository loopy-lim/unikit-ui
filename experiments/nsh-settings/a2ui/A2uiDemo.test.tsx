import { expect, open, test } from "nsh/test";
import { actionWire, receive, type Surface } from "@unikit-bridge/a2ui";
import { initialMessages } from "./loopback";

function seeded() {
  return initialMessages.reduce<Surface | null>(receive, null)!;
}

test("renders serialized components and returns the agent reply to a native input action", async () => {
  const app = await open("./App.tsx");
  await app.waitFor("text:Waiting for a greeting.");
  await app.press("role:button[Send greeting]");
  await app.waitFor("text:Enter your name before sending.");
  await app.type("label:Greeting name", "Ada");
  await app.press("role:button[Send greeting]");
  await app.waitFor("text:Hello, Ada!");
});

test("serializes the bound context and replaces components by id", () => {
  const initial = seeded();
  const data = receive(initial, '{"version":"1.0","updateDataModel":{"surfaceId":"profileCard","path":"/name","value":"Lin"}}')!;
  const changed = receive(data, '{"version":"1.0","updateComponents":{"surfaceId":"profileCard","components":[{"component":"Text","id":"label","text":"Go"}]}}')!;
  expect(changed.nodes.get("label")).toMatchObject({ text: "Go" });
  const sent = JSON.parse(actionWire(changed, "submit"));
  expect(sent).toMatchObject({ version: "1.0", action: { surfaceId: "profileCard", sourceComponentId: "submit", name: "greet", context: { recipient: "Lin" } } });
  expect(new Date(sent.action.timestamp).toISOString()).toBe(sent.action.timestamp);
  expect(receive(changed, '{"version":"1.0","deleteSurface":{"surfaceId":"profileCard"}}')).toBe(null);
});

test("rejects invalid or unsupported wire data without changing the current tree", () => {
  const initial = seeded();
  for (const raw of ["{", initialMessages[0], initialMessages[1].replace("1.0", "0.9"), initialMessages[2].replace("profileCard", "wrong"), initialMessages[1].replace('"Column"', '"WebView"'), initialMessages[1].replace('"title","field"', '"root","field"'), initialMessages[1].replace('"title","field"', '"missing","field"'), initialMessages[1].replace('"@path"', '"@call"'), initialMessages[2].replace('"/reply"', '"/__proto__"')]) {
    let rejected = false;
    try { receive(initial, raw); } catch { rejected = true; }
    expect(rejected).toBe(true);
  }
  expect(initial.nodes.size).toBe(6);
  expect(initial.model.get("/reply")).toBe("Waiting for a greeting.");
});
