import { takesNull } from "src/utils/internal/takesNull";
import { expect, test } from "vitest";

test.each([
  [{ type: "null" }, true],
  [{ type: ["string", "null"] }, true],
  [{ enum: ["a", null] }, true],
  [{ const: null }, true],
  [{ anyOf: [{ type: "string" }, { const: null }] }, true],
  [{ type: "string" }, false],
  [{ enum: ["null"] }, false],
  [{ const: "null" }, false],
  [{}, false],
  [true, false],
])("whether %j takes `null`: %s", (schema, takes) => {
  expect(takesNull(schema)).toBe(takes);
});
