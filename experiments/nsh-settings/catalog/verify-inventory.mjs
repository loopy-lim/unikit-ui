import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

const local = (name) => new URL(name, import.meta.url);
const registry = JSON.parse(readFileSync(local("../../../packages/unikit/registry.json"), "utf8"));
const expected = registry.items
  .filter((item) => item.type === "registry:ui")
  .map((item) => item.name)
  .sort();
const source = readdirSync(local("../../../packages/unikit/src/components"), { withFileTypes: true })
  .filter((file) => file.isDirectory() || file.name.endsWith(".tsx"))
  .map((file) => file.name.replace(/\.tsx$/, ""))
  .sort();
const matrix = readFileSync(local("README.md"), "utf8")
  .split("\n")
  .filter((line) => line.startsWith("|"));
const listed = matrix.flatMap((line) => [...line.matchAll(/`([\w-]+)`/g)].map((match) => match[1]));
const partial = matrix.flatMap((line) =>
  [...line.split("|")[3].matchAll(/`([\w-]+)`/g)].map((match) => match[1]),
);
assert.deepEqual(source, expected, "Component source and registry differ");
assert.deepEqual(listed.sort(), expected, "Coverage table has missing, duplicate, or unregistered names");
if (process.argv.includes("--consumer")) {
  const roots = { "input-otp": "InputOTP", resizable: "ResizablePanelGroup", sonner: "Toaster" };
  const names = expected.map((name) => roots[name] ?? name.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase()));
  console.log(`import { ${names.join(", ")} } from "@unikit-bridge/ui/nsh";`);
  console.log(`export const components = [${names.join(", ")}];`);
}
console.error(
  `${expected.length} names: ${expected.length - partial.length} core, ${partial.length} partial. Partial: ${partial.sort().join(", ")}.`,
);
