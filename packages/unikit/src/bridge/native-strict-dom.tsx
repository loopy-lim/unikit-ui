import type { ComponentProps, ReactNode } from "react";
import { html } from "react-strict-dom";

import { toNativeRole } from "./native-roles";
import type { BridgeRole } from "./types";

export type StrictDomRole = ComponentProps<typeof html.div>["role"];

export type StrictNativeProps = Record<string, unknown>;

export const strictDomRole = (role?: BridgeRole): StrictDomRole =>
  toNativeRole(role) as StrictDomRole;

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
