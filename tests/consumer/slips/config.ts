// TS2353 'fcat' does not exist
import { Muse, prompt } from "@priemskiyyy/muse";
import { config } from "@priemskiyyy/muse-cli";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { z } from "zod";

const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: {
    fact: prompt({
      input: z.string(),
      output: z.string(),
      models: ["writer"],
      maxTokens: 100,
      write: (topic) => topic,
    }),
  },
});

export default config({ muse, examples: { fcat: ["space"] } });
