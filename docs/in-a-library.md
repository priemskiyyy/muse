---
title: In your own library
description: "How a library or a tool asks a model with Muse, while the app brings the model, the key and the money."
---

# In your own library

A library that asks a model has a problem that an app does not have. It does not know which model, it has no key, and it spends the money of somebody else. So it writes the question, and the app brings the rest.

**Take a `Model` and a `Budget`, and make a `Muse` of your own inside.** Both are small types, so the app chooses the SDK, the price and the limit. Your prompt, its schema and its checks stay yours.

```ts
// src/createTranslator.ts
import { z } from "zod";
import { Muse, prompt, say, untrusted } from "@priemskiyyy/muse";
import type { Budget, Model } from "@priemskiyyy/muse";

const translate = prompt({
  input: z.object({ to: z.string(), texts: z.array(z.string()) }),
  output: z.object({ texts: z.array(z.string()) }),
  models: ["first", "second"],
  maxTokens: 8_000,
  timeout: "2m",
  checks: [
    ({ data, input }) => {
      if (data.texts.length === input.texts.length) {
        return null;
      }

      return `There are ${input.texts.length} texts, and you wrote ${data.texts.length}`;
    },
  ],
  write: ({ to, texts }) => [
    say(`Translate each text of this list into ${to}, and keep the order:`),
    untrusted(JSON.stringify(texts)),
  ],
});

type TranslatorOptions = {
  /** Asked first. */
  model: Model;
  /** Asked when the first one could not. Without it that is the first one again. */
  backup?: Model;
  /** Pays for everything. */
  budget?: Budget;
};

export const createTranslator = ({
  model,
  backup = model,
  budget,
}: TranslatorOptions) => {
  const { ask, diagnostics } = new Muse({
    models: { first: model, second: backup },
    prompts: { translate },
    ...(budget !== undefined && { budget }),
  });

  return { translate: ask.translate, diagnostics };
};
```

- **Give the answer back as it is,** with its `status`. Whoever calls you can say what an expensive or a refused answer means there, and you cannot. A library that throws, or that says `null`, takes that away.
- **Give `diagnostics` out, too.** Nobody likes a library that spends money in silence. There is no text in them.
- **Muse is a peer dependency,** `"@priemskiyyy/muse": ">=0.3.0 <0.4"`. With a copy of its own your library would throw another `MuseError` than the one that the app knows.
- **Do not take a whole `Muse`.** Then your prompts would have to be in the app, with the names of its models.
- **When somebody might want your library without a model,** ask for a function and not for Muse. The next part shows how that looks from the other side.

## A tool that takes a function

[Gloss](https://github.com/priemskiyyy/gloss) translates the texts of an app, and `gloss.config.ts` wants a `model` for that: a function that gets a list of texts and gives back the ones that it has translated. What is missing or wrong is asked for once more, and a person looks at the rest. That function is a good place for Muse.

```ts
import { createBudget } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { createTranslator } from "src/createTranslator";

/** What Gloss gives. The real type is `Model` of `@priemskiyyy/gloss-cli`. */
type Task = { to: string; texts: { id: string; text: string }[] };

const { translate } = createTranslator({
  // In your config, `ai(…)` or `tanstack(…)` with its price.
  model: createMockModel().model,
  // For one run of the command.
  budget: createBudget({ usd: 2 }),
});

export const model = async ({
  to,
  texts,
}: Task): Promise<{ [id: string]: string }> => {
  const answer = await translate({ to, texts: texts.map(({ text }) => text) });

  if (answer.status !== "done") {
    // Gloss says itself which texts are missing.
    console.error(`No translation: ${answer.status}`);

    return {};
  }

  return Object.fromEntries(
    texts.flatMap(({ id }, index) => {
      const words = answer.data.texts[index];

      return words === undefined ? [] : [[id, words]];
    }),
  );
};
```

Two dollars for a run, a list that has as many texts as before, and a second model when the first one is busy. Without Muse each of these would be your own code in the config.

## Test it

Your users have to test their app, and you have to test yourself. `createMockModel` is a `Model`, so both do it the same way:

```ts
// src/createTranslator.test.ts
import { createMockModel } from "@priemskiyyy/muse/mock";
import { expect, test } from "vitest";
import { createTranslator } from "src/createTranslator";

test("a list that lost a text is not taken", async () => {
  const first = createMockModel();
  const backup = createMockModel();

  const { translate } = createTranslator({
    model: first.model,
    backup: backup.model,
  });

  first.say({ texts: ["Hallo"] });
  backup.say({ texts: ["Hallo", "Danke"] });

  const answer = await translate({ to: "de", texts: ["Hello", "Thanks"] });

  expect(answer).toMatchObject({
    status: "done",
    data: { texts: ["Hallo", "Danke"] },
  });
});
```
