import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createA2uiBasicCatalog } from "../src/a2ui/catalog-basic";

const fixture = JSON.parse(
  readFileSync(join(import.meta.dir, "fixtures", "a2ui-basic-catalog.json"), "utf8"),
);

test("기본 카탈로그가 공식 v1.0 문서와 정확히 일치한다", () => {
  const catalog = createA2uiBasicCatalog();
  const actual = JSON.parse(JSON.stringify(catalog.toJson()));
  expect(actual).toEqual(fixture);
});
