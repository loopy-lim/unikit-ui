import * as React from "react";
import {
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
import { cva, type VariantProps } from "class-variance-authority";
import { Skeleton } from "../skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip";
import { cn } from "../../lib/utils";
import { serializableChildren, useSidebar } from "./context";
import { SidebarRowVisible } from "./group";

export const sidebarMenuButtonVariants = cva(

  "flex flex-row w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm web:hover:bg-accent active:bg-accent web:hover:text-accent-foreground active:text-accent-foreground web:focus-visible:ring-2 web:focus-visible:ring-ring disabled:opacity-50 disabled:web:pointer-events-none",
  {
    variants: {
      variant: {
        default: "",

        outline: "border border-border bg-background web:hover:border-accent",
      },
      size: {
        default: "h-8 text-sm",
        sm: "h-7 text-xs",
        lg: "h-12 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type SidebarMenuButtonProps = PressableProps & {
  isActive?: boolean;

  tooltip?: string | React.ComponentProps<typeof TooltipContent>;

  asChild?: boolean;
} & VariantProps<typeof sidebarMenuButtonVariants>;

export const SidebarMenuButton = React.forwardRef<
  BridgePressableRef,
  SidebarMenuButtonProps
>(
  (
    {
      isActive = false,
      variant = "default",
      size = "default",
      tooltip,
      asChild = false,
      className,
      children,
      onPress,
      ...props
    },
    ref,
  ) => {
    const { state, collapsible, isMobile } = useSidebar();
    const iconCollapsed = state === "collapsed" && collapsible === "icon";

    const classes = cn(
      sidebarMenuButtonVariants({ variant, size }),
      isActive && "bg-accent font-medium",
      iconCollapsed && "size-8 p-2",
      className,
    );
    const content = serializableChildren(
      children,
      cn(

        "font-sans text-sm truncate web:hover:text-accent-foreground active:text-accent-foreground",
        isActive ? "text-accent-foreground" : "text-foreground",
      ),
    );

    if (asChild) {
      const button = (
        <Slot
          ref={ref}
          accessibilityRole="button"
          className={classes}
          onPress={onPress}
          {...props}
        >
          {children}
        </Slot>
      );

      if (!tooltip || !iconCollapsed || isMobile) {
        return button;
      }
      const tooltipOptions =
        typeof tooltip === "string" ? { children: tooltip } : tooltip;
      return (
        <Tooltip>
          {
                                            }
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent side="right" align="center" {...tooltipOptions} />
        </Tooltip>
      );
    }

    if (!tooltip || !iconCollapsed || isMobile) {
      return (
        <Pressable
          ref={ref}
          accessibilityRole="button"
          className={classes}
          onPress={onPress}
          {...props}
        >
          {content}
        </Pressable>
      );
    }

    const tooltipOptions =
      typeof tooltip === "string" ? { children: tooltip } : tooltip;

    return (
      <Tooltip>
        <TooltipTrigger
          ref={ref}
          accessibilityRole="button"
          className={classes}
          onPress={onPress}
          {...props}
        >
          {content}
        </TooltipTrigger>
        <TooltipContent side="right" align="center" {...tooltipOptions} />
      </Tooltip>
    );
  },
);
SidebarMenuButton.displayName = "SidebarMenuButton";

export type SidebarMenuActionProps = PressableProps & {

  showOnHover?: boolean;

  asChild?: boolean;
};

export const SidebarMenuAction = React.forwardRef<
  BridgePressableRef,
  SidebarMenuActionProps
>(
  (
    { className, children, onPress, showOnHover = false, asChild = false, ...props },
    ref,
  ) => {
    const { state, collapsible } = useSidebar();
    const iconCollapsed = state === "collapsed" && collapsible === "icon";
    const rowVisible = React.useContext(SidebarRowVisible);
    if (iconCollapsed) return null;
    const classes = cn(
      "absolute top-1.5 right-1 aspect-square w-5 items-center justify-center rounded-md p-0",
      "web:focus-visible:ring-2 web:focus-visible:ring-ring active:bg-accent",
      showOnHover && !rowVisible && "web:pointer-fine:opacity-0 web:focus-visible:opacity-100",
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
  },
);
SidebarMenuAction.displayName = "SidebarMenuAction";

export type SidebarMenuBadgeProps = ViewProps;

export const SidebarMenuBadge = React.forwardRef<
  BridgeViewRef,
  SidebarMenuBadgeProps
>(({ className, children, ...props }, ref) => {
  const { state, collapsible } = useSidebar();
  const iconCollapsed = state === "collapsed" && collapsible === "icon";
  if (iconCollapsed) return null;
  return (
    <View
      ref={ref}
      className={cn(
        "absolute top-1.5 right-1 h-5 min-w-5 flex-row items-center justify-center rounded-md px-1",
        "web:select-none web:tabular-nums",
        className,
      )}
      {...props}
    >
      {serializableChildren(children, "font-sans text-xs font-medium text-foreground")}
    </View>
  );
});
SidebarMenuBadge.displayName = "SidebarMenuBadge";

export type SidebarMenuSkeletonProps = ViewProps & {
  showIcon?: boolean;
};

export const SidebarMenuSkeleton = React.forwardRef<
  BridgeViewRef,
  SidebarMenuSkeletonProps
>(({ className, showIcon = false, ...props }, ref) => {

  const width = React.useMemo(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`;
  }, []);
  return (
    <View
      ref={ref}
      className={cn("h-8 flex-row items-center gap-2 rounded-md px-2", className)}
      {...props}
    >
      {showIcon && <Skeleton className="size-4 rounded-md" />}
      <Skeleton className="h-4 flex-1 rounded-md" style={{ maxWidth: width }} />
    </View>
  );
});
SidebarMenuSkeleton.displayName = "SidebarMenuSkeleton";

export type SidebarMenuSubProps = ViewProps;

export const SidebarMenuSub = React.forwardRef<BridgeViewRef, SidebarMenuSubProps>(
  ({ className, ...props }, ref) => {
    const { state, collapsible } = useSidebar();
    const iconCollapsed = state === "collapsed" && collapsible === "icon";
    if (iconCollapsed) return null;
    return (
      <View
        ref={ref}
        accessibilityRole="list"
        className={cn(
          "mx-3.5 min-w-0 flex-col gap-1 border-l border-border px-2.5 py-0.5",
          className,
        )}
        {...props}
      />
    );
  },
);
SidebarMenuSub.displayName = "SidebarMenuSub";

export type SidebarMenuSubItemProps = ViewProps;

export const SidebarMenuSubItem = React.forwardRef<
  BridgeViewRef,
  SidebarMenuSubItemProps
>(({ className, ...props }, ref) => (
  <View
    ref={ref}
    accessibilityRole="listitem"
    className={cn("relative", className)}
    {...props}
  />
));
SidebarMenuSubItem.displayName = "SidebarMenuSubItem";

export type SidebarMenuSubButtonProps = PressableProps & {
  size?: "sm" | "md";
  isActive?: boolean;

  asChild?: boolean;
};

export const SidebarMenuSubButton = React.forwardRef<
  BridgePressableRef,
  SidebarMenuSubButtonProps
>(
  (
    { size = "md", isActive = false, asChild = false, className, children, onPress, ...props },
    ref,
  ) => {
    const { state, collapsible } = useSidebar();
    const iconCollapsed = state === "collapsed" && collapsible === "icon";
    if (iconCollapsed) return null;
    const classes = cn(

      "h-7 min-w-0 w-full flex-row items-center gap-2 overflow-hidden rounded-md px-2 web:hover:bg-accent active:bg-accent web:hover:text-accent-foreground active:text-accent-foreground",
      isActive && "bg-accent",
      className,
    );
    const textClasses = cn(
      "font-sans truncate web:hover:text-accent-foreground active:text-accent-foreground",
      size === "sm" ? "text-xs" : "text-sm",
      isActive ? "text-accent-foreground" : "text-foreground",
    );
    if (asChild) {

      return (
        <Slot
          ref={ref}

          accessibilityRole="link"
          className={cn(classes, textClasses)}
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

        accessibilityRole="link"
        className={classes}
        onPress={onPress}
        {...props}
      >
        {serializableChildren(children, textClasses)}
      </Pressable>
    );
  },
);
SidebarMenuSubButton.displayName = "SidebarMenuSubButton";
