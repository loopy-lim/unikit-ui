import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const babel = require("@babel/core");
const stylexPlugin = require("@stylexjs/babel-plugin");
const packageDir = dirname(require.resolve("react-strict-dom/package.json"));
const sourcePath = join(packageDir, "dist/web/index.js");
const outputDir = join(import.meta.dir, "../src/bridge/vendor/react-strict-dom");
const hostCompatibility = [
  ["'onClick', 'onContextMenu'", "'onClick', 'onClickCapture', 'onContextMenu'"],
  ["} else if (TagName === 'input' || TagName === 'textarea') {\n      hostProps.dir = hostProps.dir ? hostProps.dir : 'auto';\n    }", "}"],
] as const;
const source = hostCompatibility.reduce((code, [from, to]) => {
  if (code.split(from).length !== 2) throw new Error(`React Strict DOM 호스트 계약이 바뀌었어요: ${from}`);
  return code.replace(from, to);
}, readFileSync(sourcePath, "utf8"));
const adapter = `
const bridgeStyles = stylex.create({
  tailwindReset: {
    margin: null,
    padding: null,
    textDecoration: null,
    textAlign: null,
    wordWrap: null,
    borderStyle: null,
    borderWidth: null,
    aspectRatio: null,
    height: null,
    maxWidth: null,
    resize: null,
  },
});
export const tailwindReset = bridgeStyles.tailwindReset;
`;
const compiled = babel.transformSync(`${source}\n${adapter}`, {
  filename: sourcePath,
  babelrc: false,
  configFile: false,
  plugins: [[stylexPlugin, { dev: false, runtimeInjection: false, styleResolution: "property-specificity" }]],
})?.code;

if (!compiled || !compiled.includes("$$css") || compiled.includes("stylex.create(")) {
  throw new Error("React Strict DOM 웹 스타일을 컴파일하지 못했어요.");
}

const files = {
  "index.js": `${compiled}\n`,
  LICENSE: readFileSync(join(packageDir, "LICENSE"), "utf8"),
};

if (process.argv.includes("--check")) {
  for (const [name, content] of Object.entries(files)) {
    if (readFileSync(join(outputDir, name), "utf8") !== content) {
      throw new Error(`${name}: bun run build:styles로 다시 생성하세요.`);
    }
  }
} else {
  mkdirSync(outputDir, { recursive: true });
  for (const [name, content] of Object.entries(files)) writeFileSync(join(outputDir, name), content);
}
