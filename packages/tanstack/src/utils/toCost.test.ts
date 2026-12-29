import { toCost } from "src/utils/toCost";
import { expect, test } from "vitest";

const PRICE = { in: 1, out: 4, cache: { read: 0.1, write: 1.25 } };

const usage = { promptTokens: 100, completionTokens: 50, totalTokens: 150 };
const tokens = { in: 100, out: 50 };

test("the price counts when the provider says no cost", () => {
  expect(toCost(PRICE, [usage])).toEqual({ usd: 0.0003, tokens });
  expect(toCost(null, [usage])).toEqual({ usd: null, tokens });
});

test("kept tokens have a price of their own", () => {
  const kept = {
    ...usage,
    promptTokensDetails: { cachedTokens: 60, cacheWriteTokens: 20 },
  };

  expect(toCost(PRICE, [kept])).toEqual({
    usd: 0.000251,
    tokens: { ...tokens, cache: { read: 60, write: 20 } },
  });
});

test("the provider knows it better than the price", () => {
  expect(toCost(PRICE, [{ ...usage, cost: 0.002 }])).toEqual({
    usd: 0.002,
    tokens,
  });
  expect(toCost(null, [{ ...usage, cost: 0 }]).usd).toBe(0);
});

test("a key of your own is paid at two places", () => {
  const costDetails = { upstreamCost: 0.04 };

  expect(toCost(PRICE, [{ ...usage, cost: 0.002, costDetails }]).usd).toBe(
    0.042,
  );
  // Without one, OpenRouter says what it paid itself. That is in `cost` already.
  expect(toCost(PRICE, [{ ...usage, cost: 0.04, costDetails }]).usd).toBe(0.04);
});

test("every request counts, and one without a cost makes the price count for all", () => {
  expect(
    toCost(PRICE, [
      { ...usage, cost: 0.002 },
      { ...usage, cost: 0.003 },
    ]),
  ).toEqual({ usd: 0.005, tokens: { in: 200, out: 100 } });
  expect(toCost(PRICE, [{ ...usage, cost: 0.002 }, usage]).usd).toBe(0.0006);
});

test("nobody knows what a silent provider costs", () => {
  expect(toCost(PRICE, [])).toEqual({ usd: null, tokens: null });
});
