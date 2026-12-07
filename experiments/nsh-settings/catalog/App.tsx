import { mount, setTheme } from "nsh";
import { lightTokens, darkTokens } from "../../../packages/unikit/src/theme/tokens";
import { Catalog } from "./Catalog";
const palette = (tokens: Record<keyof typeof lightTokens, string>) =>
  Object.fromEntries(
    Object.entries(tokens).map(([name, value]) => [
      name.slice(2),
      name === "--radius" ? value : `hsl(${value})`,
    ]),
  );
setTheme({ cssVars: { light: palette(lightTokens), dark: palette(darkTokens) } });
mount(Catalog);
