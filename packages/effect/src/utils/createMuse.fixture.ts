import { Muse, prompt, untrusted } from "@priemskiyyy/muse";
import type { Store } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { z } from "zod";

/** A `Muse` with two models that the test directs. */
export const createMuse = ({ store }: { store?: Store } = {}) => {
  const writer = createMockModel();
  const backup = createMockModel();

  const muse = new Muse({
    models: { writer: writer.model, backup: backup.model },
    prompts: {
      fact: prompt({
        input: z.object({ topic: z.string().min(1) }),
        output: z.object({ title: z.string(), text: z.string() }),
        models: ["writer", "backup"],
        maxTokens: 100,
        most: { usd: 0.02 },
        write: ({ topic }) => {
          if (topic === "a mistake") {
            throw new RangeError("a mistake in `write`");
          }

          return [untrusted(topic)];
        },
      }),
      length: prompt({
        input: z.string(),
        output: z.object({
          text: z.string().transform((text) => text.length),
        }),
        models: ["writer"],
        maxTokens: 100,
        write: (text) => text,
      }),
    },
    ...(store === undefined ? {} : { store }),
  });

  return { backup, muse, writer };
};
