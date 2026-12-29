import { Muse, prompt, untrusted } from "@priemskiyyy/muse";
import type { Client } from "@priemskiyyy/muse/client";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { serve } from "@priemskiyyy/muse/server";
import { z } from "zod";

const { model } = createMockModel();

const muse = new Muse({
  models: { writer: model },
  prompts: {
    fact: prompt({
      input: z.object({ topic: z.string().min(1) }),
      output: z.object({ title: z.string(), text: z.string() }),
      models: ["writer"],
      maxTokens: 100,
      write: ({ topic }) => [untrusted(topic)],
    }),
    poem: prompt({
      input: z.object({ topic: z.string() }),
      output: z.string(),
      models: ["writer"],
      maxTokens: 100,
      write: ({ topic }) => [untrusted(topic)],
    }),
  },
});

/** The server of an app. The tests only take its type, as a page does. */
export const server = serve({ muse, open: ["fact", "poem"] });

declare module "src/types/Register" {
  interface Register {
    muse: Client<typeof server>;
  }
}
