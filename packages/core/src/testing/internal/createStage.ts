import { createMockEmbedder } from "src/mock/createMockEmbedder";
import { createTrouble } from "src/mock/internal/createTrouble";
import { EMBEDDER_FAILURES } from "src/mock/internal/EMBEDDER_FAILURES";
import { perform } from "src/mock/internal/perform";
import { waitFor } from "src/mock/internal/waitFor";
import type { readGood } from "src/testing/internal/readGood";
import { withTimeout } from "src/testing/internal/withTimeout";
import type { Embedder } from "src/types/Embedder";
import type { AnyMuse } from "src/types/internal/AnyMuse";
import type { Direct } from "src/types/internal/Direct";
import type { Model } from "src/types/Model";
import type { Models } from "src/types/Models";
import { isEmbedder } from "src/utils/internal/isEmbedder";
import { Muse } from "src/utils/Muse";

/** A model that says nothing is left after this, so that nobody waits a minute for it. */
const TIMEOUT = "30ms";

/** Your `Muse`, with models that somebody directs: before every answer, `direct` says what it is going to be. A good one comes from `answers`. */
export const createStage = (
  { models, prompts }: AnyMuse,
  answers: ReturnType<typeof readGood>,
  direct: Direct,
): { stage: AnyMuse; isAsked: () => boolean } => {
  const embedders: string[] = [];
  let asked = 0;

  const createModel = (model: string, { price }: Model): Model => ({
    price,
    tools: true,
    ask: async (question) => {
      const { prompt } = question;

      asked += 1;

      const { after, fail } = direct({
        model,
        prompt,
        isFirst: prompts[prompt]?.models[0] === model,
      });

      const act = fail === null ? answers.find(prompt) : { fail };

      return perform(
        { ...act, ...(after === null ? {} : { after }) },
        question,
        price,
      );
    },
  });

  const createEmbedder = (model: string, { price }: Embedder): Embedder => ({
    price,
    embed: async (question) => {
      asked += 1;
      embedders.push(model);

      const { after, fail } = direct({
        model,
        prompt: "embed",
        isFirst: embedders[0] === model,
      });

      // It cannot do everything wrong that a model can, and then it is a good one.
      const how = EMBEDDER_FAILURES.find((one) => one === fail);

      await waitFor(after ?? undefined);

      if (how === undefined) {
        return createMockEmbedder({ price }).model.embed(question);
      }

      if (how === "silent") {
        // Only a prompt has a time that we can make shorter. Here it is in the call.
        await waitFor(TIMEOUT);

        return { ...createTrouble.offline(), because: "too slow" };
      }

      return createTrouble[how]();
    },
  });

  const toActor = (name: string, one: Models[string]) => {
    if (isEmbedder(one)) {
      return createEmbedder(name, one);
    }

    return createModel(name, one);
  };

  const stage = new Muse({
    models: Object.fromEntries(
      Object.entries(models).map(([name, one]) => [name, toActor(name, one)]),
    ),
    prompts: withTimeout(prompts, TIMEOUT),
  });

  return { stage, isAsked: () => asked > 0 };
};
