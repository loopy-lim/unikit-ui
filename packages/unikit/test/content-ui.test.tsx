import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, ItemSequence, Toggle, ToggleGroup, ToggleGroupItem } from "@unikit-bridge/ui/core";
import { Button as LegacyButton, Form as LegacyForm } from "@unikit-bridge/ui";
import { Form } from "@unikit-bridge/ui/form";

test("core bundles without react-hook-form and the root keeps the original exports", async () => {
  expect(Button).toBe(LegacyButton);
  expect(Form).toBe(LegacyForm);
  const result = await Bun.build({
    entrypoints: [Bun.resolveSync("@unikit-bridge/ui/core", import.meta.dir)],
    target: "browser",
    plugins: [{
      name: "no-form-peer",
      setup(build) {
        build.onResolve({ filter: /^react-hook-form(\/|$)/ }, () => {
          throw new Error("core must not resolve react-hook-form");
        });
      },
    }],
  });
  expect(result.success).toBe(true);
});

test("line selection uses a stable underline and labels the selected toggle", () => {
  const html = renderToStaticMarkup(
    <ToggleGroup type="single" variant="line" value="notes">
      <ToggleGroupItem value="notes">연구 노트</ToggleGroupItem>
      <ToggleGroupItem value="work">개발</ToggleGroupItem>
    </ToggleGroup>,
  );
  const buttons = html.match(/<button[^>]*>.*?<\/button>/g) ?? [];
  expect(buttons).toHaveLength(2);
  expect(buttons[0]).toContain('aria-pressed="true"');
  expect(buttons[0]).toContain("border-primary");
  expect(buttons[0]).toContain("text-primary");
  expect(buttons[1]).toContain('aria-pressed="false"');
  expect(buttons[1]).toContain("border-transparent");
  for (const button of buttons) {
    expect(button).toContain("border-b-2");
    expect(button).toContain("min-h-11");
    expect(button).toContain("min-w-11");
    expect(button).not.toContain("bg-accent");
  }
  expect(renderToStaticMarkup(<Toggle pressed>기존</Toggle>)).toContain("bg-accent");
});

test("a sequence row leaves navigation to the caller and keeps long titles intact", () => {
  const title = "Rust로 test262 읽기, 2주차: 테스트 한 건을 판정하는 실행기";
  const html = renderToStaticMarkup(
    <ol><li><a href="/post" aria-current="page">
      <ItemSequence position={3} title={title} current meta={<time dateTime="2026-03-29">3월 29일</time>} />
    </a></li></ol>,
  );
  expect(html).toContain('aria-current="page"');
  expect(html).toContain(">3</span>");
  expect(html).toContain("bg-primary");
  expect(html).toContain(title);
  expect(html).toContain("web:sm:flex-row");
  expect(html).toContain("3월 29일");
  expect(html).not.toContain("line-clamp");
  expect(html).not.toContain("<button");
  const other = renderToStaticMarkup(<ItemSequence position={1} title="시작" meta="5분" />);
  expect(other).toContain(">5분</span>");
  expect(other).not.toContain("bg-primary");
});
