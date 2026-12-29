import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { config } from "src/index";
import type { Config } from "src/index";
import { z } from "zod";

const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: {
    fact: prompt({
      input: z.object({ topic: z.string() }),
      output: z.object({ text: z.string() }),
      models: ["writer"],
      maxTokens: 100,
      write: ({ topic }) => topic,
    }),
    title: prompt({
      input: z.string(),
      output: z.string(),
      models: ["writer"],
      maxTokens: 100,
      write: (text) => text,
    }),
  },
});

const writeFact = async (one: typeof muse) => {
  const answer = await one.ask.fact({ topic: "space" });

  return answer.status;
};

export const mine: Config = config({
  muse,
  examples: { fact: [{ topic: "space" }], title: ["one", "two"] },
  measures: {
    fact: {
      short: ({ data, input }) => data.text.length > input.topic.length,
      judged: async ({ ask, data }) => {
        const answer = await ask.title(data.text);

        if (answer.status !== "done") {
          return null;
        }

        return answer.data === "yes";
      },
    },
  },
  runs: { writeFact },
  good: { fact: { text: "It drifts away." } },
  close: async () => {},
});

config({ muse });

// @ts-expect-error nothing goes without a Muse
config({ examples: {} });

config({
  muse,
  // @ts-expect-error there is no such prompt
  examples: { fcat: [{ topic: "space" }] },
});

config({
  muse,
  // @ts-expect-error a fact has a topic
  examples: { fact: [{ topc: "space" }] },
});

config({
  muse,
  measures: {
    // @ts-expect-error a fact has no title
    fact: { short: ({ data }) => data.title.length < 100 },
  },
});

config({
  muse,
  // @ts-expect-error a score is a number, or a yes
  measures: { fact: { short: ({ data }) => data.text } },
});

config({
  muse,
  // @ts-expect-error this is no fact, so no test may think that a model says it
  good: { fact: { txt: "It drifts away." } },
});

config({
  muse,
  runs: {
    // @ts-expect-error a run gets a Muse, and nothing else
    writeFact: (one: typeof muse, topic: string) => one.ask.fact({ topic }),
  },
});
