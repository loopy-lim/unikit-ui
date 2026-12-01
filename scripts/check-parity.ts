import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import contract from "../fixtures/parity/contract.json";
import registry from "../packages/unikit/registry.json";

const root = join(import.meta.dir, "..");
const referenceDir = join(root, "shadcn-ref/ui");
const pkg = join(root, "packages/unikit");
const components = readdirSync(referenceDir).filter((file) => file.endsWith(".tsx")).sort();
const references = components.map((file) => join(referenceDir, file));
const hash = createHash("sha256");
for (const file of references) hash.update(relative(root, file)).update("\0").update(readFileSync(file)).update("\0");
const digest = hash.digest("hex");
const names = components.map((file) => file.slice(0, -4));
const registryNames = new Set(registry.items.filter(({ type }) => type === "registry:ui").map(({ name }) => name));
const failures: string[] = [];
if (digest !== contract.snapshot.sha256) failures.push(`shadcn snapshot hash: ${digest}`);

const webCatalog = readFileSync(join(root, "apps/web/components/showcase/catalog.ts"), "utf8");
const nativeCatalogDir = join(root, "apps/expo/components/showcase");
const nativeCatalog = readdirSync(nativeCatalogDir).filter((file) => file.endsWith(".tsx"))
  .map((file) => readFileSync(join(nativeCatalogDir, file), "utf8")).join("\n");
const webNames = [...webCatalog.matchAll(/\{ name: "([\w-]+)"/g)].map((match) => match[1]!);
const nativeNames = [...nativeCatalog.matchAll(/^\s*slug: "([\w-]+)"/gm)].map((match) => match[1]!);
for (const [platform, slugs, outsideCatalog] of [["Web", webNames, ["editor"]], ["Expo", nativeNames, []]] as const) {
  const expected = [...registryNames, ...outsideCatalog];
  if (new Set(slugs).size !== slugs.length) failures.push(`${platform} showcase has duplicate slugs`);
  const missing = expected.filter((name) => !slugs.includes(name));
  const extra = slugs.filter((name) => !expected.includes(name));
  if (missing.length || extra.length) failures.push(`${platform} showcase: missing=${missing.join(", ")}; extra=${extra.join(", ")}`);
}

const modulePath = (tree: string, name: string) => [join(pkg, tree, `${name}.tsx`), join(pkg, tree, name, "index.tsx")].find(existsSync);
const modules = names.map((name) => {
  const source = modulePath("src/components", name);
  const copy = modulePath("registry/ui", name);
  if (!source || !copy || !registryNames.has(name)) failures.push(`${name}: missing implementation or registry copy`);
  return { name, source, copy };
});
const rootEntry = join(pkg, "src/index.ts");
const chartEntry = join(pkg, "src/chart/index.ts");
const program = ts.createProgram([
  rootEntry, chartEntry, ...references, ...modules.flatMap(({ source, copy }) => [source, copy].filter((file): file is string => !!file)),
], {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  skipLibCheck: true,
  noEmit: true,
  baseUrl: pkg,
  paths: { cn: ["src/lib/utils.ts"], "@/lib/*": ["registry/lib/*"], "@/registry/new-york-v4/ui/*": ["../../shadcn-ref/ui/*"] },
});
const checker = program.getTypeChecker();
const valueExports = (path: string) => {
  const file = program.getSourceFile(path)!;
  const module = checker.getSymbolAtLocation(file)!;
  return new Map(checker.getExportsOfModule(module).flatMap((symbol) => {
    if (symbol.declarations?.every((decl) => ts.isExportSpecifier(decl) && (decl.isTypeOnly || decl.parent.parent.isTypeOnly))) return [];
    const resolved = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    return resolved.flags & ts.SymbolFlags.Value ? [[symbol.name, resolved] as const] : [];
  }));
};
const readVariants = (symbol: ts.Symbol) => {
  const decl = symbol.valueDeclaration;
  if (!decl || !ts.isVariableDeclaration(decl) || !decl.initializer || !ts.isCallExpression(decl.initializer) || decl.initializer.expression.getText() !== "cva") return;
  const config = decl.initializer.arguments[1];
  if (!config || !ts.isObjectLiteralExpression(config)) return;
  const entries = (node: ts.ObjectLiteralExpression) => node.properties.flatMap((field) => ts.isPropertyAssignment(field)
    ? [[field.name.getText().replace(/^['"]|['"]$/g, ""), field.initializer] as const] : []);
  return Object.fromEntries(entries(config).flatMap(([key, node]) => {
    if (!ts.isObjectLiteralExpression(node)) return [];
    if (key === "variants") return [[key, Object.fromEntries(entries(node).map(([axis, values]) => [axis, ts.isObjectLiteralExpression(values) ? entries(values).map(([value]) => value).sort() : []]))]];
    if (key === "defaultVariants") return [[key, Object.fromEntries(entries(node).map(([axis, value]) => [axis, ts.isStringLiteral(value) ? value.text : value.getText()]))]];
    return [];
  }));
};
const expectedExports: Record<string, string[]> = contract.missingExports;
const expectedVariants: Record<string, unknown> = contract.variantDifferences;
const actualExports: Record<string, string[]> = {};
const actualVariants: Record<string, unknown> = {};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a, (_key, value) => value && typeof value === "object" && !Array.isArray(value)
  ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) : value)
  === JSON.stringify(b, (_key, value) => value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) : value);
for (let index = 0; index < modules.length; index++) {
  const { name, source, copy } = modules[index]!;
  if (!source || !copy) continue;
  const upstream = valueExports(references[index]!);
  const implemented = valueExports(source);
  const copied = valueExports(copy);
  const publicApi = valueExports(name === "chart" ? chartEntry : rootEntry);
  const missing = [...upstream.keys()].filter((key) => !publicApi.has(key) || !copied.has(key)).sort();
  if (missing.length) actualExports[name] = missing;
  for (const [key, symbol] of upstream) {
    const expected = readVariants(symbol);
    const current = implemented.get(key);
    if (!expected || !current) continue;
    const found = readVariants(current);
    if (!same(expected, found)) actualVariants[`${name}.${key}`] = { upstream: expected, unikit: found ?? null };
  }
}
if (!same(expectedExports, actualExports)) failures.push(`Update or resolve missing export entries:\n${JSON.stringify(actualExports, null, 2)}`);
if (!same(expectedVariants, actualVariants)) failures.push(`Update or resolve variant differences:\n${JSON.stringify(actualVariants, null, 2)}`);
if (failures.length) throw new Error(failures.join("\n"));
console.log(`Shadcn ${contract.snapshot.style}: ${names.length} source + registry entries, ${names.length - Object.keys(actualExports).length} with all public value-export names; ${Object.keys(actualVariants).length} recorded variant differences.`);
