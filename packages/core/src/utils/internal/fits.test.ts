import { fits } from "src/utils/internal/fits";
import { expect, test } from "vitest";

const ref = { $ref: "#/definitions/a" };

test.each<[string, unknown, unknown, boolean]>([
  ["a number that is the word", 2, { const: 2 }, true],
  ["a number that begins like it", 2, { const: 20 }, false],
  ["a name that nobody knows", { a: 1 }, { properties: {} }, false],
  [
    "a name for every field",
    { a: 1 },
    { additionalProperties: { type: "integer" } },
    true,
  ],
  ["whatever somebody takes", 1, {}, true],
  ["one type of two", 1, { type: ["string", "number"] }, true],
  ["none of two types", true, { type: ["string", "number"] }, false],
  ["a pointer to a text", "a", ref, true],
  ["a pointer to a text, for a number", 1, ref, false],
  ["a pointer to nothing", "a", { $ref: "#/definitions/a/type/b" }, false],
  ["a list where one item does not fit", [1, "a"], { items: ref }, false],
])("%s", (_, value, schema, does) => {
  const root = { definitions: { a: { type: "string" } } };

  expect(fits(value, schema, root)).toBe(does);
});
