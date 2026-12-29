import { image } from "src/utils/image";
import { prompt } from "src/utils/prompt";
import { say } from "src/utils/say";
import { untrusted } from "src/utils/untrusted";
import { z } from "zod";

/** The prompts of all laws. `day` has a transform, which must not run twice. */
export const prompts = {
  fact: prompt({
    input: z.object({ topic: z.string().min(1) }),
    output: z.object({ title: z.string(), text: z.string().max(40) }),
    models: ["writer", "backup"],
    maxTokens: 100,
    most: { usd: 0.01 },
    // Long enough for a machine that has a lot to do. Whoever tests silence plays the time.
    timeout: "4s",
    write: ({ topic }) => `One fact about ${topic}`,
  }),
  cut: prompt({
    input: z.string(),
    output: z.enum(["keep", "drop"]),
    models: ["writer"],
    maxTokens: 100,
    most: { usd: 0.01 },
    write: (scene) => scene,
  }),
  shorter: prompt({
    input: z.object({ text: z.string() }),
    output: z.object({ text: z.string() }),
    models: ["writer"],
    maxTokens: 100,
    repair: 1,
    checks: [
      ({ data, input }) => {
        if (data.text.length < input.text.length) {
          return null;
        }

        return "It is not shorter";
      },
    ],
    write: ({ text }) => [say("Make it shorter"), untrusted(text)],
  }),
  look: prompt({
    input: z.object({ photo: z.string() }),
    output: z.object({ what: z.string() }),
    models: ["writer"],
    maxTokens: 100,
    most: { usd: 0.02 },
    write: ({ photo }) => [image(photo)],
  }),
  day: prompt({
    input: z.string(),
    output: z.object({ day: z.string().transform((text) => text.length) }),
    models: ["writer"],
    maxTokens: 100,
    write: (text) => text,
  }),
};
