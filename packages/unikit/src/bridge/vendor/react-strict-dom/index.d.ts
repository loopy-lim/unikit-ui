import type { ComponentPropsWithRef, ComponentType, CSSProperties } from "react";

type BridgeTag = "div" | "span" | "button" | "input" | "textarea" | "img";
type CompiledStyle = { $$css: true; [property: string]: string | true | null };
type StrictHost<Tag extends BridgeTag> = ComponentType<
  Omit<ComponentPropsWithRef<Tag>, "style" | "className"> & { style: [CompiledStyle, CSSProperties?] }
>;

export declare const html: { [Tag in BridgeTag]: StrictHost<Tag> };
export declare const tailwindReset: CompiledStyle;
