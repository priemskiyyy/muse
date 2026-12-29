// TS2375 a prompt asks a model that only makes vectors
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockEmbedder, createMockModel } from "@priemskiyyy/muse/mock";
import { z } from "zod";

export const muse = new Muse({
  models: {
    writer: createMockModel().model,
    small: createMockEmbedder().model,
  },
  prompts: {
    fact: prompt({
      input: z.string(),
      output: z.string(),
      models: ["small"],
      maxTokens: 100,
      write: (topic) => topic,
    }),
  },
});
