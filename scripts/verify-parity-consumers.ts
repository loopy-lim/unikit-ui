import assert from "node:assert/strict";
import { mkdir, mkdtemp, realpath, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const pkg = join(root, "packages/unikit");
const temp = await mkdtemp(join(tmpdir(), "unikit-consumer-"));
const output = join(temp, "consumer");
const tarball = join(temp, "unikit.tgz");
const manifest = (dir: string) => Bun.file(join(dir, "package.json")).json();
const json = (name: string, data: unknown) => Bun.write(join(output, name), JSON.stringify(data, null, 2));

async function run(cwd: string, args: string[], env: Record<string, string> = {}) {
  const child = Bun.spawn([process.execPath, ...args], {
    cwd, env: { ...process.env, CI: "1", NODE_PATH: "", ...env }, stdin: "ignore", stdout: "inherit", stderr: "inherit",
  });
  assert.equal(await child.exited, 0, `bun ${args.join(" ")}`);
}

function fixture(button: string, chart: string) {
  return `import { Button } from "${button}";
import { ChartContainer, ChartBarSeries, ChartXAxis, ChartYAxis } from "${chart}";
import { renderToStaticMarkup } from "react-dom/server";
const markup = renderToStaticMarkup(<><Button variant="outline" size="sm">Save</Button><ChartContainer config={{ visits: { label: "Visits" } }} data={[{ month: "March", visits: 4 }]} xKey="month"><ChartBarSeries dataKey="visits"/><ChartXAxis/><ChartYAxis/></ChartContainer></>);
for (const token of ["<button", "Save", "<svg", "<rect", "March"]) if (!markup.includes(token)) throw new Error("Missing SSR output: " + token);
console.log(markup);
`;
}

async function verify(file: string) {
  await run(output, ["node_modules/typescript/bin/tsc", "--noEmit"]);
  const child = Bun.spawn([process.execPath, file], { cwd: output, stderr: "inherit", env: { ...process.env, NODE_PATH: "" } });
  const markup = await new Response(child.stdout).text();
  assert.equal(await child.exited, 0, file);
  console.log(`${file}: typecheck and Button/Chart SSR passed`);
  return markup;
}

try {
  await mkdir(output);
  await run(pkg, ["pm", "pack", "--filename", tarball, "--quiet"]);
  const names = ["react", "react-dom", "lucide-react", "class-variance-authority", "clsx", "tailwind-merge", "react-hook-form", "tailwindcss", "typescript", "@types/react", "@types/react-dom"];
  const versions = Object.fromEntries(await Promise.all(names.map(async name => [name, (await manifest(join(root, "node_modules", name))).version])));
  await json("package.json", { name: "parity-consumer", private: true, type: "module", packageManager: `bun@${Bun.version}`, dependencies: { ...versions, "@unikit-bridge/ui": `file:${tarball}` }, overrides: { ...versions, "@unikit-bridge/ui": `file:${tarball}` } });
  await json("tsconfig.json", { compilerOptions: { target: "ES2022", module: "ESNext", moduleResolution: "Bundler", strict: true, jsx: "react-jsx", skipLibCheck: true, paths: { "@/*": ["./*"] } }, include: ["*.tsx", "components", "lib"] });
  await run(output, ["install"]);
  const installed = join(output, "node_modules/@unikit-bridge/ui");
  assert.equal(await realpath(installed), installed);
  await Bun.write(join(output, "packed.tsx"), fixture("@unikit-bridge/ui", "@unikit-bridge/ui/chart"));
  const packedMarkup = await verify("packed.tsx");
  await Bun.write(join(output, "native.ts"), `for (const name of ["primitives", "chart/primitives"]) { const resolved = import.meta.resolve("@unikit-bridge/ui/" + name); if (!resolved.endsWith("/native.tsx")) throw new Error(resolved); console.log(name + ": native condition resolved"); }`);
  await run(output, ["--conditions=react-native", "native.ts"]);
  const web = join(temp, "apps/web");
  await mkdir(join(web, "scripts"), { recursive: true });
  await symlink(join(root, "packages"), join(temp, "packages"));
  await symlink(join(root, "apps/web/lib"), join(web, "lib"));
  await Bun.write(join(web, "scripts/generate-registry-static.ts"), Bun.file(join(root, "apps/web/scripts/generate-registry-static.ts")));
  const server = Bun.serve({ hostname: "127.0.0.1", port: 0, async fetch(request) {
    const requested = new URL(request.url).pathname;
    if (requested === "/r/colors/neutral.json") {
      const { cssVars } = await Bun.file(join(web, "public/r/theme.json")).json();
      return Response.json({ cssVars, inlineColors: { light: {}, dark: {} }, inlineColorsTemplate: "", cssVarsTemplate: "" });
    }
    const path = requested === "/r/styles/new-york-v4/utils.json" ? "/r/utils.json" : requested;
    if (!/^\/r\/[\w-]+\.json$/.test(path)) return new Response(`Unexpected registry URL ${path}`, { status: 404 });
    const file = Bun.file(join(web, "public", path));
    return await file.exists() ? new Response(file) : new Response(null, { status: 404 });
  } });
  try {
    const origin = server.url.origin;
    await run(web, ["scripts/generate-registry-static.ts"], { SITE_ORIGIN: origin });
    await json("components.json", { style: "new-york", rsc: false, tsx: true, tailwind: { config: "", css: "globals.css", baseColor: "neutral", cssVariables: true }, aliases: { components: "@/components", ui: "@/components/ui", lib: "@/lib", utils: "@/lib/utils", hooks: "@/hooks" } });
    await Bun.write(join(output, "globals.css"), '@import "tailwindcss";\n');
    const cliDir = join(root, "node_modules/shadcn");
    const cli = await manifest(cliDir);
    console.log(`Running shadcn ${cli.version} against local artifacts`);
    await run(output, [join(cliDir, cli.bin), "add", `${origin}/r/button.json`, `${origin}/r/chart.json`, "-y"], { REGISTRY_URL: `${origin}/r` });
    await Bun.write(join(output, "copied.tsx"), fixture("@/components/unikit/button", "@/components/ui/chart"));
    assert.equal(await verify("copied.tsx"), packedMarkup, "registry and package SSR differ");
    console.log("Packed and registry markup match; native resolver only (not Metro or device execution).");
  } finally {
    server.stop(true);
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
