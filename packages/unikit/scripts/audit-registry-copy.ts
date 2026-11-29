import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

export type RegistryCopyViolation = { file: string; line?: number; detail: string };
export type RegistryCopyReporter = (
  id: string,
  ok: boolean,
  summary: string,
  violations: RegistryCopyViolation[],
) => void;

export function runRegistryCopyAudit(PKG: string, report: RegistryCopyReporter) {
{
  const names = [
    // 1차 배치(사이클 30)
    "button", "card", "input", "label", "badge",
    "checkbox", "radio-group", "switch", "toggle", "toggle-group",
    "tabs", "accordion", "collapsible", "progress", "aspect-ratio",
    "skeleton", "separator", "alert", "kbd", "table",
    "breadcrumb", "pagination", "textarea", "avatar", "empty",
    "field", "item", "button-group",
    // 2차 배치(사이클 40) — 33종
    "alert-dialog", "attachment", "bubble", "calendar", "carousel",
    "chart", "combobox", "command", "context-menu", "dialog",
    "direction", "drawer", "dropdown-menu", "form", "hover-card",
    "input-group", "input-otp", "marker", "menubar", "message-scroller",
    "message", "native-select", "navigation-menu", "popover", "resizable",
    "scroll-area", "select", "sheet", "sidebar", "slider",
    "sonner", "spinner", "tooltip",
    // 3차 배치(사이클 94)
    "editor-toolbar",
  ];
  const srcFiles = readdirSync(path.join(PKG, "src", "components"))
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => f.replace(/\.tsx$/, ""));
  const srcDirs = readdirSync(path.join(PKG, "src", "components"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  const regFiles = readdirSync(path.join(PKG, "registry", "ui"))
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => f.replace(/\.tsx$/, ""));
  const regDirs = readdirSync(path.join(PKG, "registry", "ui"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  const vs: Violation[] = [];
  for (const n of srcFiles) {
    if (!names.includes(n)) vs.push({ file: `src/components/${n}.tsx`, detail: "audit-design 목록(names)에 누락됨" });
    if (!regFiles.includes(n)) vs.push({ file: `registry/ui/${n}.tsx`, detail: "registry/ui 사본 파일 누락됨" });
  }
  for (const n of srcDirs) {
    if (!names.includes(n)) vs.push({ file: `src/components/${n}/`, detail: "audit-design 목록(names)에 누락됨" });
    if (!regDirs.includes(n)) vs.push({ file: `registry/ui/${n}/`, detail: "registry/ui 사본 디렉터리 누락됨" });
  }
  const rewriteRegistryImports = (copy: string, depth: number) =>
    copy
      .replaceAll('"@/lib/utils"', `"${"../".repeat(depth)}lib/utils"`)
      .replaceAll('"@/lib/overlay"', `"${"../".repeat(depth)}lib/overlay"`)
      .replaceAll('"@/lib/menu-nav"', `"${"../".repeat(depth)}lib/menu-nav"`);
  for (const n of names) {
    if (srcDirs.includes(n)) {
      const files = readdirSync(path.join(PKG, "src", "components", n)).filter((f) => !f.startsWith("."));
      for (const f of files) {
        const orig = readFileSync(path.join(PKG, "src", "components", n, f), "utf8");
        const copyPath = path.join(PKG, "registry", "ui", n, f);
        if (!existsSync(copyPath)) {
          vs.push({ file: `registry/ui/${n}/${f}`, detail: "registry/ui 사본 파일 누락됨" });
          continue;
        }
        const copy = rewriteRegistryImports(readFileSync(copyPath, "utf8"), 2);
        if (orig !== copy) vs.push({ file: `registry/ui/${n}/${f}`, detail: "src/components 원본과 내용 다름(import 치환 제외)" });
      }
      const regExtra = readdirSync(path.join(PKG, "registry", "ui", n)).filter((f) => !files.includes(f));
      for (const f of regExtra) vs.push({ file: `registry/ui/${n}/${f}`, detail: "src/components에 없는 파일" });
      continue;
    }
    const orig = readFileSync(path.join(PKG, "src", "components", `${n}.tsx`), "utf8");
    const copy = rewriteRegistryImports(
      readFileSync(path.join(PKG, "registry", "ui", `${n}.tsx`), "utf8"),
      1,
    );
    if (orig !== copy) vs.push({ file: `registry/ui/${n}.tsx`, detail: "src/components 원본과 내용 다름(import 치환 제외)" });
  }
  const uo = readFileSync(path.join(PKG, "src", "lib", "utils.ts"), "utf8");
  const uc = readFileSync(path.join(PKG, "registry", "lib", "utils.ts"), "utf8");
  if (uo !== uc) vs.push({ file: "registry/lib/utils.ts", detail: "src/lib/utils.ts와 byte 다름" });
  // 사이클 90 후속 — lib 모듈 사본(overlay·menu-nav)도 동일 대상.
  for (const libName of ["overlay", "menu-nav"]) {
    const lo = readFileSync(path.join(PKG, "src", "lib", `${libName}.tsx`), "utf8");
    const lc = readFileSync(path.join(PKG, "registry", "lib", `${libName}.tsx`), "utf8");
    if (lo !== lc) vs.push({ file: `registry/lib/${libName}.tsx`, detail: `src/lib/${libName}.tsx와 byte 다름` });
  }
  report("d", vs.length === 0, `registry 사본 ${names.length + 3}종 동일(import 치환 제외)`, vs);
}
}
