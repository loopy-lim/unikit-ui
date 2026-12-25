import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { actionWire, activate, editField, fieldLimit, modelWire, profileSettings, receive, startScenario } from "@unikit-bridge/a2ui";

test("shared A2UI source stays independent of app runtimes", () => {
  const directory = new URL(".", import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL("package.json", directory), "utf8"));
  expect(manifest.private).toBe(true);
  expect(Object.keys(manifest.dependencies ?? {})).toHaveLength(0);
  expect(Object.keys(manifest.peerDependencies ?? {})).toHaveLength(0);
  const source = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => !["package.json", "node_modules"].includes(entry.name) && !entry.name.endsWith(".test.ts") && !entry.name.endsWith(".md"));
  const modules = new Set(source.map((entry) => `./${entry.name.replace(/\.ts$/, "")}`));
  for (const entry of source) {
    expect(entry.isFile() && entry.name.endsWith(".ts")).toBe(true);
    const input = readFileSync(new URL(entry.name, directory), "utf8");
    const { importedFiles, referencedFiles, typeReferenceDirectives } = ts.preProcessFile(input, true, true);
    expect(referencedFiles).toHaveLength(0);
    expect(typeReferenceDirectives).toHaveLength(0);
    for (const { fileName } of importedFiles) expect(modules.has(fileName)).toBe(true);
  }
});

test("the shared profile action carries typed bindings and applies only on activation", () => {
  const initial = startScenario(profileSettings);
  const named = editField(initial, "name", "  Jun  ");
  const optedIn = editField(named, "alerts", true);
  expect(JSON.parse(actionWire(optedIn, "apply"))).toMatchObject({ version: "1.0", action: {
    surfaceId: "profileSettings", sourceComponentId: "apply", name: "profile.apply", context: { name: "  Jun  ", alerts: true },
  } });
  expect(optedIn.model.get("/status")).toBe("No profile applied yet.");
  expect(activate(optedIn, "apply", profileSettings).model.get("/status")).toBe("Applied profile: Jun · Alerts on.");
  expect(() => receive(optedIn, modelWire("profileSettings", "/alerts", "true"))).toThrow("incompatible model binding");
  expect(optedIn.model.get("/alerts")).toBe(true);
  const cleared = receive(optedIn, modelWire("profileSettings", "/alerts", null))!;
  expect(cleared.model.has("/alerts")).toBe(false);
  expect(JSON.parse(actionWire(cleared, "apply")).action.context.alerts).toBe(false);
  expect(activate(cleared, "apply", profileSettings).model.get("/status")).toBe("Applied profile: Jun · Alerts off.");
  const longName = editField(initial, "name", "🙂".repeat(fieldLimit + 1));
  expect(longName.model.get("/name")).toBe("🙂".repeat(fieldLimit));
});
