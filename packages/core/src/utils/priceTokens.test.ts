import { priceTokens } from "src/utils/priceTokens";
import { expect, test } from "vitest";

test("a price is for a million tokens", () => {
  expect(priceTokens({ in: 1, out: 4 }, { in: 100, out: 50 })).toBe(0.0003);
  expect(priceTokens(null, { in: 100, out: 50 })).toBeNull();
});

test("kept tokens are cheaper only when the price says so", () => {
  const tokens = { in: 100, out: 0, cache: { read: 60, write: 0 } };

  expect(
    priceTokens({ in: 1, out: 4, cache: { read: 0.1, write: 1.25 } }, tokens),
  ).toBeCloseTo(0.000046, 12);
  expect(priceTokens({ in: 1, out: 4 }, tokens)).toBeCloseTo(0.0001, 12);
});

test("what it costs to keep them is mostly dearer, so without a price nobody knows it", () => {
  const tokens = { in: 100, out: 0, cache: { read: 0, write: 60 } };

  expect(
    priceTokens({ in: 1, out: 4, cache: { read: 0.1, write: 1.25 } }, tokens),
  ).toBeCloseTo(0.000115, 12);
  expect(priceTokens({ in: 1, out: 4 }, tokens)).toBeNull();
});

test("more kept tokens than others do not make it cheaper", () => {
  expect(
    priceTokens(
      { in: 1, out: 4 },
      { in: 10, out: 0, cache: { read: 60, write: 0 } },
    ),
  ).toBeCloseTo(0.00006, 12);
});
