import { describe, expect, test } from "bun:test";
import { createElement, forwardRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Text as WebText } from "../src/bridge/web";
import { HoverCard, HoverCardTrigger } from "../src/components/hover-card";
import { Popover, PopoverTrigger } from "../src/components/popover";
import { SidebarMenuButton, SidebarProvider } from "../src/components/sidebar";
import { Tooltip, TooltipTrigger } from "../src/components/tooltip";

describe("trigger asChild — 브리지 Slot 소비（잔여 RN 갭 감사 후속）", () => {
  test("popover trigger asChild merges linkage onto the child element", () => {
    const markup = renderToStaticMarkup(
      createElement(
        Popover,
        null,
        createElement(
          PopoverTrigger,
          { asChild: true },
          createElement(WebText, { className: "font-medium" }, "Open"),
        ),
      ),
    );

    expect(markup).toContain("<span");
    expect(markup).not.toContain("<button");
    expect(markup).toContain('role="button"');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain("aria-controls=");

    expect(markup).toContain("font-medium");
  });

  test("popover trigger without asChild keeps the fixed Pressable wrapper", () => {
    const markup = renderToStaticMarkup(
      createElement(
        Popover,
        null,
        createElement(PopoverTrigger, null, "Open"),
      ),
    );
    expect(markup).toContain("<button");
    expect(markup).toContain('role="button"');
    expect(markup).toContain('aria-expanded="false"');
  });

  test("popover trigger asChild runs the child handler first, then the toggle", () => {
    const order: string[] = [];
    let mergedOnPress: (() => unknown) | undefined;
    const Probe = forwardRef<unknown, Record<string, unknown>>(
      function Probe(props, _ref) {
        mergedOnPress = props.onPress as () => unknown;
        return createElement("span", null, "Open");
      },
    );
    renderToStaticMarkup(
      createElement(
        Popover,
        { defaultOpen: false, onOpenChange: (open) => order.push(`open:${open}`) },
        createElement(
          PopoverTrigger,
          { asChild: true },
          createElement(Probe, {
            onPress: () => {
              order.push("child");
            },
          }),
        ),
      ),
    );
    expect(typeof mergedOnPress).toBe("function");
    mergedOnPress?.();

    expect(order).toEqual(["child", "open:true"]);
  });

  test("tooltip trigger asChild renders the child without wrapper or stale describedby", () => {
    const markup = renderToStaticMarkup(
      createElement(
        Tooltip,
        null,
        createElement(
          TooltipTrigger,
          { asChild: true },
          createElement(WebText, null, "Tip me"),
        ),
      ),
    );
    expect(markup).toContain("<span");
    expect(markup).not.toContain("<button");

    expect(markup).not.toContain("aria-describedby");
  });

  test("hover-card trigger asChild merges linkage onto the child element", () => {
    const markup = renderToStaticMarkup(
      createElement(
        HoverCard,
        null,
        createElement(
          HoverCardTrigger,
          { asChild: true },
          createElement(WebText, null, "Author"),
        ),
      ),
    );
    expect(markup).toContain("<span");
    expect(markup).not.toContain("<button");
    expect(markup).toContain('role="button"');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain("aria-controls=");
  });

  test("sidebar menu button asChild merges variants onto the child element", () => {
    const markup = renderToStaticMarkup(
      createElement(
        SidebarProvider,
        null,
        createElement(
          SidebarMenuButton,
          { asChild: true },
          createElement(WebText, { className: "font-medium" }, "Menu"),
        ),
      ),
    );
    expect(markup).toContain("<span");
    expect(markup).not.toContain("<button");
    expect(markup).toContain('role="button"');

    expect(markup).toContain("font-medium");
    expect(markup).toContain("rounded-md");
  });

  test("sidebar menu button without asChild keeps the fixed Pressable render", () => {
    const markup = renderToStaticMarkup(
      createElement(
        SidebarProvider,
        null,
        createElement(SidebarMenuButton, null, "Menu"),
      ),
    );
    expect(markup).toContain("<button");
    expect(markup).toContain('role="button"');
  });
});
