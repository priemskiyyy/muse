import type { Price } from "src/types/Price";
import type { Tokens } from "src/types/Tokens";

const MILLION = 1_000_000;

/**
 * What tokens cost, in dollars, or `null` when nobody knows. For adapters.
 *
 * @example
 * ```ts
 * priceTokens({ in: 1, out: 4 }, { in: 100, out: 50 }); // 0.0003
 * priceTokens(null, { in: 100, out: 50 }); // null
 * ```
 */
export const priceTokens = (price: Price | null, tokens: Tokens) => {
  if (price === null) {
    return null;
  }

  const { read, write } = tokens.cache ?? { read: 0, write: 0 };

  // Dearer than the others with most providers, so the usual price would be too low.
  if (price.cache === undefined && write > 0) {
    return null;
  }

  const cache = price.cache ?? { read: price.in, write: price.in };

  return (
    // Some providers do not count these into the others, and less than none would make it cheaper.
    (Math.max(0, tokens.in - read - write) * price.in +
      read * cache.read +
      write * cache.write +
      tokens.out * price.out) /
    MILLION
  );
};
