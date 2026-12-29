import { createHistory } from "src/testing/internal/createHistory";
import { FAILURES } from "src/mock/internal/FAILURES";
import { expect, test } from "vitest";

const histories = Array.from({ length: 200 }, (_, seed) => createHistory(seed));

const share = (some: boolean[]) => some.filter(Boolean).length / some.length;

test("the same seed gives the same history", () => {
  expect(createHistory(7)).toEqual(createHistory(7));
  expect(createHistory(7)).not.toEqual(createHistory(8));
});

test("seeds next to each other are not alike: every length and every failure comes", () => {
  const lengths = new Set(histories.map(({ length }) => length));
  const failures = new Set(histories.flat().map(({ fail }) => fail));

  expect(lengths.size).toBe(12);
  expect(failures).toEqual(new Set([null, ...FAILURES]));
});

test("the same thing often goes wrong twice in a row, and often nothing does", () => {
  const twice = histories.map(
    ([first, second]) => first?.fail !== null && first?.fail === second?.fail,
  );

  expect(share(twice)).toBeGreaterThan(0.15);
  expect(
    share(histories.flat().map(({ fail }) => fail === null)),
  ).toBeGreaterThan(0.25);
});
