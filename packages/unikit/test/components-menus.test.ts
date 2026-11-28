import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ContextMenu,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "../src/components/context-menu";
import {
  DropdownMenu,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../src/components/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/components/select";

describe("menu and select controlled open state", () => {

  const ariaExpandedOf = (markup: string): string | undefined =>
    markup.match(/aria-expanded="([^"]*)"/)?.[1];

  test("dropdown-menu root reflects controlled open, defaultOpen, and uncontrolled closed", () => {
    const closed = renderToStaticMarkup(
      createElement(
        DropdownMenu,
        null,
        createElement(DropdownMenuTrigger, null, "Menu"),
      ),
    );
    expect(ariaExpandedOf(closed)).toBe("false");

    const controlled = renderToStaticMarkup(
      createElement(
        DropdownMenu,
        { open: true },
        createElement(DropdownMenuTrigger, null, "Menu"),
      ),
    );
    expect(ariaExpandedOf(controlled)).toBe("true");

    const defaultOpen = renderToStaticMarkup(
      createElement(
        DropdownMenu,
        { defaultOpen: true },
        createElement(DropdownMenuTrigger, null, "Menu"),
      ),
    );
    expect(ariaExpandedOf(defaultOpen)).toBe("true");
  });

  test("dropdown-menu sub accepts controlled open/defaultOpen (radix Sub API parity)", () => {
    const controlled = renderToStaticMarkup(
      createElement(
        DropdownMenu,
        null,
        createElement(
          DropdownMenuSub,
          { open: true },
          createElement(DropdownMenuSubTrigger, null, "Sub"),
        ),
      ),
    );
    expect(ariaExpandedOf(controlled)).toBe("true");

    const defaultOpen = renderToStaticMarkup(
      createElement(
        DropdownMenu,
        null,
        createElement(
          DropdownMenuSub,
          { defaultOpen: true },
          createElement(DropdownMenuSubTrigger, null, "Sub"),
        ),
      ),
    );
    expect(ariaExpandedOf(defaultOpen)).toBe("true");

    const closed = renderToStaticMarkup(
      createElement(
        DropdownMenu,
        null,
        createElement(
          DropdownMenuSub,
          null,
          createElement(DropdownMenuSubTrigger, null, "Sub"),
        ),
      ),
    );
    expect(ariaExpandedOf(closed)).toBe("false");
  });

  test("context-menu root and sub accept controlled open/defaultOpen", () => {
    const rootControlled = renderToStaticMarkup(
      createElement(
        ContextMenu,
        { open: true },
        createElement(ContextMenuTrigger, null, "Target"),
      ),
    );
    expect(ariaExpandedOf(rootControlled)).toBe("true");

    const rootDefault = renderToStaticMarkup(
      createElement(
        ContextMenu,
        { defaultOpen: true },
        createElement(ContextMenuTrigger, null, "Target"),
      ),
    );
    expect(ariaExpandedOf(rootDefault)).toBe("true");

    const subControlled = renderToStaticMarkup(
      createElement(
        ContextMenu,
        null,
        createElement(
          ContextMenuSub,
          { open: true },
          createElement(ContextMenuSubTrigger, null, "Sub"),
        ),
      ),
    );
    expect(ariaExpandedOf(subControlled)).toBe("true");

    const subDefault = renderToStaticMarkup(
      createElement(
        ContextMenu,
        null,
        createElement(
          ContextMenuSub,
          { defaultOpen: true },
          createElement(ContextMenuSubTrigger, null, "Sub"),
        ),
      ),
    );
    expect(ariaExpandedOf(subDefault)).toBe("true");
  });

  test("select root reflects controlled open and defaultOpen on the trigger", () => {
    const trigger = (openProps: Record<string, unknown>) =>
      renderToStaticMarkup(
        createElement(
          Select,
          openProps,
          createElement(SelectTrigger, null, createElement(SelectValue)),
          createElement(
            SelectContent,
            null,
            createElement(SelectItem, { value: "a" }, "A"),
          ),
        ),
      );

    expect(ariaExpandedOf(trigger({}))).toBe("false");
    expect(ariaExpandedOf(trigger({ open: true }))).toBe("true");
    expect(ariaExpandedOf(trigger({ defaultOpen: true }))).toBe("true");
  });

  test("select name renders a web-only hidden native select mirroring item labels", () => {
    const markup = renderToStaticMarkup(
      createElement(
        Select,
        { name: "country", defaultValue: "fr", required: true },
        createElement(SelectTrigger, null, createElement(SelectValue)),
        createElement(
          SelectContent,
          null,
          createElement(SelectItem, { value: "kr" }, "South Korea"),
          createElement(SelectItem, { value: "fr" }, "France"),
        ),
      ),
    );

    expect(markup).toContain("<select");
    expect(markup).toContain('class="sr-only"');
    expect(markup).toContain('name="country"');
    expect(markup).toContain('required=""');
    expect(markup).toContain('tabindex="-1"');
    expect(markup).toContain('aria-hidden="true"');

    expect(markup).toContain('<option value="kr">South Korea</option>');
    expect(markup).toContain('<option value="fr" selected="">France</option>');
    expect(markup).toContain('selected=""');

    const withElementChildren = renderToStaticMarkup(
      createElement(
        Select,
        { name: "mixed" },
        createElement(SelectTrigger, null, createElement(SelectValue)),
        createElement(
          SelectContent,
          null,
          createElement(SelectItem, { value: "plain" }, "Plain"),
          createElement(
            SelectItem,
            { value: "rich" },
            createElement("span", null, "Rich"),
          ),
        ),
      ),
    );
    expect(withElementChildren).toContain('<option value="rich">rich</option>');

    const withoutName = renderToStaticMarkup(
      createElement(
        Select,
        null,
        createElement(SelectTrigger, null, createElement(SelectValue)),
        createElement(
          SelectContent,
          null,
          createElement(SelectItem, { value: "kr" }, "South Korea"),
        ),
      ),
    );
    expect(withoutName).not.toContain("<select");
  });
});
