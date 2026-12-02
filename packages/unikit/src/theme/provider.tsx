import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { PortalHost, ThemeVariables, applyColorScheme } from "@unikit-bridge/ui/primitives";

import { getThemeTokens, type UnikitColorScheme, type UnikitThemeTokens } from "./tokens";
import { themePresets, type PresetKey } from "./presets";

export type UnikitPreset = "zinc" | PresetKey;
const inheritedVariables: Record<string, string> = {};

export type UnikitThemeContextValue = {
  preset: UnikitPreset;
  setPreset: (preset: UnikitPreset) => void;
  tokens: UnikitThemeTokens;

  colorScheme: UnikitColorScheme;

  setColorScheme: (colorScheme: UnikitColorScheme) => void;

  toggleColorScheme: () => void;
};

const UnikitThemeContext = createContext<UnikitThemeContextValue | null>(null);

export type UnikitThemeProviderProps = {
  children: ReactNode;

  defaultPreset?: UnikitPreset;
  defaultColorScheme?: UnikitColorScheme;

  storageKey?: string;

  onColorSchemeChange?: (colorScheme: UnikitColorScheme) => void;
};

export function UnikitThemeProvider({
  children,
  defaultPreset = "zinc",
  defaultColorScheme = "light",
  storageKey,
  onColorSchemeChange,
}: UnikitThemeProviderProps) {
  const [colorScheme, setColorSchemeState] =
    useState<UnikitColorScheme>(defaultColorScheme);
  const nested = useContext(UnikitThemeContext) !== null;
  const [preset, setPreset] = useState(defaultPreset);
  const tokens = preset === "zinc" ? getThemeTokens(colorScheme) : themePresets[preset][colorScheme];
  const variables = useMemo(() => {
    if (preset === "zinc" && !nested) return inheritedVariables;
    const { "--radius": radius, ...colors } = tokens;
    return colors;
  }, [nested, preset, tokens]);
  const onChangeRef = useRef(onColorSchemeChange);
  onChangeRef.current = onColorSchemeChange;

  useEffect(() => {
    if (!storageKey || typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "light" || saved === "dark") {
        setColorSchemeState(saved);
      }
    } catch {

    }
  }, [storageKey]);

  const setColorScheme = useCallback(
    (next: UnikitColorScheme) => {
      setColorSchemeState(next);
      if (storageKey && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(storageKey, next);
        } catch {

        }
      }
      onChangeRef.current?.(next);
    },
    [storageKey],
  );

  const toggleColorScheme = useCallback(() => {
    setColorSchemeState((prev) => {
      const next: UnikitColorScheme = prev === "light" ? "dark" : "light";
      if (storageKey && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(storageKey, next);
        } catch {

        }
      }
      onChangeRef.current?.(next);
      return next;
    });
  }, [storageKey]);

  const value = useMemo<UnikitThemeContextValue>(
    () => ({
      preset, setPreset, tokens,
      colorScheme,
      setColorScheme,
      toggleColorScheme,
    }),
    [preset, tokens, colorScheme, setColorScheme, toggleColorScheme],
  );

  useEffect(() => {
    applyColorScheme(colorScheme);
  }, [colorScheme]);

  return (
    <UnikitThemeContext.Provider value={value}>
      <ThemeVariables variables={variables}><PortalHost>{children}</PortalHost></ThemeVariables>
    </UnikitThemeContext.Provider>
  );
}

export function useUnikitTheme(): UnikitThemeContextValue {
  const context = useContext(UnikitThemeContext);
  if (context == null) {
    throw new Error(
      "useUnikitTheme는 UnikitThemeProvider 내부에서 사용해야 합니다.",
    );
  }
  return context;
}
