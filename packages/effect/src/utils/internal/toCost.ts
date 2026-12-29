import { priceTokens } from "@priemskiyyy/muse";
import type { Cost, Price } from "@priemskiyyy/muse";
import type { Response } from "effect/ai";

/** What a request cost. A provider that did not say how much was used is one whose cost nobody knows. */
export const toCost = (
  price: Price | null,
  { inputTokens, outputTokens }: Response.FinishPartEncoded["usage"],
): Cost => {
  if (inputTokens.total === undefined || outputTokens.total === undefined) {
    return { usd: null, tokens: null };
  }

  const { cacheRead: read = 0, cacheWrite: write = 0 } = inputTokens;

  const tokens = {
    in: inputTokens.total,
    out: outputTokens.total,
    ...(read + write === 0 ? {} : { cache: { read, write } }),
  };

  return { usd: priceTokens(price, tokens), tokens };
};
