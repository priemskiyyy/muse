import type { Duration } from "src/types/Duration";
import type { ModelScene } from "src/types/ModelScene";
import type { ModelSuite } from "src/types/ModelSuite";
import type { Question } from "src/types/Question";
import type { Said } from "src/types/Said";
import { priceTokens } from "src/utils/priceTokens";

/** An adapter with its provider in one, that does what a scene says, and does it right. */
export const createScene: ModelSuite["create"] = (
  { call, does, tokens, value },
  { price },
) => {
  const requests: Question[] = [];
  const cost = { usd: priceTokens(price, tokens), tokens };
  const again: { in: Duration } = { in: "30s" };
  const lost = { usd: null, tokens: null };

  const ways: {
    [Does in ModelScene["does"]]: (question: Question) => Said | Promise<Said>;
  } = {
    said: () => ({ status: "said", value, cost }),
    called: ({ tools }) => {
      if (tools?.rounds.length !== 0) {
        return { status: "said", value, cost };
      }

      return {
        status: "called",
        calls: [{ id: "1", ...call }],
        turn: null,
        cost,
      };
    },
    garbled: () => ({ status: "garbled", cost }),
    refused: () => ({ status: "refused", cost }),
    "cut off": () => ({ status: "cut off", cost }),
    "too busy": () => ({
      status: "unavailable",
      because: "too busy",
      again,
      cost: { usd: 0, tokens: null },
    }),
    offline: () => ({
      status: "unavailable",
      because: "offline",
      again,
      cost: lost,
    }),
    broken: () => ({
      status: "unavailable",
      because: "broken",
      again,
      cost: lost,
    }),
    silent: ({ signal }) =>
      new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(new Error("aborted")));
      }),
  };

  return {
    asked: () => requests,
    isStopped: () => requests.every(({ signal }) => signal.aborted),
    model: {
      price,
      tools: true,
      ask: async (question) => {
        requests.push(question);

        question.partial?.({});

        if (does === "said") {
          question.partial?.(value);
        }

        return ways[does](question);
      },
    },
  };
};
