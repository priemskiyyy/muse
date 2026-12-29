import { priceTokens } from "@priemskiyyy/muse";
import type { Cost, Price } from "@priemskiyyy/muse";
import type { UsageInfo } from "@tanstack/ai";

const sum = (usages: UsageInfo[], read: (usage: UsageInfo) => number) =>
  usages.reduce((total, usage) => total + read(usage), 0);

/** What the provider says that it was, or nothing. Whoever has a key of their own at the provider behind OpenRouter pays that one, too, and `cost` is then only the fee. */
const readCost = ({ cost, costDetails }: UsageInfo) => {
  if (cost === undefined) {
    return [];
  }

  const behind = costDetails?.upstreamCost ?? 0;

  if (behind > cost) {
    return [cost + behind];
  }

  return [cost];
};

/** What a run cost: as the provider says it, or else from the price. A provider that did not say how much was used is one whose cost nobody knows. */
export const toCost = (price: Price | null, usages: UsageInfo[]): Cost => {
  if (usages.length === 0) {
    return { usd: null, tokens: null };
  }

  const read = sum(usages, (one) => one.promptTokensDetails?.cachedTokens ?? 0);

  const write = sum(
    usages,
    (one) => one.promptTokensDetails?.cacheWriteTokens ?? 0,
  );

  const tokens = {
    in: sum(usages, ({ promptTokens }) => promptTokens),
    out: sum(usages, ({ completionTokens }) => completionTokens),
    ...(read + write === 0 ? {} : { cache: { read, write } }),
  };

  const said = usages.flatMap(readCost);

  if (said.length < usages.length) {
    return { usd: priceTokens(price, tokens), tokens };
  }

  return { usd: said.reduce((all, usd) => all + usd, 0), tokens };
};
