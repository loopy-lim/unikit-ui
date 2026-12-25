import type { UnikitThemeTokens } from "../theme/tokens";

export const editorBackground = (tokens: UnikitThemeTokens): string =>
  `hsl(${tokens["--background"].replaceAll(" ", ", ")})`;
