import { useEffect, useRef } from "react";
import { ResolvedBinding, spec, type ComponentNode } from "@a2ui/web_core";
import { z } from "zod";
import { Text, View } from "@unikit-bridge/ui/primitives";

import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "../components/message-scroller";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "../components/navigation-menu";
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "../components/popover";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "../components/resizable";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "../components/sheet";
import { Sidebar, SidebarContent, SidebarInset, SidebarProvider, SidebarTrigger } from "../components/sidebar";
import { Toaster, toast } from "../components/sonner";
import { Tooltip, TooltipContent, TooltipTrigger, tooltipContentTextVariants } from "../components/tooltip";
import {
  ChildSchema,
  DynamicBooleanSchema,
  DynamicStringSchema,
  WeightSchema,
} from "./schemas";
import type { UnikitA2uiComponent } from "./types";
import { child, children, text } from "./unikit-c-shared";

export function createUnikitTierCParts(): UnikitA2uiComponent[] {
  return [
    {
      name: "MessageScroller",
      unikit: "message-scroller",
      tier: "c",
      schema: spec(
        z
          .object({
            children: children("The messages, referred to by ID."),
            autoScroll: DynamicBooleanSchema.describe(
              "REF:#/$defs/DynamicBoolean|Whether new content scrolls into view.",
            )
              .optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <MessageScrollerProvider>
          <MessageScroller style={context.weightStyle()}>
            <MessageScrollerViewport>
              <MessageScrollerContent>{context.children("children")}</MessageScrollerContent>
            </MessageScrollerViewport>
          </MessageScroller>
        </MessageScrollerProvider>
      ),
    },
    {
      name: "NavigationMenu",
      unikit: "navigation-menu",
      tier: "c",
      schema: spec(
        z
          .object({
            items: z
              .array(
                spec(
                  z
                    .object({
                      label: DynamicStringSchema.describe("REF:#/$defs/DynamicString|The nav entry text."),
                      child: ChildSchema.describe(
                        "REF:#/$defs/Child|The ID of the panel shown when the entry opens.",
                      ).optional(),
                    })
                    .strict(),
                  { closure: "additionalProperties" },
                ),
              )
              .min(1)
              .describe("The navigation entries."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const items = context.value<Array<{
          label: string | ResolvedBinding<string>;
          child?: ComponentNode<UnikitA2uiComponent>;
        }>>("items", []);
        return (
          <NavigationMenu style={context.weightStyle()}>
            <NavigationMenuList>
              {items.map(({ label, child }, index) => (
                <NavigationMenuItem key={child?.id ?? index}>
                  <NavigationMenuTrigger>
                    <Text className="text-sm text-foreground">
                      {label instanceof ResolvedBinding ? label.value : label}
                    </Text>
                  </NavigationMenuTrigger>
                  {child ? (
                    <NavigationMenuContent>{context.render(child)}</NavigationMenuContent>
                  ) : null}
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        );
      },
    },
    {
      name: "Popover",
      unikit: "popover",
      tier: "c",
      schema: spec(
        z
          .object({
            trigger: child("The ID of the component that toggles the popover."),
            title: text("The popover heading.").optional(),
            description: text("The popover body.").optional(),
            children: children("Extra popover content, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Popover>
          <PopoverTrigger>{context.child("trigger")}</PopoverTrigger>
          <PopoverContent style={context.weightStyle()}>
            {context.text("title") || context.text("description") ? (
              <PopoverHeader>
                {context.text("title") ? <PopoverTitle>{context.text("title")}</PopoverTitle> : null}
                {context.text("description") ? (
                  <PopoverDescription>{context.text("description")}</PopoverDescription>
                ) : null}
              </PopoverHeader>
            ) : null}
            {context.children("children")}
          </PopoverContent>
        </Popover>
      ),
    },
    {
      name: "Resizable",
      unikit: "resizable",
      tier: "c",
      schema: spec(
        z
          .object({
            direction: z
              .enum(["horizontal", "vertical"])
              .default("horizontal")
              .describe("The axis the panels divide along.")
              .optional(),
            children: children("Exactly two panels, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const panels = context.childNodes("children");
        return (
          <ResizablePanelGroup
            direction={context.value("direction") === "vertical" ? "vertical" : "horizontal"}
            style={context.weightStyle()}
          >
            <ResizablePanel defaultSize={50}>{context.render(panels[0])}</ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={50}>{context.render(panels[1])}</ResizablePanel>
          </ResizablePanelGroup>
        );
      },
    },
    {
      name: "Sheet",
      unikit: "sheet",
      tier: "c",
      schema: spec(
        z
          .object({
            trigger: child("The ID of the component that opens the sheet."),
            side: z
              .enum(["top", "right", "bottom", "left"])
              .default("right")
              .describe("The edge the sheet slides from.")
              .optional(),
            title: text("The sheet heading."),
            description: text("The sheet body.").optional(),
            children: children("The sheet content, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Sheet>
          <SheetTrigger>{context.child("trigger")}</SheetTrigger>
          <SheetContent
            side={(context.value("side") as "top" | "right" | "bottom" | "left") ?? "right"}
            style={context.weightStyle()}
          >
            <SheetHeader>
              <SheetTitle>{context.text("title")}</SheetTitle>
              {context.text("description") ? (
                <SheetDescription>{context.text("description")}</SheetDescription>
              ) : null}
            </SheetHeader>
            {context.children("children")}
          </SheetContent>
        </Sheet>
      ),
    },
    {
      name: "Sidebar",
      unikit: "sidebar",
      tier: "c",
      schema: spec(
        z
          .object({
            children: children("The sidebar sections, referred to by ID."),
            content: child("The ID of the main content shown beside the sidebar."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <SidebarProvider>
          <Sidebar style={context.weightStyle()}>
            <SidebarContent>{context.children("children")}</SidebarContent>
          </Sidebar>
          <SidebarInset>
            <View className="flex flex-row items-center gap-2 border-b border-border px-4 py-2">
              <SidebarTrigger />
            </View>
            {context.child("content")}
          </SidebarInset>
        </SidebarProvider>
      ),
    },
    {
      name: "Sonner",
      unikit: "sonner",
      tier: "c",
      schema: spec(
        z
          .object({
            title: text("The toast title."),
            description: text("The toast body.").optional(),
            variant: z
              .enum(["default", "success", "error", "warning", "info"])
              .default("default")
              .describe("The toast tone.")
              .optional(),
            position: z
              .enum(["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"])
              .default("bottom-right")
              .describe("Where the toast appears.")
              .optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const title = context.text("title");
        const description = context.text("description");
        const variant = (context.value("variant") as "default" | "success" | "error" | "warning" | "info") ?? "default";
        const signature = `${title}\n${description}`;
        const shown = useRef<string | null>(null);
        useEffect(() => {
          if (!title || shown.current === signature) return;
          shown.current = signature;
          if (variant === "success") {
            toast.success(title, { description: description || undefined });
          } else if (variant === "error") {
            toast.error(title, { description: description || undefined });
          } else if (variant === "warning") {
            toast.warning(title, { description: description || undefined });
          } else if (variant === "info") {
            toast.info(title, { description: description || undefined });
          } else {
            toast(title, { description: description || undefined });
          }
        }, [title, description, variant, signature]);
        return (
          <Toaster
            position={
              (context.value("position") as
                | "top-left"
                | "top-center"
                | "top-right"
                | "bottom-left"
                | "bottom-center"
                | "bottom-right") ?? "bottom-right"
            }
          />
        );
      },
    },
    {
      name: "Tooltip",
      unikit: "tooltip",
      tier: "c",
      schema: spec(
        z
          .object({
            trigger: child("The ID of the component the tooltip attaches to."),
            label: text("The tooltip text."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Tooltip>
          <TooltipTrigger>{context.child("trigger")}</TooltipTrigger>
          <TooltipContent style={context.weightStyle()}>
            <Text className={tooltipContentTextVariants()}>{context.text("label")}</Text>
          </TooltipContent>
        </Tooltip>
      ),
    },
  ];
}
