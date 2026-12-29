import { FAILURES } from "src/mock/internal/FAILURES";
import { perform } from "src/mock/internal/perform";
import { verifyFailure } from "src/mock/internal/verifyFailure";
import type { Act } from "src/types/internal/Act";
import type { MockModel } from "src/types/MockModel";
import type { Price } from "src/types/Price";
import type { Question } from "src/types/Question";

const PRICE: Price = { in: 1, out: 4, image: 0.01 };

/**
 * A model that does what you tell it. Every answer reads 100 tokens and writes 50, which is 0.0003 dollars when you say no `price`.
 *
 * With nothing left to say it is a model that breaks, so no test asks more often than it thinks.
 *
 * @example
 * ```ts
 * const writer = createMockModel();
 * const muse = new Muse({ models: { writer: writer.model }, prompts: { fact } });
 *
 * writer.say({ title: "Moon", text: "It drifts away." });
 * ```
 */
export const createMockModel = ({
  price = PRICE,
}: { price?: Price | null } = {}): MockModel => {
  const acts: Act[] = [];
  const asked: Question[] = [];

  const takeAct = (prompt: string) => {
    const index = acts.findIndex(
      (act) => act.prompt === undefined || act.prompt === prompt,
    );

    const act = acts[index];

    if (act === undefined) {
      throw new Error("The mock model has nothing left to say.");
    }

    acts.splice(index, 1);

    return act;
  };

  return {
    asked,
    left: () => acts.length,
    say: (value, options) => {
      acts.push({ ...options, say: value });
    },
    call: (tool, input, options) => {
      acts.push({ ...options, call: tool, input });
    },
    fail: (how, options) => {
      verifyFailure(how, FAILURES);
      acts.push({ ...options, fail: how });
    },
    model: {
      price,
      tools: true,
      ask: async (question) => {
        asked.push(question);

        return perform(takeAct(question.prompt), question, price);
      },
    },
  };
};
