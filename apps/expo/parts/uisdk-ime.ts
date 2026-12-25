import { requireOptionalNativeModule } from "expo";
import type { ComponentRef } from "react";
import { findNodeHandle, Platform, type TextInput } from "react-native";

export type ImeCompositionState = {
  composing: boolean;
  start: number;
  end: number;
  text: string;
};

type ImeModule = {
  compositionState(tag: number): Promise<ImeCompositionState | null>;
};

const Ime = Platform.OS === "web"
  ? null
  : requireOptionalNativeModule<ImeModule>("UnikitIme");

export const tracksHangulKeys = Platform.OS === "ios";

export async function imeComposition(
  field: ComponentRef<typeof TextInput> | null,
): Promise<ImeCompositionState | null> {
  if (!Ime || !field) return null;
  try {
    const tag = findNodeHandle(field);
    return tag == null ? null : await Ime.compositionState(tag);
  } catch {
    return null;
  }
}
