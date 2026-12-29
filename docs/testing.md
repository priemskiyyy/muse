---
title: Testing
description: "Mock models, an attack with everything that models do wrong, random histories, and suites for your own adapter."
---

# Testing

Nothing here asks a real model, so nothing is paid and nothing is slow.

## One answer at a time

`createTestMuse` takes your `Muse` and gives one of the same type, whose models say what the test says. The prompts, the checks and the prices stay yours.

```ts
// src/muse.ts
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const fact = prompt({
  input: z.object({ topic: z.string() }),
  output: z.object({ title: z.string(), text: z.string().max(200) }),
  models: ["writer", "backup"],
  maxTokens: 400,
  most: { usd: 0.02 },
  write: ({ topic }) => `One fact about ${topic}`,
});

export const muse = new Muse({
  models: { writer: createMockModel().model, backup: createMockModel().model },
  prompts: { fact },
});

export const writeFact = async ({ ask }: Pick<typeof muse, "ask">) => {
  const answer = await ask.fact({ topic: "space" });

  if (answer.status !== "done") {
    return "No fact today";
  }

  return answer.data.text;
};
```

```ts
import { createTestMuse } from "@priemskiyyy/muse/testing";
import { muse, writeFact } from "src/muse";

const test = createTestMuse(muse);

test.models.writer.fail("refused");
test.models.backup.say({ title: "Moon", text: "It drifts away." });

await writeFact(test.muse); // "It drifts away."
```

`say.fact(value)` lets the first model of a prompt answer, and the type of the prompt says what fits. `models.writer` has more: `say`, `fail`, `asked` with every question that it got, and `left()` with what nobody has asked for.

`call.fact.weather(input)` lets it call one of its [tools](./tools.md#in-a-test) first.

**Many at once?** The answers come in the order of the questions. To see that each question got its own one, let the answer depend on it: `say.fact(({ say }) => ({ title: "", text: JSON.stringify(say) }))`.

In a stream a mock shows one field after the other, and a text in two steps.

`{ after: "20ms" }` makes a model slow, and `{ pause }` lets it wait in the middle of an answer, after the first piece. `{ after: promise }` makes it wait for your test, so nothing depends on how fast a machine is.

A mock with nothing left to say breaks, so a test finds out when your code asks more often than you think.

## Everything at once

`attack` runs your function once for everything that a model does wrong: with the first model of each prompt, and with all of them.

```ts
import { attack } from "@priemskiyyy/muse/testing";
import { muse, writeFact } from "src/muse";

const good = { fact: { title: "Moon", text: "It drifts away." } };

await attack({ muse, good, run: writeFact }); // []
```

It gives a list of sentences such as `every model: refused: it threw no fact`. Your function may answer whatever it wants. It may not throw, and it has to come back. When yours throws on purpose, for a queue that calls it again, catch that one error in `run`.

**It has to ask the `muse` that `run` gives it.** One that has imported its own would ask your real models, and then `attack` says that nobody was asked. `stress` does the same.

For the input that `run` gives, it also finds a prompt whose [`most` has no room for the second model](./money.md#room-for-the-second-model). Your function cannot see that, and you would see it on the day when the first model breaks.

| What a model does     |                                                      |
| --------------------- | ---------------------------------------------------- |
| `invalid`             | JSON that does not fit                               |
| `garbled`             | No JSON                                              |
| `refused`             | It does not want to                                  |
| `cut off`             | It stops in the middle                               |
| `too busy`            | A 429                                                |
| `offline`             | No line                                              |
| `broken`              | A 500                                                |
| `silent`              | It never answers                                     |
| `throws`              | Its adapter has a mistake                            |
| `wrong tool`          | It calls a tool that is not there                    |
| `dearer than it said` | It costs a thousand dollars, whatever its price says |

An [embedder](./vectors.md) is `too busy`, `offline`, `broken` or `silent`, because it has no words that could be wrong.

## Histories that nobody thought of

`stress` plays random ones. Every model may be slow, wrong or good, and `atOnce` calls of your function begin together. When something goes wrong it looks for the shortest history that does it.

```ts
import { stress } from "@priemskiyyy/muse/testing";
import { muse, writeFact } from "src/muse";

const { found } = await stress({
  muse,
  good: { fact: { title: "Moon", text: "It drifts away." } },
  run: writeFact,
  atOnce: 5,
  runs: 50,
  // What has to be true, whatever the models did.
  check: ({ results }) => {
    if (results.every((text) => text !== "")) {
      return null;
    }

    return "A fact is empty";
  },
});

found; // null
```

`found` has the `problem` and the `history`, one line for each answer, such as `fact asks writer: refused`. The same `seed` plays the same histories again.

## Real answers

`createTape` keeps what real models said, so a test can hear it again. `evaluate` says how good a prompt is, in numbers. Both have [a page of their own](./evals.md).

## A screen for every answer

`createAnswers(data)` gives one answer of every kind, for a story or a screenshot. When Muse gets another `status`, your code does not compile before it handles it, and the story has it already.

```ts
import { createAnswers } from "@priemskiyyy/muse/testing";

const answers = createAnswers({ title: "Moon" });

answers.done.data.title; // "Moon"
answers.unavailable.again.in; // "60s"
```

## A page without a server

`createMockClient` plays the server for a page, and `createPublicAnswers` gives one of everything that a stranger can hear. Both are shown on the page about [React](./react.md#tests-and-stories), and they work without React, too.

## Vectors

`createMockEmbedder` makes vectors out of the words of a text, so two texts with the same words are alike, and your test says nothing about numbers. `fail` and `asked` are the same as with a model. In a `createTestMuse` every embedder is one of these.

```ts
import { createMockEmbedder } from "@priemskiyyy/muse/mock";

const small = createMockEmbedder();

small.fail("too busy");
```

## Your own store, budget or model

`testStore`, `testCosts`, `testBudget`, `testModel` and `testEmbedder` register every law that one of these has to keep, with the `test` of your own runner. They have found every mistake that we planted, such as a lease that never ends or an SDK that tries again by itself.

```ts
import { test } from "vitest";
import { createMemoryStore } from "@priemskiyyy/muse/mock";
import { testStore } from "@priemskiyyy/muse/testing";

const store = createMemoryStore();

// Called twice for every law, as two servers open the same store.
testStore({ name: "my store", test, open: () => store });
```

Some of them need a little help from you:

- `testModel` and `testEmbedder` play a provider, so `create` builds your adapter on one that does what the scene says. `asked` gives every request as the provider got it, and a law looks whether the whole question is in there.
- `testCosts` cannot wait for a week. `write` puts in a line of another day, with one `insert`.
- `day` of a line has the type `Day`, such as `"2026-12-28"`. A database gives you any text, so check it before you hand it out, for example with `is.day` of [Noon](https://github.com/priemskiyyy/noon).
