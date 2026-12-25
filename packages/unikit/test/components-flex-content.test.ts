import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Text, View } from "../src/bridge/web";
import { Alert, AlertDescription, AlertTitle } from "../src/components/alert";
import {
  AlertDialog,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "../src/components/alert-dialog";
import { Button } from "../src/components/button";
import {
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../src/components/card";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldTitle,
} from "../src/components/field";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "../src/components/item";

function classTokens(className: string | undefined): string[] {
  return (className ?? "").trim().split(/\s+/).filter(Boolean);
}

function parentDivClassBefore(markup: string, marker: string): string[] {
  const index = markup.indexOf(marker);
  expect(index).toBeGreaterThan(-1);
  const before = markup.slice(0, index);
  const matches = [...before.matchAll(/<div\b[^>]*class="([^"]*)"[^>]*>/g)];
  expect(matches.length).toBeGreaterThan(0);
  return classTokens(matches[matches.length - 1]?.[1]);
}

function elementClassByAttr(
  markup: string,
  attr: string,
  value: string,
): string[] {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const forward = new RegExp(
    `<div\\b[^>]*${attr}="${escaped}"[^>]*class="([^"]*)"`,
  );
  const reverse = new RegExp(
    `<div\\b[^>]*class="([^"]*)"[^>]*${attr}="${escaped}"`,
  );
  const match = markup.match(forward) ?? markup.match(reverse);
  expect(match).not.toBeNull();
  return classTokens(match?.[1]);
}

function elementClassByTestId(markup: string, testId: string): string[] {
  return elementClassByAttr(markup, "data-testid", testId);
}

describe("flex-row content column min-w-0 flex-1 contract", () => {
  test("Alert wraps children in a min-w-0 flex-1 column beside a shrink-0 icon", () => {
    for (const variant of ["default", "destructive"] as const) {
      const markup = renderToStaticMarkup(
        createElement(
          Alert,
          { variant, testID: "alert-root" },
          createElement(AlertTitle, null, "연결 상태"),
          createElement(AlertDescription, null, "연결하는 중입니다."),
        ),
      );

      const rootClasses = elementClassByTestId(markup, "alert-root");
      expect(rootClasses).toContain("flex-row");

      const iconWrapperClasses = elementClassByAttr(markup, "aria-hidden", "true");
      expect(iconWrapperClasses).toContain("shrink-0");

      const contentClasses = parentDivClassBefore(markup, "연결 상태");
      expect(contentClasses).toContain("flex");
      expect(contentClasses).toContain("flex-col");
      expect(contentClasses).toContain("min-w-0");
      expect(contentClasses).toContain("flex-1");
    }
  });

  test("Alert content column keeps min-w-0 flex-1 with nested flex-1 row and action button", () => {
    const markup = renderToStaticMarkup(
      createElement(
        Alert,
        null,
        createElement(
          View,
          { testID: "status-row", className: "flex-row items-center gap-2" },
          createElement(Text, { className: "flex-1" }, "연결하는 중…"),
        ),
        createElement(Button, { size: "sm" }, "취소"),
      ),
    );

    const wrapperClasses = parentDivClassBefore(markup, 'data-testid="status-row"');
    expect(wrapperClasses).toContain("flex-col");
    expect(wrapperClasses).toContain("min-w-0");
    expect(wrapperClasses).toContain("flex-1");
  });

  test("CardHeader with CardAction gives the content column min-w-0 flex-1 and shrinks-0 the action", () => {
    const markup = renderToStaticMarkup(
      createElement(
        CardHeader,
        { testID: "card-header" },
        createElement(CardTitle, null, "긴 카드 제목"),
        createElement(CardDescription, null, "설명이 길어져도 액션을 밀어내지 않습니다."),
        createElement(CardAction, { testID: "card-action" }, "편집"),
      ),
    );

    const headerClasses = elementClassByTestId(markup, "card-header");
    expect(headerClasses).toContain("flex-row");

    const contentClasses = parentDivClassBefore(markup, "긴 카드 제목");
    expect(contentClasses).toContain("flex-col");
    expect(contentClasses).toContain("min-w-0");
    expect(contentClasses).toContain("flex-1");

    const actionClasses = elementClassByTestId(markup, "card-action");
    expect(actionClasses).toContain("shrink-0");
  });

  test("AlertDialogHeader with media applies sm:min-w-0 sm:flex-1 to the content column without bare flex-1", () => {
    const markup = renderToStaticMarkup(
      createElement(
        AlertDialog,
        null,
        createElement(
          AlertDialogHeader,
          { testID: "dialog-header" },
          createElement(AlertDialogMedia, { testID: "dialog-media" }),
          createElement(AlertDialogTitle, null, "삭제 확인"),
          createElement(AlertDialogDescription, null, "이 작업은 되돌릴 수 없습니다."),
        ),
      ),
    );

    const headerClasses = elementClassByTestId(markup, "dialog-header");
    expect(headerClasses).toContain("sm:flex-row");

    const mediaClasses = elementClassByTestId(markup, "dialog-media");
    expect(mediaClasses).toContain("sm:shrink-0");

    const contentClasses = parentDivClassBefore(markup, "삭제 확인");
    expect(contentClasses).toContain("flex-col");
    expect(contentClasses).toContain("sm:min-w-0");
    expect(contentClasses).toContain("sm:flex-1");
    expect(contentClasses).not.toContain("flex-1");
  });

  test("ItemContent uses min-w-0 flex-1 inside the flex-row Item", () => {
    const markup = renderToStaticMarkup(
      createElement(
        Item,
        { testID: "item-root" },
        createElement(ItemMedia, { testID: "item-media", variant: "icon" }),
        createElement(
          ItemContent,
          { testID: "item-content" },
          createElement(ItemTitle, null, "항목 제목"),
          createElement(ItemDescription, null, "항목 설명"),
        ),
        createElement(ItemActions, null, createElement(Button, { size: "sm" }, "열기")),
      ),
    );

    expect(elementClassByTestId(markup, "item-root")).toContain("flex-row");
    expect(elementClassByTestId(markup, "item-media")).toContain("shrink-0");

    const contentClasses = elementClassByTestId(markup, "item-content");
    expect(contentClasses).toContain("flex-col");
    expect(contentClasses).toContain("min-w-0");
    expect(contentClasses).toContain("flex-1");
  });

  test("FieldContent uses min-w-0 flex-1 inside horizontal Field", () => {
    const markup = renderToStaticMarkup(
      createElement(
        Field,
        { orientation: "horizontal", testID: "field-root" },
        createElement(
          FieldContent,
          { testID: "field-content" },
          createElement(FieldTitle, null, "알림"),
          createElement(FieldDescription, null, "푸시 알림을 받습니다."),
        ),
      ),
    );

    expect(elementClassByTestId(markup, "field-root")).toContain("flex-row");

    const contentClasses = elementClassByTestId(markup, "field-content");
    expect(contentClasses).toContain("flex-col");
    expect(contentClasses).toContain("min-w-0");
    expect(contentClasses).toContain("flex-1");
  });

  test("FieldContent omits flex-1 in vertical Field to avoid vertical flex-basis collapse", () => {
    const markup = renderToStaticMarkup(
      createElement(
        Field,
        { testID: "field-vertical-root" },
        createElement(
          FieldContent,
          { testID: "field-vertical-content" },
          createElement(FieldTitle, null, "팀 이름"),
          createElement(FieldDescription, null, "언제든 바꿀 수 있어요."),
        ),
      ),
    );

    expect(elementClassByTestId(markup, "field-vertical-root")).toContain("flex-col");

    const contentClasses = elementClassByTestId(markup, "field-vertical-content");
    expect(contentClasses).toContain("flex-col");
    expect(contentClasses).toContain("min-w-0");
    expect(contentClasses).not.toContain("flex-1");
  });
});
