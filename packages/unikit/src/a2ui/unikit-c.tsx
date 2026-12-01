import { spec } from "@a2ui/web_core";
import { z } from "zod";
import { Text, View } from "@unikit-bridge/ui/primitives";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../components/alert-dialog";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../components/breadcrumb";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "../components/context-menu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../components/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "../components/drawer";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/dropdown-menu";
import { EditorToolbar } from "../components/editor-toolbar";
import { Field, FieldDescription, FieldError, FieldLabel } from "../components/field";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../components/hover-card";
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarTrigger } from "../components/menubar";
import { cn } from "../lib/utils";
import {
  ActionSchema,
  ChildSchema,
  DynamicStringSchema,
  WeightSchema,
} from "./schemas";
import type { A2uiViewContext, UnikitA2uiComponent } from "./types";
import { createUnikitTierCParts } from "./unikit-c-parts";
import { child, children, text } from "./unikit-c-shared";

const action = () => ActionSchema.describe("REF:#/$defs/Action");

const menuItem = spec(
  z
    .object({
      label: DynamicStringSchema.describe("REF:#/$defs/DynamicString|The item text."),
      destructive: z.boolean().describe("Whether the item is a destructive action.").optional(),
    })
    .strict(),
  { closure: "additionalProperties" },
);

const fire = (context: A2uiViewContext, name = "action") => {
  void context.action(name)?.();
};

export function createUnikitTierCComponents(): UnikitA2uiComponent[] {
  return [
    {
      name: "AlertDialog",
      unikit: "alert-dialog",
      tier: "c",
      schema: spec(
        z
          .object({
            trigger: child("The ID of the component that opens the dialog."),
            title: text("The dialog heading."),
            description: text("The dialog body.").optional(),
            actionLabel: text("The confirm button text.").optional(),
            cancelLabel: text("The dismiss button text.").optional(),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <AlertDialog>
          <AlertDialogTrigger>{context.child("trigger")}</AlertDialogTrigger>
          <AlertDialogContent style={context.weightStyle()}>
            <AlertDialogHeader>
              <AlertDialogTitle>{context.text("title")}</AlertDialogTitle>
              {context.text("description") ? (
                <AlertDialogDescription>{context.text("description")}</AlertDialogDescription>
              ) : null}
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{context.text("cancelLabel") || "취소"}</AlertDialogCancel>
              <AlertDialogAction onPress={() => fire(context)}>{context.text("actionLabel") || "확인"}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ),
    },
    {
      name: "Breadcrumb",
      unikit: "breadcrumb",
      tier: "c",
      schema: spec(
        z
          .object({
            items: z
              .array(
                spec(
                  z
                    .object({
                      label: DynamicStringSchema.describe("REF:#/$defs/DynamicString|The crumb text."),
                      child: ChildSchema.describe(
                        "REF:#/$defs/Child|The ID of an optional component shown in place of the plain label.",
                      ).optional(),
                      current: z.boolean().describe("Whether this crumb is the current page.").optional(),
                    })
                    .strict(),
                  { closure: "additionalProperties" },
                ),
              )
              .min(1)
              .describe("The ordered trail of crumbs."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const items = (context.value("items") as Array<{ label: string; child?: unknown; current?: boolean }>) ?? [];
        return (
          <Breadcrumb style={context.weightStyle()}>
            <BreadcrumbList>
              {items.map((item, index) => (
                <View key={index} className="flex flex-row items-center gap-1.5">
                  {index > 0 ? <BreadcrumbSeparator /> : null}
                  <BreadcrumbItem>
                    {item.current ? (
                      <BreadcrumbPage>{item.label}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink>
                        <Text className="text-sm text-primary">{item.label}</Text>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </View>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        );
      },
    },
    {
      name: "ContextMenu",
      unikit: "context-menu",
      tier: "c",
      schema: spec(
        z
          .object({
            trigger: child("The ID of the component the menu attaches to."),
            items: z.array(menuItem).describe("The menu entries."),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const items = (context.value("items") as Array<{ label: string; destructive?: boolean }>) ?? [];
        return (
          <ContextMenu>
            <ContextMenuTrigger>{context.child("trigger")}</ContextMenuTrigger>
            <ContextMenuContent>
              {items.map((item, index) => (
                <ContextMenuItem
                  key={index}
                  variant={item.destructive ? "destructive" : "default"}
                  onSelect={() => fire(context)}
                >
                  <Text className={cn("text-sm", item.destructive ? "text-destructive" : "text-foreground")}>
                    {item.label}
                  </Text>
                </ContextMenuItem>
              ))}
            </ContextMenuContent>
          </ContextMenu>
        );
      },
    },
    {
      name: "Dialog",
      unikit: "dialog",
      tier: "c",
      schema: spec(
        z
          .object({
            trigger: child("The ID of the component that opens the dialog."),
            title: text("The dialog heading."),
            description: text("The dialog body.").optional(),
            children: children("The dialog content, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Dialog>
          <DialogTrigger>{context.child("trigger")}</DialogTrigger>
          <DialogContent className="sm:max-w-md" style={context.weightStyle()}>
            <DialogHeader>
              <DialogTitle>{context.text("title")}</DialogTitle>
              {context.text("description") ? (
                <DialogDescription>{context.text("description")}</DialogDescription>
              ) : null}
            </DialogHeader>
            {context.children("children")}
          </DialogContent>
        </Dialog>
      ),
    },
    {
      name: "Drawer",
      unikit: "drawer",
      tier: "c",
      schema: spec(
        z
          .object({
            trigger: child("The ID of the component that opens the drawer."),
            title: text("The drawer heading."),
            description: text("The drawer body.").optional(),
            children: children("The drawer content, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Drawer>
          <DrawerTrigger>{context.child("trigger")}</DrawerTrigger>
          <DrawerContent style={context.weightStyle()}>
            <DrawerHeader>
              <DrawerTitle>{context.text("title")}</DrawerTitle>
              {context.text("description") ? (
                <DrawerDescription>{context.text("description")}</DrawerDescription>
              ) : null}
            </DrawerHeader>
            {context.children("children")}
          </DrawerContent>
        </Drawer>
      ),
    },
    {
      name: "DropdownMenu",
      unikit: "dropdown-menu",
      tier: "c",
      schema: spec(
        z
          .object({
            trigger: child("The ID of the component that opens the menu."),
            items: z.array(menuItem).describe("The menu entries."),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const items = (context.value("items") as Array<{ label: string; destructive?: boolean }>) ?? [];
        return (
          <DropdownMenu>
            <DropdownMenuTrigger>{context.child("trigger")}</DropdownMenuTrigger>
            <DropdownMenuContent>
              {items.map((item, index) => (
                <DropdownMenuItem
                  key={index}
                  variant={item.destructive ? "destructive" : "default"}
                  onSelect={() => fire(context)}
                >
                  <Text className={cn("text-sm", item.destructive ? "text-destructive" : "text-foreground")}>
                    {item.label}
                  </Text>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
    {
      name: "EditorToolbar",
      unikit: "editor-toolbar",
      tier: "c",
      schema: spec(
        z
          .object({
            formats: z
              .array(z.string())
              .describe("The format identifiers the toolbar offers."),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <EditorToolbar
          formats={context.stringList("formats")}
          onCommand={() => fire(context)}
          style={context.weightStyle()}
        />
      ),
    },
    {
      name: "Field",
      unikit: "field",
      tier: "c",
      schema: spec(
        z
          .object({
            label: text("The field label."),
            description: text("The helper text under the control.").optional(),
            error: text("The error text that replaces the helper on failure.").optional(),
            children: children("The field control, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Field style={context.weightStyle()}>
          <FieldLabel>{context.text("label")}</FieldLabel>
          {context.children("children")}
          {context.text("error") ? (
            <FieldError>{context.text("error")}</FieldError>
          ) : context.text("description") ? (
            <FieldDescription>{context.text("description")}</FieldDescription>
          ) : null}
        </Field>
      ),
    },
    {
      name: "HoverCard",
      unikit: "hover-card",
      tier: "c",
      schema: spec(
        z
          .object({
            trigger: child("The ID of the component that reveals the card on hover."),
            children: children("The card content, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <HoverCard>
          <HoverCardTrigger>{context.child("trigger")}</HoverCardTrigger>
          <HoverCardContent style={context.weightStyle()}>{context.children("children")}</HoverCardContent>
        </HoverCard>
      ),
    },
    {
      name: "Menubar",
      unikit: "menubar",
      tier: "c",
      schema: spec(
        z
          .object({
            menus: z
              .array(
                spec(
                  z
                    .object({
                      label: DynamicStringSchema.describe("REF:#/$defs/DynamicString|The menu title."),
                      items: z.array(menuItem).describe("The entries under this menu."),
                    })
                    .strict(),
                  { closure: "additionalProperties" },
                ),
              )
              .min(1)
              .describe("The menubar menus."),
            action: action().optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => {
        const menus = (context.value("menus") as Array<{ label: string; items: Array<{ label: string; destructive?: boolean }> }>) ?? [];
        return (
          <Menubar style={context.weightStyle()}>
            {menus.map((menu) => (
              <MenubarMenu key={menu.label} value={menu.label}>
                <MenubarTrigger>
                  <Text className="text-sm text-foreground">{menu.label}</Text>
                </MenubarTrigger>
                <MenubarContent>
                  {menu.items.map((item, index) => (
                    <MenubarItem
                      key={index}
                      variant={item.destructive ? "destructive" : "default"}
                      onSelect={() => fire(context)}
                    >
                      <Text className={cn("text-sm", item.destructive ? "text-destructive" : "text-foreground")}>
                        {item.label}
                      </Text>
                    </MenubarItem>
                  ))}
                </MenubarContent>
              </MenubarMenu>
            ))}
          </Menubar>
        );
      },
    },
    ...createUnikitTierCParts(),
  ];
}
