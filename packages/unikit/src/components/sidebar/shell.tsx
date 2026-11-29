import * as React from "react";
import {
  PanelLeftIcon,
  Pressable,
  ScrollView,
  View,
  type BridgePressableRef,
  type BridgeViewRef,
  type PressableProps,
  type TextInputProps,
  type ViewProps,
  type ScrollViewProps,
  type BridgeScrollViewRef,
  type BridgeTextInputRef,
} from "@unikit-bridge/ui/primitives";
import { Button } from "../button";
import { Input } from "../input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "../sheet";
import { Separator } from "../separator";
import { cn } from "../../lib/utils";
import {
  SidebarContext,
  SIDEBAR_WIDTH,
  SIDEBAR_WIDTH_ICON,
  SIDEBAR_WIDTH_ICON_PADDED,
  SIDEBAR_WIDTH_MOBILE,
  useSidebar,
  type SidebarContextProps,
} from "./context";

export type SidebarProps = ViewProps & {
  side?: "left" | "right";
  variant?: "sidebar" | "floating" | "inset";
  collapsible?: "offcanvas" | "icon" | "none";
};

export const Sidebar = React.forwardRef<BridgeViewRef, SidebarProps>(
  (
    {
      side = "left",
      variant = "sidebar",
      collapsible = "offcanvas",
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const sidebar = useSidebar();
    const { isMobile, state, openMobile, setOpenMobile } = sidebar;

    const collapsed = state === "collapsed";
    const iconCollapsed = collapsed && collapsible === "icon";

    const contextValue = React.useMemo<SidebarContextProps>(
      () => ({ ...sidebar, variant, collapsible, side }),
      [sidebar, variant, collapsible, side],
    );

    if (collapsible === "none") {
      return (
        <SidebarContext.Provider value={contextValue}>
          <View
            ref={ref}
            className={cn(

              "web:sticky web:top-0 web:h-svh flex-col bg-background text-foreground",
              SIDEBAR_WIDTH,
              className,
            )}
            {...props}
          >
            {children}
          </View>
        </SidebarContext.Provider>
      );
    }

    if (isMobile) {
      return (
        <SidebarContext.Provider value={contextValue}>
          <Sheet open={openMobile} onOpenChange={setOpenMobile}>
            <SheetContent
              side={side}
              showCloseButton={false}
              className={cn(
                "gap-0 bg-background p-0 text-foreground",
                SIDEBAR_WIDTH_MOBILE,
                className,
              )}
            >

              <SheetHeader className="absolute inset-0 gap-0 p-0 opacity-0">
                <SheetTitle>Sidebar</SheetTitle>
                <SheetDescription>
                  모바일 사이드바를 표시합니다.
                </SheetDescription>
              </SheetHeader>
              <View className="h-full w-full flex-col">{children}</View>
            </SheetContent>
          </Sheet>
        </SidebarContext.Provider>
      );
    }

    const widthClass = collapsed
      ? collapsible === "icon"
        ? variant === "sidebar"
          ? SIDEBAR_WIDTH_ICON
          : SIDEBAR_WIDTH_ICON_PADDED
        : "w-0"
      : SIDEBAR_WIDTH;

    const inner = (
      <View className="h-full w-full flex-col bg-background text-foreground">
        {children}
      </View>
    );

    return (
      <SidebarContext.Provider value={contextValue}>
        <View
          ref={ref}
          className={cn(

            "relative web:sticky web:top-0 web:h-svh overflow-hidden",
            widthClass,
            variant === "sidebar" &&
              !collapsed &&
              (side === "left" ? "border-r" : "border-l"),
            variant === "floating" || variant === "inset" ? "p-2" : "",
            className,
          )}
          {...props}
        >
          {variant === "floating" ? (
            <View className="h-full w-full flex-col rounded-lg border bg-background text-foreground shadow-sm">
              {children}
            </View>
          ) : (
            inner
          )}
        </View>
      </SidebarContext.Provider>
    );
  },
);
Sidebar.displayName = "Sidebar";

export type SidebarTriggerProps = PressableProps;

export const SidebarTrigger = React.forwardRef<
  BridgePressableRef,
  SidebarTriggerProps
>(({ className, onPress, ...props }, ref) => {
  const { toggleSidebar } = useSidebar();
  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      accessibilityLabel="Toggle Sidebar"
      className={cn("size-7", className)}
      onPress={() => {
        onPress?.();
        toggleSidebar();
      }}
      {...props}
    >
      <PanelLeftIcon className="size-4" />
    </Button>
  );
});
SidebarTrigger.displayName = "SidebarTrigger";

export type SidebarRailProps = PressableProps;

export const SidebarRail = React.forwardRef<BridgePressableRef, SidebarRailProps>(
  ({ className, onPress, ...props }, ref) => {
    const { toggleSidebar, isMobile, side } = useSidebar();

    if (isMobile) return null;
    return (
      <Pressable
        ref={ref}
        accessibilityLabel="Toggle Sidebar"
        onPress={() => {
          onPress?.();
          toggleSidebar();
        }}
        className={cn(

          "absolute inset-y-0 z-20 w-4 -translate-x-1/2",
          side === "left" ? "-right-4" : "left-0",
          className,
        )}
        {...props}
      />
    );
  },
);
SidebarRail.displayName = "SidebarRail";

export type SidebarInsetProps = ViewProps;

export const SidebarInset = React.forwardRef<BridgeViewRef, SidebarInsetProps>(
  ({ className, ...props }, ref) => {

    const { variant, state } = useSidebar();
    const inset = variant === "inset";
    return (
      <View
        ref={ref}
        className={cn(
          "relative flex w-full flex-1 flex-col bg-background",
          inset && "m-2 ml-0 rounded-xl shadow-sm",
          inset && state === "collapsed" && "ml-2",
          className,
        )}
        {...props}
      />
    );
  },
);
SidebarInset.displayName = "SidebarInset";

export type SidebarInputProps = TextInputProps;

export const SidebarInput = React.forwardRef<BridgeTextInputRef, SidebarInputProps>(
  ({ className, ...props }, ref) => (
    <Input
      ref={ref}
      className={cn("h-8 w-full bg-background shadow-none", className)}
      {...props}
    />
  ),
);
SidebarInput.displayName = "SidebarInput";

export type SidebarHeaderProps = ViewProps;

export const SidebarHeader = React.forwardRef<BridgeViewRef, SidebarHeaderProps>(
  ({ className, ...props }, ref) => (
    <View ref={ref} className={cn("flex-col gap-2 p-2", className)} {...props} />
  ),
);
SidebarHeader.displayName = "SidebarHeader";

export type SidebarFooterProps = ViewProps;

export const SidebarFooter = React.forwardRef<BridgeViewRef, SidebarFooterProps>(
  ({ className, ...props }, ref) => (
    <View ref={ref} className={cn("flex-col gap-2 p-2", className)} {...props} />
  ),
);
SidebarFooter.displayName = "SidebarFooter";

export type SidebarSeparatorProps = ViewProps;

export const SidebarSeparator = React.forwardRef<BridgeViewRef, SidebarSeparatorProps>(
  ({ className, ...props }, ref) => (
    <Separator
      ref={ref}
      className={cn("mx-2 w-auto bg-border", className)}
      {...props}
    />
  ),
);
SidebarSeparator.displayName = "SidebarSeparator";

export type SidebarContentProps = ScrollViewProps;

export const SidebarContent = React.forwardRef<
  BridgeScrollViewRef,
  SidebarContentProps
>(({ className, ...props }, ref) => {
  const { state, collapsible } = useSidebar();
  const iconCollapsed = state === "collapsed" && collapsible === "icon";
  return (
    <ScrollView
      ref={ref}
      contentContainerClassName="flex-col gap-2"
      className={cn(
        "min-h-0 flex-1",
        iconCollapsed && "overflow-hidden",
        className,
      )}
      {...props}
    />
  );
});
SidebarContent.displayName = "SidebarContent";
