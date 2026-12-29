import { like } from "src/laws/like.fixture";
import { toCanonical } from "src/utils/internal/toCanonical";
import { expect, test } from "vitest";

test("the order of fields does not matter, and what is undefined is not there", () => {
  expect(toCanonical({ a: 1, b: { c: [1, 2], d: null } })).toBe(
    toCanonical({ b: { d: null, c: [1, 2] }, a: 1, e: undefined }),
  );
});

test.each([
  [{ a: 1 }, { a: "1" }],
  [
    [1, 2],
    [2, 1],
  ],
  [[[1], 2], [[1, 2]]],
  [{ a: "x" }, { b: "x" }],
  [null, undefined],
  [null, "null"],
  [NaN, null],
  [Infinity, null],
  [1n, 1],
  [true, "true"],
  [{ a: 'x","b":"y' }, { a: "x", b: "y" }],
  [new Date(1), new Date(2)],
  [{ day: new Date(1) }, { day: new Date(2) }],
])("%# two that look alike are not the same", (one, other) => {
  expect(toCanonical(one)).not.toBe(toCanonical(other));
});

test("what says how it looks as JSON is compared by that", () => {
  expect(toCanonical(new Date(0))).toBe('"1970-01-01T00:00:00.000Z"');
  expect(toCanonical(Object.assign(Object.create(null), { a: 1 }))).toBe(
    '{"a":1}',
  );
});

test.each([new Map([["a", 1]]), new Set([1]), /a/, new (class Mine {})()])(
  "%# what cannot be compared says so",
  (value) => {
    expect(() => toCanonical({ value })).toThrow(
      expect.objectContaining({
        code: "bad input",
        message: like(value.constructor.name),
      }),
    );
  },
);
