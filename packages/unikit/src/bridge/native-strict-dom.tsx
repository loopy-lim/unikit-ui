import type { ReactNode } from "react";

import { toNativeRole } from "./native-roles";
import type { BridgeRole } from "./types";

type StrictNativeProps = Record<string, unknown>;

export const tabIndexFor = (focusable: boolean | undefined): 0 | -1 | undefined =>
  focusable === true ? 0 : focusable === false ? -1 : undefined;

export const hostRenderer = (
  render: (nativeProps: StrictNativeProps) => ReactNode,
): ReactNode => render as unknown as ReactNode;

export function strictHostProps(
  { style: _style, ref: _ref, children: _children, role, ...host }: StrictNativeProps,
  accessibilityRole?: BridgeRole,
): StrictNativeProps {
  if (accessibilityRole !== undefined) return { ...host, accessibilityRole: toNativeRole(accessibilityRole) };
  return role === undefined ? host : { ...host, role };
}
