import type { Cost } from "src/types/Cost";
import type { Tokens } from "src/types/Tokens";

const addTokens = (one: Tokens, other: Tokens): Tokens => {
  const read = (one.cache?.read ?? 0) + (other.cache?.read ?? 0);
  const write = (one.cache?.write ?? 0) + (other.cache?.write ?? 0);

  return {
    in: one.in + other.in,
    out: one.out + other.out,
    ...(read + write === 0 ? {} : { cache: { read, write } }),
  };
};

/** The sum of two costs. Something and nobody-knows-what is nobody-knows-what. */
export const addCosts = (one: Cost, other: Cost): Cost => ({
  usd: one.usd === null || other.usd === null ? null : one.usd + other.usd,
  tokens:
    one.tokens === null || other.tokens === null
      ? null
      : addTokens(one.tokens, other.tokens),
});
