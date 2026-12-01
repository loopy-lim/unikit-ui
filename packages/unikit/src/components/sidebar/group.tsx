import * as React from "react";
import {
  Platform,
  Pressable,
  Slot,
  Text,
  View,
  type BridgePressableRef,
  type BridgeTextRef,
  type BridgeViewRef,
  type PressableProps,
  type TextProps,
  type ViewProps,
} from "@unikit-bridge/ui/primitives";
import { cn } from "../../lib/utils";
import { serializableChildren, useSidebar } from "./context";

export type SidebarGroupProps = ViewProps;

export const SidebarGroup = React.forwardRef<BridgeViewRef, SidebarGroupProps>(
  ({ className, ...props }, ref) => (
    <View
      ref={ref}
      className={cn("relative w-full min-w-0 flex-col p-2", className)}
      {...props}
    />
  ),
);
SidebarGroup.displayName = "SidebarGroup";

export type SidebarGroupLabelProps = TextProps & {

  asChild?: boolean;
};

export const SidebarGroupLabel = React.forwardRef<
  BridgeTextRef,
  SidebarGroupLabelProps
>(({ asChild = false, className, children, ...props }, ref) => {
  const { state, collapsible } = useSidebar();
  const iconCollapsed = state === "collapsed" && collapsible === "icon";
  const layoutClasses = cn(
    "h-8 shrink-0 flex-row items-center rounded-md px-2",
    "web:focus-visible:ring-2 web:focus-visible:ring-ring",
    iconCollapsed && "-mt-8 opacity-0",
    className,
  );
  if (asChild) {

    return (
      <Slot
        ref={ref}
        className={cn(
          layoutClasses,
          "font-sans text-xs font-medium text-foreground/70",
        )}
        {...props}
      >
        {children}
      </Slot>
    );
  }
  return (
    <View className={layoutClasses}>
      <Text
        ref={ref}
        className="font-sans text-xs font-medium text-foreground/70"
        {...props}
      >
        {children}
      </Text>
    </View>
  );
});
SidebarGroupLabel.displayName = "SidebarGroupLabel";

export type SidebarGroupActionProps = PressableProps & {

  asChild?: boolean;
};

export const SidebarGroupAction = React.forwardRef<
  BridgePressableRef,
  SidebarGroupActionProps
>(({ asChild = false, className, children, onPress, ...props }, ref) => {
  const { state, collapsible } = useSidebar();
  const iconCollapsed = state === "collapsed" && collapsible === "icon";

  if (iconCollapsed) return null;
  const classes = cn(
    "absolute top-3.5 right-3 aspect-square w-5 items-center justify-center rounded-md p-0",
    "web:focus-visible:ring-2 web:focus-visible:ring-ring active:bg-accent",
    className,
  );
  if (asChild) {
    return (
      <Slot
        ref={ref}
        accessibilityRole="button"

        hitSlop={8}
        className={classes}
        onPress={onPress}
        {...props}
      >
        {children}
      </Slot>
    );
  }
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"

      hitSlop={8}
      className={classes}
      onPress={onPress}
      {...props}
    >
      {serializableChildren(
        children,
        "font-sans text-sm text-foreground active:text-accent-foreground",
      )}
    </Pressable>
  );
});
SidebarGroupAction.displayName = "SidebarGroupAction";

export type SidebarGroupContentProps = ViewProps;

export const SidebarGroupContent = React.forwardRef<
  BridgeViewRef,
  SidebarGroupContentProps
>(({ className, ...props }, ref) => (
  <View ref={ref} className={cn("w-full", className)} {...props} />
));
SidebarGroupContent.displayName = "SidebarGroupContent";

export type SidebarMenuProps = ViewProps;

export const SidebarMenu = React.forwardRef<BridgeViewRef, SidebarMenuProps>(
  ({ className, ...props }, ref) => (
    <View
      ref={ref}
      accessibilityRole="list"
      className={cn("w-full min-w-0 flex-col gap-1", className)}
      {...props}
    />
  ),
);
SidebarMenu.displayName = "SidebarMenu";

export const SidebarRowVisible = React.createContext(true);

export type SidebarMenuItemProps = ViewProps;

export const SidebarMenuItem = React.forwardRef<BridgeViewRef, SidebarMenuItemProps>(
  ({ className, onHoverIn, onHoverOut, ...props }, ref) => {
    const [hovered, setHovered] = React.useState(false);
    const [focused, setFocused] = React.useState(false);
    const focusHandlers = Platform.OS === "web"
      ? { onFocus: () => setFocused(true), onBlur: () => setFocused(false) }
      : {};
    return (
      <SidebarRowVisible.Provider value={hovered || focused}>
        <View
          ref={ref}
          accessibilityRole="listitem"
          className={cn("relative", className)}
          onHoverIn={() => { setHovered(true); onHoverIn?.(); }}
          onHoverOut={() => { setHovered(false); onHoverOut?.(); }}
          {...focusHandlers}
          {...props}
        />
      </SidebarRowVisible.Provider>
    );
  },
);
SidebarMenuItem.displayName = "SidebarMenuItem";

