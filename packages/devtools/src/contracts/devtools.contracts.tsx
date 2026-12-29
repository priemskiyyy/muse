import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { MuseDevtools } from "src/index";
import { MuseDevtools as ReactDevtools } from "src/react";
import { watch } from "src/server";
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
  },
});

// A Muse goes in as it is, whatever its prompts are.
new MuseDevtools({ muse }).mount(document.body);
new MuseDevtools({ url: "/muse-devtools" });

export const far = <ReactDevtools url="/muse-devtools" />;
export const near = <ReactDevtools muse={muse} />;

watch({ muse, allow: () => true });
watch({ muse, allow: async ({ headers }) => headers.has("cookie") });

// @ts-expect-error it has to know where the questions are
new MuseDevtools({});

// @ts-expect-error there is one place for them, and not two
new MuseDevtools({ muse, url: "/muse-devtools" });

// @ts-expect-error a component needs one, too
export const nowhere = <ReactDevtools />;

// @ts-expect-error nobody has said who may see your prices
watch({ muse });

// @ts-expect-error an answer that is only nearly a yes is none
watch({ muse, allow: () => "yes" });
