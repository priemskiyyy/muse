import type { Model } from "@priemskiyyy/muse";
import type { AiOptions } from "src/types/AiOptions";
import { askAtOnce } from "src/utils/askAtOnce";
import { askInParts } from "src/utils/askInParts";
import { readEnding } from "src/utils/readEnding";

/**
 * A model of the AI SDK for Muse, of any provider that the SDK knows.
 *
 * @example
 * ```ts
 * const muse = new Muse({
 *   models: { writer: ai({ model: openai("gpt-5-mini"), price: { in: 0.25, out: 2 } }) },
 *   prompts: { fact },
 * });
 * ```
 */
export const ai = ({ model, price }: AiOptions): Model => ({
  price,
  tools: true,
  ask: async (question) => {
    const { partial } = question;

    const ending =
      partial === undefined
        ? await askAtOnce(model, question)
        : await askInParts(model, question, partial);

    return readEnding(ending, price);
  },
});
