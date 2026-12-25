import { createHash } from "node:crypto";
import fs from "node:fs";

import { UniwindBundlerConfig } from "@/bundler/config";
import { compileCSS } from "@/bundler/css-compiler";

const bundlerConfig = UniwindBundlerConfig.fromMetroConfig(
  { cssEntryFile: "./global.css" },
  undefined,
);
const virtualCode = await compileCSS(bundlerConfig);
const themes = bundlerConfig.stringifiedThemes;
const fingerprint = createHash("sha256")
  .update(virtualCode)
  .update("\0")
  .update(themes)
  .digest("hex");
const module = `import { Uniwind } from "uniwind";\nUniwind.__reinit(rt => ${virtualCode}, ${themes}, "${fingerprint}");\n`;
fs.writeFileSync(new URL("../app/uniwind-native.gen.js", import.meta.url), module);
console.log(`uniwind-native.gen.js written: ${module.length} bytes`);
