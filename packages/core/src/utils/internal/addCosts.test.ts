import { addCosts } from "src/utils/internal/addCosts";
import { expect, test } from "vitest";

const some = { usd: 0.5, tokens: { in: 10, out: 5 } };

test("costs are added, and kept tokens are only there when there were some", () => {
  expect(addCosts(some, some)).toEqual({
    usd: 1,
    tokens: { in: 20, out: 10 },
  });
  expect(
    addCosts(some, {
      usd: 0,
      tokens: { in: 1, out: 1, cache: { read: 1, write: 2 } },
    }),
  ).toEqual({
    usd: 0.5,
    tokens: { in: 11, out: 6, cache: { read: 1, write: 2 } },
  });
});

test("something and nobody knows what is nobody knows what", () => {
  expect(addCosts(some, { usd: null, tokens: null })).toEqual({
    usd: null,
    tokens: null,
  });
  expect(addCosts({ usd: null, tokens: null }, some)).toEqual({
    usd: null,
    tokens: null,
  });
});
