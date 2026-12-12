import type { JSX } from "nsh";
import { Sheet } from "nsh/base";
import { panel } from "./Primitives";

export function Drawer(p: { label?: string; open: boolean; onOpen: (open: boolean) => void; children?: JSX.Element }) {
  return (
    <Sheet
      side="bottom"
      open={p.open}
      detents={["medium", "large"]}
      closeOnSwipe
      grabber
      onOpenChange={({ open }) => p.onOpen(open)}
      popupClass={panel}
      accessibilityLabel={p.label ?? "Drawer"}
    >
      {p.children}
    </Sheet>
  );
}
