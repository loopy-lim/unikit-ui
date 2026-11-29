import * as React from "react";
import {
  Text,
  View,
  type BridgeViewRef,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";
import { cn } from "../../lib/utils";

import { TooltipProvider } from "../tooltip";

export const SIDEBAR_WIDTH = "w-64";
export const SIDEBAR_WIDTH_MOBILE = "w-72";
export const SIDEBAR_WIDTH_ICON = "w-12";
export const SIDEBAR_WIDTH_ICON_PADDED = "w-14";
export const SIDEBAR_KEYBOARD_SHORTCUT = "b";

export type SidebarContextProps = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;

  variant: "sidebar" | "floating" | "inset";
  collapsible: "offcanvas" | "icon" | "none";
  side: "left" | "right";
};

export const SidebarContext = React.createContext<SidebarContextProps | null>(null);

export function useSidebar(): SidebarContextProps {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar는 <SidebarProvider> 안에서 사용해야 합니다.");
  }
  return context;
}

export function serializableChildren(
  children: React.ReactNode,
  textClassName: string,
): React.ReactNode {
  if (typeof children === "string" || typeof children === "number") {
    return <Text className={textClassName}>{children}</Text>;
  }
  return children;
}

export type SidebarProviderProps = ViewProps & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;

  isMobile?: boolean;
};

export const SidebarProvider = React.forwardRef<
  BridgeViewRef,
  SidebarProviderProps
>(
  (
    {
      defaultOpen = true,
      open: openProp,
      onOpenChange: setOpenProp,
      isMobile = false,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const [openMobile, setOpenMobile] = React.useState(false);

    const [_open, _setOpen] = React.useState(defaultOpen);
    const open = openProp ?? _open;
    const setOpen = React.useCallback(
      (value: boolean | ((value: boolean) => boolean)) => {
        const openState = typeof value === "function" ? value(open) : value;
        if (setOpenProp) {
          setOpenProp(openState);
        } else {
          _setOpen(openState);
        }
      },
      [setOpenProp, open],
    );

    const toggleSidebar = React.useCallback(() => {
      return isMobile
        ? setOpenMobile((open) => !open)
        : setOpen((open) => !open);
    }, [isMobile, setOpen]);

    React.useEffect(() => {
      if (typeof window?.addEventListener !== "function") return;
      const handleKeyDown = (event: Event) => {
        const keyboardEvent = event as {
          key?: string;
          metaKey?: boolean;
          ctrlKey?: boolean;
          preventDefault?: () => void;
        };
        if (
          keyboardEvent.key === SIDEBAR_KEYBOARD_SHORTCUT &&
          (keyboardEvent.metaKey || keyboardEvent.ctrlKey)
        ) {
          keyboardEvent.preventDefault?.();
          toggleSidebar();
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [toggleSidebar]);

    const state = open ? "expanded" : "collapsed";

    const contextValue = React.useMemo<SidebarContextProps>(
      () => ({
        state,
        open,
        setOpen,
        isMobile,
        openMobile,
        setOpenMobile,
        toggleSidebar,

        variant: "sidebar",
        collapsible: "offcanvas",
        side: "left",
      }),
      [state, open, setOpen, isMobile, openMobile, toggleSidebar],
    );

    return (
      <SidebarContext.Provider value={contextValue}>
        <TooltipProvider delayDuration={0}>
          <View
            ref={ref}
            className={cn("w-full flex-row web:min-h-svh", className)}
            {...props}
          >
            {children}
          </View>
        </TooltipProvider>
      </SidebarContext.Provider>
    );
  },
);
SidebarProvider.displayName = "SidebarProvider";
