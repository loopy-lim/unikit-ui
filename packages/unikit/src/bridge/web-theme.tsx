import { createContext, useContext, type CSSProperties, type ReactNode } from "react";

const ThemeStyle = createContext<CSSProperties | undefined>(undefined);
export const usePortalThemeStyle = () => useContext(ThemeStyle);

export function ThemeVariables({ variables, children }: { variables: Record<string, string>; children: ReactNode }) {
  const style: CSSProperties = { display: "contents", ...variables };
  return <ThemeStyle.Provider value={style}><div style={style}>{children}</div></ThemeStyle.Provider>;
}
