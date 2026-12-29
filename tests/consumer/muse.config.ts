// What the installed command asks with. `verify-packages.mjs` types the commands in this folder.
import { Muse, prompt } from "@priemskiyyy/muse";
import type { Model } from "@priemskiyyy/muse";
import { config } from "@priemskiyyy/muse-cli";
import { createMemoryCosts } from "@priemskiyyy/muse/mock";
import { z } from "zod";

const writer: Model = {
  price: { in: 1, out: 4 },
  ask: async () => ({
    status: "said",
    value: { title: "Moon" },
    cost: { usd: 0.0003, tokens: { in: 100, out: 50 } },
  }),
};

const muse = new Muse({
  models: { writer },
  prompts: {
    fact: prompt({
      input: z.object({ topic: z.string() }),
      output: z.object({ title: z.string() }),
      models: ["writer"],
      maxTokens: 100,
      write: ({ topic }) => `One fact about ${topic}`,
    }),
  },
  costs: createMemoryCosts(),
});

export default config({
  muse,
  examples: { fact: [{ topic: "space" }] },
  measures: { fact: { short: ({ data }) => data.title.length <= 20 } },
  runs: { writeFact: ({ ask }) => ask.fact({ topic: "moss" }) },
  good: { fact: { title: "Moon" } },
});
