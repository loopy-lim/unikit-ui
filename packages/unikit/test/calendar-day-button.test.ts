import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Calendar, CalendarDayButton } from "../src/exports/form-controls";

const day = { date: new Date(2024, 0, 14) };

test("day button renders the date, selection and reduced-motion state", () => {
  const html = renderToStaticMarkup(createElement(CalendarDayButton, {
    day,
    modifiers: { today: true, selected: true, disabled: true },
    reducedMotion: true,
  }));
  expect(html).toContain('aria-current="date"');
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain("disabled");
  expect(html).toContain(">14</span>");
  expect(html).toContain("text-primary-foreground");
  expect(html).not.toContain("transition-all");
});

test("range middle is accessible as selected without the endpoint foreground", () => {
  const html = renderToStaticMarkup(createElement(CalendarDayButton, {
    day,
    modifiers: { selected: true, range_middle: true },
    children: "custom label",
  }));
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain("text-accent-foreground");
  expect(html).not.toContain("text-primary-foreground");
  expect(html).toContain(">custom label</span>");
});

test("calendar keeps its day grid and highlights the whole selected interval", () => {
  const html = renderToStaticMarkup(createElement(Calendar, {
    mode: "range",
    month: day.date,
    selected: { from: day.date, to: new Date(2024, 0, 16) },
  }));
  expect(html.match(/role="gridcell"/g)).toHaveLength(42);
  expect(html.match(/aria-selected="true"/g)).toHaveLength(3);
  expect(html.match(/text-primary-foreground/g)).toHaveLength(2);
});
