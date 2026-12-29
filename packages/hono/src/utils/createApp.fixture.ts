import { Muse, prompt, untrusted } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { z } from "zod";

/** An app with one prompt for everybody and one that is only for itself. */
export const createApp = () => {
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
        write: ({ topic }) => [untrusted(topic)],
      }),
      own: prompt({
        input: z.string(),
        output: z.string(),
        models: ["writer"],
        maxTokens: 100,
        write: (text) => text,
      }),
    },
  });

  return { backup, muse, writer };
};
