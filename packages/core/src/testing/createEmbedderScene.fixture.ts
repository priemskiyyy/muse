import type { Embedded } from "src/types/Embedded";
import type { EmbedderSuite } from "src/types/EmbedderSuite";
import { priceTokens } from "src/utils/priceTokens";
import { toUnavailable } from "src/utils/toUnavailable";

const STATUSES = { "too busy": 429, offline: null, broken: 500 };

/** An embedder without a provider, which does what the scene says. */
export const createEmbedderScene: EmbedderSuite["create"] = (
  { does, toVector, tokens },
  { price },
) => {
  const requests: { texts: string[]; signal: AbortSignal }[] = [];

  return {
    asked: () => requests,
    isStopped: () => requests.every(({ signal }) => signal.aborted),
    model: {
      price,
      embed: async ({ signal, texts }) => {
        requests.push({ signal, texts });

        if (does === "silent") {
          return new Promise<Embedded>(() => {});
        }

        if (does !== "said") {
          return toUnavailable({ status: STATUSES[does] });
        }

        const used = { in: tokens, out: 0 };

        return {
          status: "said",
          vectors: texts.map(toVector),
          cost: { usd: priceTokens({ ...price, out: 0 }, used), tokens: used },
        };
      },
    },
  };
};
