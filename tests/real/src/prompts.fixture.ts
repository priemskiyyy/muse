import { image, prompt, say, tool } from "@priemskiyyy/muse";
import { createPicture } from "src/createPicture.fixture";
import { z } from "zod";

// A model may think first, and that counts, too.
const ROOM = 3_000;

const city = z.object({ city: z.string() });

export const prompts = {
  fact: prompt({
    input: z.object({ topic: z.string() }),
    output: z.object({ title: z.string().max(200), text: z.string().max(900) }),
    models: ["writer"],
    maxTokens: ROOM,
    write: ({ topic }) =>
      `One surprising fact about ${topic}, in two sentences.`,
  }),

  /** Everything that a provider may refuse in a schema, and that Muse says it can take. */
  card: prompt({
    input: city,
    output: z.object({
      name: z.string().min(1).max(80),
      slug: z.string().regex(/^[a-z-]+$/),
      founded: z.iso.date().nullable(),
      size: z.enum(["small", "big"]),
      stars: z.int().min(1).max(5),
      tags: z.array(z.string()).min(1).max(4),
      motto: z.string().optional(),
      language: z.string().default("unknown"),
      ways: z.array(
        z.discriminatedUnion("by", [
          z.object({ by: z.literal("foot"), minutes: z.int().optional() }),
          z.object({ by: z.literal("train"), line: z.string().nullable() }),
        ]),
      ),
    }),
    models: ["writer"],
    maxTokens: ROOM,
    write: ({ city }) =>
      [
        `Describe the city ${city} for a card.`,
        "Name one way into the center on foot and one by train.",
        "Leave out how long it takes, the line and the motto. You do not know them.",
      ].join(" "),
  }),

  weather: prompt({
    input: city,
    output: z.object({ degrees: z.number() }),
    models: ["writer"],
    maxTokens: ROOM,
    tools: {
      measure: tool({
        about: "The temperature in a city right now",
        input: z.object({ city: z.string(), unit: z.string().optional() }),
        // Nobody guesses this one, so whoever says it has asked.
        run: () => ({ degrees: -73.4 }),
      }),
    },
    // Without it, three of three models on OpenRouter made something up.
    mustLookUp: true,
    write: ({ city }) => `How warm is it in ${city}? Look it up.`,
  }),

  short: prompt({
    input: z.object({ topic: z.string() }),
    output: z.object({ text: z.string() }),
    models: ["writer"],
    // OpenAI takes no less.
    maxTokens: 16,
    write: ({ topic }) => `Write five hundred words about ${topic}.`,
  }),

  color: prompt({
    input: z.null(),
    output: z.object({ color: z.enum(["red", "green", "blue"]) }),
    models: ["writer"],
    maxTokens: ROOM,
    write: () => [
      say("Which color has this?"),
      image(createPicture([220, 0, 0])),
    ],
  }),

  nobody: prompt({
    input: z.object({ topic: z.string() }),
    output: z.object({ text: z.string() }),
    models: ["nobody"],
    maxTokens: ROOM,
    write: ({ topic }) => `A word about ${topic}.`,
  }),
};
