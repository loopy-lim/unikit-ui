import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SectionList } from "../src/bridge/web-lists";

test("the native window size never hides web rows or leaks into the DOM", () => {
  const render = (windowSize?: number) => renderToStaticMarkup(createElement(SectionList<string>, {
    sections: [{ title: "Components", data: ["Button", "Card"] }],
    renderItem: ({ item }) => createElement("span", null, item),
    windowSize,
  }));
  const html = render(5);
  expect(html).toBe(render());
  expect(html).toContain("<span>Button</span><span>Card</span>");
  expect(html.toLowerCase()).not.toContain("windowsize");
});
