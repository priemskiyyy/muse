import type { Model } from "src/types/Model";
import type { Models } from "src/types/Models";
import { isEmbedder } from "src/utils/internal/isEmbedder";
import { toModel } from "src/utils/internal/toModel";
import { verifyPrice } from "src/utils/internal/verifyPrice";

type Askable = { [name: string]: Model };

/** The ones that answer prompts, and the ones that make vectors. Refuses a price that is none. */
export const splitModels = (all: Models) => {
  const models: Askable = {};
  const embedders: Askable = {};

  for (const [name, one] of Object.entries(all)) {
    const [group, model] = isEmbedder(one)
      ? [embedders, toModel(one)]
      : [models, one];

    verifyPrice(name, model);
    group[name] = model;
  }

  return { models, embedders };
};
