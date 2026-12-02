import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

import { themePresets } from "../src/theme/presets";
import { lightTokens, darkTokens } from "../src/theme/tokens";

const themes = { zinc: { light: lightTokens, dark: darkTokens }, ...themePresets };
const css = Object.entries(themes).flatMap(([preset, theme]) =>
  (["light", "dark"] as const).map(scheme => {
    const selector = preset === "zinc" ? ":root" : `:root[data-preset=${preset}]`;
    const vars = Object.entries(theme[scheme]).map(([key, value]) => `${key}:${value}`).join(";");
    return `${selector}${scheme === "dark" ? ".dark" : ""}{${vars}}`;
  })
).join("\n");

export default defineConfig({
  plugins: [{ name: "editor-theme", transformIndexHtml: () => [{ tag: "style", children: css }] }, viteSingleFile()],
});
