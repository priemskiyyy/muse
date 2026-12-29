import { createTrouble } from "src/mock/internal/createTrouble";
import { createWordVector } from "src/mock/internal/createWordVector";
import { EMBEDDER_FAILURES } from "src/mock/internal/EMBEDDER_FAILURES";
import { verifyFailure } from "src/mock/internal/verifyFailure";
import type { Embedded } from "src/types/Embedded";
import type { EmbedderFailure } from "src/types/EmbedderFailure";
import type { Embedder } from "src/types/Embedder";
import type { MockEmbedder } from "src/types/MockEmbedder";
import { priceTokens } from "src/utils/priceTokens";

const PRICE = { in: 1 };

/** For each text, so that a test can add it up in its head. */
const TOKENS = 100;

/**
 * An embedder that works without anybody telling it what to say: the more words two texts share, the more alike are their vectors. Each text reads 100 tokens, which is 0.0001 dollars when you say no `price`.
 *
 * @example
 * ```ts
 * const small = createMockEmbedder();
 * const muse = new Muse({ models: { small: small.model }, prompts: {} });
 *
 * await muse.embed(["The moon drifts", "The moon drifts away"], { models: ["small"] });
 * ```
 */
export const createMockEmbedder = ({
  price = PRICE,
}: { price?: Embedder["price"] } = {}): MockEmbedder => {
  const asked: string[][] = [];
  const failures: EmbedderFailure[] = [];

  const embed = (texts: string[]): Embedded => {
    const tokens = { in: texts.length * TOKENS, out: 0 };
    const prices = price === null ? null : { ...price, out: 0 };

    return {
      status: "said",
      vectors: texts.map(createWordVector),
      cost: { usd: priceTokens(prices, tokens), tokens },
    };
  };

  return {
    asked,
    fail: (how) => {
      verifyFailure(how, EMBEDDER_FAILURES);
      failures.push(how);
    },
    model: {
      price,
      embed: async ({ texts }) => {
        asked.push(texts);

        const failure = failures.shift();

        if (failure === undefined) {
          return embed(texts);
        }

        if (failure === "silent") {
          return new Promise<Embedded>(() => {});
        }

        return createTrouble[failure]();
      },
    },
  };
};
