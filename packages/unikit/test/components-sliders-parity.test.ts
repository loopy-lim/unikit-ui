import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../src/components/accordion";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../src/components/collapsible";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../src/components/tabs";
import { Calendar } from "../src/components/calendar";
import { DirectionProvider } from "../src/components/direction";
import { Badge } from "../src/components/badge";
import {
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../src/components/card";
import {
  AlertDialog,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "../src/components/alert-dialog";
import { Input } from "../src/components/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../src/components/input-otp";
import { ScrollArea, ScrollBar } from "../src/components/scroll-area";
import { Slider } from "../src/components/slider";

describe("slider per-thumb focus and aria", () => {
  test("thumbs are individual slider stops with own values; root is a group", () => {
    const markup = renderToStaticMarkup(
      createElement(Slider, {
        defaultValue: [25, 75],
        accessibilityLabel: "밝기",
      }),
    );

    expect(markup.match(/role="group"/g)).toHaveLength(1);

    expect(markup.match(/role="slider"/g)).toHaveLength(2);
    expect(markup).toContain('aria-valuenow="25"');
    expect(markup).toContain('aria-valuenow="75"');
    expect(markup).toContain('aria-valuemin="0"');
    expect(markup).toContain('aria-valuemax="100"');

    expect(markup.match(/aria-label="밝기"/g)).toHaveLength(2);

    expect(markup.match(/tabindex="0"/g)).toHaveLength(2);
  });

  test("disabled slider removes thumbs from the tab order", () => {
    const markup = renderToStaticMarkup(
      createElement(Slider, { defaultValue: [50], disabled: true }),
    );
    expect(markup).toContain('tabindex="-1"');
    expect(markup).not.toContain('tabindex="0"');
  });
});

describe("small-component parity ports (잔여 갭 해소)", () => {
  test("badge interactive (onPress) renders Pressable with the original link-hover/focus classes; static stays a View", () => {
    const interactive = renderToStaticMarkup(
      createElement(Badge, { onPress: () => {} }, "New"),
    );
    expect(interactive).toContain("<button");
    expect(interactive).toContain('role="link"');

    expect(interactive).toContain("web:hover:bg-primary/90");
    expect(interactive).toContain("web:focus-visible:ring-3");

    const linkVariant = renderToStaticMarkup(
      createElement(Badge, { variant: "link", onPress: () => {} }, "Docs"),
    );
    expect(linkVariant).toContain("web:hover:underline");

    const ghostVariant = renderToStaticMarkup(
      createElement(Badge, { variant: "ghost", onPress: () => {} }, "Ghost"),
    );

    expect(ghostVariant).toContain("web:hover:text-accent-foreground");

    const plain = renderToStaticMarkup(createElement(Badge, null, "New"));
    expect(plain).toContain("<div");
    expect(plain).not.toContain("web:hover:bg-primary/90");
    expect(plain).not.toContain("web:focus-visible:ring-3");
  });

  test("card header with CardAction switches to the end-aligned action row, text block stays a column", () => {
    const withAction = renderToStaticMarkup(
      createElement(
        CardHeader,
        null,
        createElement(CardTitle, null, "제목"),
        createElement(CardDescription, null, "설명"),
        createElement(CardAction, null, "액션"),
      ),
    );
    expect(withAction).toContain("justify-between");

    expect(withAction.indexOf("액션")).toBeGreaterThan(
      withAction.indexOf("제목"),
    );

    const plain = renderToStaticMarkup(
      createElement(CardHeader, null, createElement(CardTitle, null, "제목")),
    );
    expect(plain).not.toContain("justify-between");
    expect(plain).toContain("제목");
  });

  test("alert-dialog header lays media beside the text block at sm (default size) and stacks without media", () => {
    const beside = renderToStaticMarkup(
      createElement(
        AlertDialog,
        null,
        createElement(
          AlertDialogHeader,
          null,
          createElement(AlertDialogMedia, null),
          createElement(AlertDialogTitle, null, "제목"),
          createElement(AlertDialogDescription, null, "설명"),
        ),
      ),
    );

    expect(beside).toContain("sm:flex-row");
    expect(beside).toContain("sm:gap-6");
    expect(beside).toContain("sm:self-start");
    expect(beside.indexOf("bg-muted")).toBeLessThan(beside.indexOf("제목"));

    const stacked = renderToStaticMarkup(
      createElement(
        AlertDialog,
        null,
        createElement(
          AlertDialogHeader,
          null,
          createElement(AlertDialogTitle, null, "제목"),
        ),
      ),
    );
    expect(stacked).not.toContain("sm:flex-row");
  });

  test("input type=file flows to the DOM input with the original file: tokens; native path is web-gated", () => {
    const file = renderToStaticMarkup(createElement(Input, { type: "file" }));
    expect(file).toContain('type="file"');
    expect(file).toContain("file:h-7");
    expect(file).toContain("file:text-foreground");

    const plain = renderToStaticMarkup(createElement(Input, null));
    expect(plain).not.toContain('type="file"');
    expect(plain).not.toContain("file:");
  });

  test("input-otp passes autoComplete through to the hidden single input", () => {
    const markup = renderToStaticMarkup(
      createElement(
        InputOTP,
        { maxLength: 6, autoComplete: "one-time-code" },
        createElement(
          InputOTPGroup,
          null,
          createElement(InputOTPSlot, { index: 0 }),
        ),
      ),
    );
    expect(markup).toContain('autoComplete="one-time-code"');
  });

  test("scroll-area renders the custom vertical bar on web, hides the browser bar, and hoists consumer ScrollBar out of the scroll content", () => {
    const markup = renderToStaticMarkup(
      createElement(
        ScrollArea,
        { className: "h-40" },
        "내용",
        createElement(ScrollBar, { orientation: "horizontal" }),
      ),
    );

    expect(markup).toContain("w-2.5");
    expect(markup).toContain("h-2.5");

    expect(markup).toContain("scrollbar-width:none");

    expect(markup.indexOf("내용")).toBeLessThan(markup.indexOf("h-2.5"));
  });

  test("scroll-area ScrollBar standalone (outside a ScrollArea) renders nothing", () => {
    expect(renderToStaticMarkup(createElement(ScrollBar, null))).toBe("");
  });
});

describe("height-collapse presence and calendar selection motion", () => {

  const hasCollapseWrapper = (markup: string): boolean =>
    markup.includes("web:transition-all");

  test("collapsible content mounts with the transition wrapper when open and renders nothing when closed", () => {
    const open = renderToStaticMarkup(
      createElement(
        Collapsible,
        { defaultOpen: true },
        createElement(CollapsibleTrigger, null, "트리거"),
        createElement(CollapsibleContent, null, "본문"),
      ),
    );

    expect(hasCollapseWrapper(open)).toBe(true);
    expect(open).not.toContain("height:0");
    expect(open).toContain("본문");

    const closed = renderToStaticMarkup(
      createElement(
        Collapsible,
        null,
        createElement(CollapsibleTrigger, null, "트리거"),
        createElement(CollapsibleContent, null, "본문"),
      ),
    );
    expect(hasCollapseWrapper(closed)).toBe(false);
    expect(closed.includes("본문")).toBe(false);
  });

  test("accordion renders only the open item's content inside the transition wrapper", () => {
    const item = (value: string, label: string) =>
      createElement(
        AccordionItem,
        { value },
        createElement(AccordionTrigger, null, label),
        createElement(AccordionContent, null, `${label} 본문`),
      );
    const markup = renderToStaticMarkup(
      createElement(
        Accordion,
        { defaultValue: "b" },
        item("a", "A"),
        item("b", "B"),
      ),
    );
    expect(hasCollapseWrapper(markup)).toBe(true);
    expect(markup).toContain("B 본문");
    expect(markup.includes("A 본문")).toBe(false);
  });

  test("tabs renders only the active panel inside the transition wrapper", () => {
    const markup = renderToStaticMarkup(
      createElement(
        Tabs,
        { defaultValue: "a" },
        createElement(
          TabsList,
          null,
          createElement(TabsTrigger, { value: "a" }, "A"),
          createElement(TabsTrigger, { value: "b" }, "B"),
        ),
        createElement(TabsContent, { value: "a" }, "패널 A"),
        createElement(TabsContent, { value: "b" }, "패널 B"),
      ),
    );
    expect(hasCollapseWrapper(markup)).toBe(true);
    expect(markup).toContain('role="tabpanel"');
    expect(markup).toContain("패널 A");
    expect(markup.includes("패널 B")).toBe(false);
  });

  test("calendar selection layer pops on the selected day (scale/opacity) and not others", () => {
    const markup = renderToStaticMarkup(
      createElement(Calendar, { selected: new Date() }),
    );

    expect(markup).toContain("scale(1)");
    expect(markup).toContain("opacity:1");

    expect(markup).toContain("scale(0.75)");
    expect(markup).toContain("opacity:0");
    expect(markup).toContain("bg-primary");
  });

  test("calendar rotates prev/next arrows under RTL via useDirection", () => {
    const ltr = renderToStaticMarkup(
      createElement(DirectionProvider, { dir: "ltr" },
        createElement(Calendar, { selected: new Date() }),
      ),
    );
    expect(ltr.includes("rotate-180")).toBe(false);

    const rtl = renderToStaticMarkup(
      createElement(DirectionProvider, { direction: "rtl" },
        createElement(Calendar, { selected: new Date() }),
      ),
    );

    expect(rtl.match(/rotate-180/g)?.length).toBe(2);
  });
});
