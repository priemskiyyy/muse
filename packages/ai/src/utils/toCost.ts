import { priceTokens } from "@priemskiyyy/muse";
import type { Cost, Price } from "@priemskiyyy/muse";
import type { LanguageModelUsage } from "ai";

/** What a request cost. A provider that did not say how much was used is one whose cost nobody knows. */
export const toCost = (
  price: Price | null,
  usage: LanguageModelUsage | undefined,
): Cost => {
  if (usage?.inputTokens === undefined || usage.outputTokens === undefined) {
    return { usd: null, tokens: null };
  }

  const { cacheReadTokens: read = 0, cacheWriteTokens: write = 0 } =
    usage.inputTokenDetails;

  const tokens = {
    in: usage.inputTokens,
    out: usage.outputTokens,
    ...(read + write === 0 ? {} : { cache: { read, write } }),
  };

  return { usd: priceTokens(price, tokens), tokens };
};
