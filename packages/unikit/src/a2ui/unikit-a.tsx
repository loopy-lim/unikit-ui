import { spec } from "@a2ui/web_core";
import { z } from "zod";
import { Image, Text, View } from "@unikit-bridge/ui/primitives";

import { Alert, AlertDescription, AlertTitle } from "../components/alert";
import { AspectRatio } from "../components/aspect-ratio";
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "../components/attachment";
import { Avatar, AvatarFallback, AvatarImage } from "../components/avatar";
import { Badge } from "../components/badge";
import { Bubble, BubbleContent, BubbleGroup } from "../components/bubble";
import { DirectionProvider } from "../components/direction";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "../components/empty";
import { Item, ItemContent, ItemDescription, ItemTitle } from "../components/item";
import { Kbd } from "../components/kbd";
import { Label } from "../components/label";
import { Marker, MarkerContent } from "../components/marker";
import { Message, MessageContent } from "../components/message";
import {
  ChildSchema,
  WeightSchema,
} from "./schemas";
import type { UnikitA2uiComponent } from "./types";
import { createUnikitTierAParts } from "./unikit-a-parts";
import { children, text } from "./unikit-a-shared";

const child = (description: string) => ChildSchema.describe(`REF:#/$defs/Child|${description}`);

export function createUnikitTierAComponents(): UnikitA2uiComponent[] {
  return [
    {
      name: "Alert",
      unikit: "alert",
      tier: "a",
      schema: spec(
        z
          .object({
            variant: z
              .enum(["default", "destructive"])
              .default("default")
              .describe("The visual style of the alert.")
              .optional(),
            title: text("The title of the alert."),
            description: text("The body message of the alert.").optional(),
            children: children("Optional content rendered below the description, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Alert
          variant={context.value("variant") === "destructive" ? "destructive" : "default"}
          style={context.weightStyle()}
        >
          <AlertTitle>{context.text("title")}</AlertTitle>
          {context.text("description") ? (
            <AlertDescription>{context.text("description")}</AlertDescription>
          ) : null}
          {context.children("children")}
        </Alert>
      ),
    },
    {
      name: "AspectRatio",
      unikit: "aspect-ratio",
      tier: "a",
      schema: spec(
        z
          .object({
            ratio: z.number().positive().default(1).describe("The aspect ratio as width / height."),
            child: child("The ID of the single child component."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <AspectRatio ratio={context.number("ratio", 1)} style={context.weightStyle()}>
          {context.child("child")}
        </AspectRatio>
      ),
    },
    {
      name: "Attachment",
      unikit: "attachment",
      tier: "a",
      schema: spec(
        z
          .object({
            url: text("The URL of the attached media."),
            title: text("The name of the attachment.").optional(),
            description: text("Additional details about the attachment.").optional(),
            state: z
              .enum(["idle", "uploading", "processing", "error"])
              .default("idle")
              .describe("The upload state the attachment renders.")
              .optional(),
            children: children("Optional actions rendered with the attachment, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Attachment
          state={context.value("state") === undefined ? undefined : (context.value("state") as "idle" | "uploading" | "processing" | "error")}
          style={context.weightStyle()}
        >
          {context.text("url") ? (
            <AttachmentMedia variant="icon">
              <Image source={{ uri: context.text("url") }} className="size-8 rounded-md" />
            </AttachmentMedia>
          ) : null}
          <AttachmentContent>
            {context.text("title") ? <AttachmentTitle>{context.text("title")}</AttachmentTitle> : null}
            {context.text("description") ? (
              <AttachmentDescription>{context.text("description")}</AttachmentDescription>
            ) : null}
          </AttachmentContent>
          {context.children("children")}
        </Attachment>
      ),
    },
    {
      name: "Avatar",
      unikit: "avatar",
      tier: "a",
      schema: spec(
        z
          .object({
            url: text("The URL of the avatar image.").optional(),
            fallback: text("Initials shown when the image fails or is absent.").optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Avatar style={context.weightStyle()}>
          {context.text("url") ? <AvatarImage source={{ uri: context.text("url") }} /> : null}
          <AvatarFallback>
            <Text className="text-xs text-muted-foreground">{context.text("fallback")}</Text>
          </AvatarFallback>
        </Avatar>
      ),
    },
    {
      name: "Badge",
      unikit: "badge",
      tier: "a",
      schema: spec(
        z
          .object({
            label: text("The badge text."),
            variant: z
              .enum(["default", "secondary", "destructive", "outline"])
              .default("default")
              .describe("The visual style of the badge.")
              .optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Badge
          variant={(context.value("variant") as "default" | "secondary" | "destructive" | "outline") ?? "default"}
          style={context.weightStyle()}
        >
          {context.text("label")}
        </Badge>
      ),
    },
    {
      name: "Bubble",
      unikit: "bubble",
      tier: "a",
      schema: spec(
        z
          .object({
            variant: z
              .enum(["default", "secondary", "muted", "tinted", "outline", "ghost", "destructive"])
              .default("default")
              .describe("The visual style of the bubble.")
              .optional(),
            align: z
              .enum(["start", "end"])
              .default("start")
              .describe("Which side of the conversation the bubble sits on.")
              .optional(),
            children: children("The bubble content, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <BubbleGroup>
          <Bubble
            variant={(context.value("variant") as "default" | "secondary" | "muted" | "tinted" | "outline" | "ghost" | "destructive") ?? "default"}
            align={context.value("align") === "end" ? "end" : "start"}
            style={context.weightStyle()}
          >
            <BubbleContent>{context.childrenText("children")}</BubbleContent>
          </Bubble>
        </BubbleGroup>
      ),
    },
    {
      name: "Direction",
      unikit: "direction",
      tier: "a",
      schema: spec(
        z
          .object({
            dir: z.enum(["ltr", "rtl"]).default("ltr").describe("The text direction for the subtree."),
            children: children("The content the direction applies to, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <DirectionProvider dir={context.value("dir") === "rtl" ? "rtl" : "ltr"}>
          <View style={context.weightStyle()}>{context.children("children")}</View>
        </DirectionProvider>
      ),
    },
    {
      name: "Empty",
      unikit: "empty",
      tier: "a",
      schema: spec(
        z
          .object({
            title: text("The heading of the empty state."),
            description: text("The explanation of the empty state.").optional(),
            children: children("Optional extra content, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Empty style={context.weightStyle()}>
          <EmptyHeader>
            <EmptyTitle>{context.text("title")}</EmptyTitle>
            {context.text("description") ? (
              <EmptyDescription>{context.text("description")}</EmptyDescription>
            ) : null}
          </EmptyHeader>
          <EmptyContent>{context.children("children")}</EmptyContent>
        </Empty>
      ),
    },
    {
      name: "Item",
      unikit: "item",
      tier: "a",
      schema: spec(
        z
          .object({
            title: text("The primary label of the item.").optional(),
            description: text("The supporting detail of the item.").optional(),
            variant: z
              .enum(["default", "outline", "muted"])
              .default("default")
              .describe("The visual style of the item row.")
              .optional(),
            children: children("Optional trailing content, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Item
          variant={(context.value("variant") as "default" | "outline" | "muted") ?? "default"}
          style={context.weightStyle()}
        >
          <ItemContent>
            {context.text("title") ? <ItemTitle>{context.text("title")}</ItemTitle> : null}
            {context.text("description") ? (
              <ItemDescription>{context.text("description")}</ItemDescription>
            ) : null}
          </ItemContent>
          {context.children("children")}
        </Item>
      ),
    },
    {
      name: "Kbd",
      unikit: "kbd",
      tier: "a",
      schema: spec(
        z
          .object({
            label: text("The key or combination to display."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Kbd style={context.weightStyle()}>
          <Text className="text-xs text-muted-foreground">{context.text("label")}</Text>
        </Kbd>
      ),
    },
    {
      name: "Label",
      unikit: "label",
      tier: "a",
      schema: spec(
        z
          .object({
            text: text("The label text."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Label style={context.weightStyle()}>{context.text("text")}</Label>
      ),
    },
    {
      name: "Marker",
      unikit: "marker",
      tier: "a",
      schema: spec(
        z
          .object({
            content: text("The marker text, such as a timestamp."),
            variant: z
              .enum(["default", "separator", "border"])
              .default("default")
              .describe("The visual treatment of the marker row.")
              .optional(),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Marker
          variant={(context.value("variant") as "default" | "separator" | "border") ?? "default"}
          style={context.weightStyle()}
        >
          <MarkerContent>{context.text("content")}</MarkerContent>
        </Marker>
      ),
    },
    {
      name: "Message",
      unikit: "message",
      tier: "a",
      schema: spec(
        z
          .object({
            align: z
              .enum(["start", "end"])
              .default("start")
              .describe("Which side of the conversation the message sits on.")
              .optional(),
            children: children("The message content, referred to by ID."),
            weight: WeightSchema.optional(),
          })
          .strict(),
        { mixins: [] },
      ),
      view: (context) => (
        <Message align={context.value("align") === "end" ? "end" : "start"} style={context.weightStyle()}>
          <MessageContent>{context.children("children")}</MessageContent>
        </Message>
      ),
    },
    ...createUnikitTierAParts(),
  ];
}
