---
title: Getting started
description: "From nothing to a checked answer: a prompt, two models, a limit for the money, and a test."
---

# Getting started

> Not published yet. Once it is:

```sh
pnpm add @priemskiyyy/muse zod
```

Muse needs Node 22.18 or newer, or any other place with `fetch` and `crypto`. The schema can be from any library that speaks [Standard Schema](https://standardschema.dev) and can say itself as JSON Schema, such as Zod since 4.2.

## Write the question

```ts
// src/prompts.ts
import { z } from "zod";
import { prompt, say, untrusted } from "@priemskiyyy/muse";

export const fact = prompt({
  // What you give. Somebody else may have typed it, so it is checked, too.
  input: z.object({ topic: z.string().min(1) }),
  // What you get.
  output: z.object({ title: z.string(), text: z.string().max(200) }),
  // The first one is asked first. The next one is for when it could not.
  models: ["writer", "backup"],
  // For all attempts together. Before each of them, Muse looks whether it fits.
  most: { usd: 0.02 },
  maxTokens: 400,
  timeout: "20s",
  write: ({ topic }) => [say("One surprising fact about"), untrusted(topic)],
});
```

The names of the models are yours: `writer`, not the name of a product. So you can change what is behind one without touching a prompt.

## Say who answers

```ts
// src/muse.ts
import { Muse } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { fact } from "src/prompts";

export const muse = new Muse({
  models: { writer: createMockModel().model, backup: createMockModel().model },
  prompts: { fact },
});
```

These two are mocks, so nothing here costs money. [Real models](./models.md) come from the AI SDK or from TanStack AI. A model that is in a prompt and not in `models` does not compile. A price that is none, a duration without a unit, or an output that no model can be told are refused here, and not when the first user comes.

## Ask

```ts
import { muse } from "src/muse";

const answer = await muse.ask.fact({ topic: "space" });

if (answer.status === "done") {
  console.log(answer.data.title);
}

console.log(answer.status, answer.cost.usd);
```

[Answers](./answers.md) has everything that can come back.

## Look at what happened

```ts
import { muse } from "src/muse";

for (const { attempts, cost, prompt, status, took } of muse.diagnostics.get()) {
  console.log(prompt, status, `${took} ms`, cost.usd, attempts.length);
}
```

The last hundred questions are there, with every attempt and its cost. No text of a question or an answer is in them, so you can log them. `muse.diagnostics.subscribe` tells you when there is a new one.

## Test it

```ts
import { attack } from "@priemskiyyy/muse/testing";
import { muse } from "src/muse";

const problems = await attack({
  muse,
  good: { fact: { title: "Moon", text: "It drifts away." } },
  run: async ({ ask }) => (await ask.fact({ topic: "space" })).status,
});

problems; // []
```

That was your function with everything that a model does wrong, and nobody was asked for it. [Testing](./testing.md) has more.
