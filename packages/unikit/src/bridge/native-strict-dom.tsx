import type { ComponentProps, ReactNode } from "react";
import { html } from "react-strict-dom";

import { toNativeRole } from "./native-roles";
import type { BridgeRole } from "./types";

export type StrictDomRole = ComponentProps<typeof html.div>["role"];

export type StrictNativeProps = Record<string, unknown>;

const STRICT_DOM_ROLES: Partial<Record<BridgeRole, StrictDomRole>> = {
  alert: "alert",
  button: "button",
  checkbox: "checkbox",
  combobox: "combobox",
  grid: "grid",
  heading: "heading",
  image: "img",
  link: "link",
  list: "list",
  menu: "menu",
  menubar: "menubar",
  menuitem: "menuitem",
  progressbar: "progressbar",
  radio: "radio",
  radiogroup: "radiogroup",
  search: "searchbox",
  slider: "slider",
  switch: "switch",
  tab: "tab",
  tablist: "tablist",
  toolbar: "toolbar",
};

export const strictDomRole = (role?: BridgeRole): StrictDomRole | undefined =>
  role ? STRICT_DOM_ROLES[role] : undefined;

export const strictDomButtonRole = (role?: BridgeRole): StrictDomRole | undefined =>
  role ? strictDomRole(role) ?? "none" : undefined;

export const fallbackAccessibilityRole = (role?: BridgeRole): string | undefined =>
  role !== undefined && strictDomRole(role) === undefined ? toNativeRole(role) : undefined;

export const tabIndexFor = (focusable: boolean | undefined): 0 | -1 | undefined =>
  focusable === true ? 0 : focusable === false ? -1 : undefined;

export const hostRenderer = (
  render: (nativeProps: StrictNativeProps) => ReactNode,
): ReactNode => render as unknown as ReactNode;

export const strictHostProps = ({
  style: _style,
  ref: _ref,
  children: _children,
  ...host
}: StrictNativeProps) => host;
