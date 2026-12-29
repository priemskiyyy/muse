import { Muse, prompt } from "@priemskiyyy/muse";
import type { Model } from "@priemskiyyy/muse";
import { createMemoryCosts } from "@priemskiyyy/muse/mock";
import { z } from "zod";

/** A model that knows one fact. */
const writer: Model = {
  price: { in: 1, out: 4 },
  ask: async ({ prompt: name }) => ({
    status: "said",
    value:
      name === "fact"
        ? { title: "Moon", text: "It drifts away." }
        : { value: "Moon" },
    cost: { usd: 0.0003, tokens: { in: 100, out: 50 } },
  }),
};

export const muse = new Muse({
  models: { writer },
  prompts: {
    fact: prompt({
      input: z.object({ topic: z.string(), long: z.number().optional() }),
      output: z.object({ title: z.string(), text: z.string() }),
      models: ["writer"],
      maxTokens: 100,
      most: { usd: 0.01 },
      write: ({ topic }) => `One fact about ${topic}`,
    }),
  },
  costs: createMemoryCosts(),
});

export const writeFact = async ({ ask }: typeof muse) => {
  const answer = await ask.fact({ topic: "space" });

  if (answer.status !== "done") {
    return "No fact today";
  }

  return answer.data.text;
};
