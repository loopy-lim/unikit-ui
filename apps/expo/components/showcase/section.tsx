import type { ReactNode } from "react";
import { Text } from "@unikit-bridge/ui/primitives";
import { buttonVariants } from "@unikit-bridge/ui";

export const outlineTriggerClass = buttonVariants({ variant: "outline" });

export function Hint({ children }: { children: ReactNode }) {
  return (
    <Text className="font-sans text-xs text-muted-foreground">{children}</Text>
  );
}

export function DemoLabel({ children }: { children: ReactNode }) {
  return (
    <Text className="font-sans text-sm font-medium text-foreground">
      {children}
    </Text>
  );
}
