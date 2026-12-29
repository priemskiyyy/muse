---
title: Texts that say the same
description: "muse.embed turns texts into vectors, with the same prices and the same second model, and findRepeats finds the texts that say the same."
---

# Texts that say the same

A model that writes one fact a day writes the same fact again after a month, in other words. No schema can see that. A vector can: a list of numbers that a model makes out of a text, and two texts that say the same have nearly the same one.

`muse.embed` asks for vectors as `muse.ask` asks for answers: with a price, a limit, a second model and an answer that you handle.

```ts
import { findRepeats, Muse } from "@priemskiyyy/muse";
import { createMockEmbedder } from "@priemskiyyy/muse/mock";

const small = createMockEmbedder();
const backup = createMockEmbedder();

const muse = new Muse({
  models: { small: small.model, backup: backup.model },
  prompts: {},
});

const facts = [
  "The Moon drifts away from the Earth",
  "Bees dance to show the way",
  "The Moon drifts away from the Earth slowly",
];

const answer = await muse.embed(facts, {
  models: ["small", "backup"],
  most: { usd: 0.001 },
});

const vectors = answer.status === "done" ? answer.data : [];
const [repeat] = findRepeats(vectors, { from: 0.9 });

repeat?.index; // 2
repeat?.of; // 0
```

What can come back is `done`, `too expensive` and `unavailable`, and `stopped` when you gave a `signal`. The other ones cannot happen, so they are not in the type. `muse.budget(…)` has an `embed`, too.

## A real one

Embedders stand in `models` beside the others. A prompt cannot ask one of them, and `muse.embed` cannot ask a model that writes: both are errors before anything runs.

```ts
import { openai } from "@ai-sdk/openai";
import { Muse } from "@priemskiyyy/muse";
import { aiEmbedder } from "@priemskiyyy/muse-ai";

export const muse = new Muse({
  models: {
    small: aiEmbedder({
      model: openai.embedding("text-embedding-3-small"),
      // It reads, and it writes nothing, so there is one price.
      price: { in: 0.02 },
    }),
  },
  prompts: {},
});
```

There is none for TanStack AI. The clients in its adapters ask again by themselves when a provider is busy, and `embed` has no place where Muse could see that. [Write your own](./adapters.md#an-embedder) when you need another provider.

## Good to know

- **Vectors of two models cannot be compared**, not even of two sizes of one model. So one model makes all vectors of a call, and the second one begins from the start. The answer says in `model` who it was. When you save a vector, save that name with it, and ask only that model for the next ones.
- **`from` depends on the model.** For one of them 0.8 is the same sentence, and for another one it is any two texts about animals. Take twenty pairs of yours, look at the `likeness`, and choose.
- **The first one stays.** `of` is always a text that repeats nobody. So with a chain of texts, where each is a little different from the last, you do not lose all but one.
- **An empty text is a mistake of yours**, and a `MuseError`. A provider would refuse the others with it.
- **`findRepeats` compares each with all others.** That takes a blink for a thousand texts. For a search in a million, let a database do it. Muse has none.
