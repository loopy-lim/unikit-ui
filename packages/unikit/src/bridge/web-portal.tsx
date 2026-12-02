import { useEffect, useRef } from "react";
import { usePortalThemeStyle } from "./web-theme";
import { createPortal } from "react-dom";

import type { PortalHostProps, PortalProps } from "./types";

type DismissLayer = {
  host: HTMLDivElement;
  close: () => void;

  ignoreNode: Node | null;
};
const dismissLayers: DismissLayer[] = [];
function resolveDismissIgnoreNode(ref: unknown): Node | null {
  const el =
    ref && typeof ref === "object" && "current" in (ref as Record<string, unknown>)
      ? (ref as { current: unknown }).current
      : ref;
  return el instanceof Node ? el : null;
}

const Portal = ({
  children,
  visible,
  onBackdropPress,
  backdropClassName,
  dismissViaDocument,
  dismissIgnoreRef,
}: PortalProps) => {

  const themeStyle = usePortalThemeStyle();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef(onBackdropPress);
  closeRef.current = onBackdropPress;
  useEffect(() => {
    if (!visible || !dismissViaDocument || !closeRef.current) return;
    const layer: DismissLayer = {
      host: hostRef.current!,
      close: () => closeRef.current?.(),
      ignoreNode: resolveDismissIgnoreNode(dismissIgnoreRef),
    };
    dismissLayers.push(layer);
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      const layers = dismissLayers.slice();
      for (let i = layers.length - 1; i >= 0; i--) {
        const current = layers[i]!;
        const inside =
          current.host.contains(event.target) ||
          (current.ignoreNode !== null && current.ignoreNode.contains(event.target));
        if (inside) break;
        current.close();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      const index = dismissLayers.indexOf(layer);
      if (index !== -1) dismissLayers.splice(index, 1);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [visible, dismissViaDocument, dismissIgnoreRef]);
  if (!visible || typeof document === "undefined") return null;

  const renderBackdrop = (onBackdropPress || backdropClassName) && !dismissViaDocument;
  return createPortal(
    <>
      {renderBackdrop ? (
        <div
          className={backdropClassName}
          style={{ ...themeStyle, position: "fixed", inset: 0, display: "block" }}
          onPointerDown={onBackdropPress}
        />
      ) : null}
      <div ref={hostRef} style={themeStyle ?? { display: "contents" }}>
        {children}
      </div>
    </>,
    document.body,
  );
};

const PortalHost = ({ children }: PortalHostProps) => <>{children}</>;

export { Portal, PortalHost };
