---
title: Paid once
description: "One answer for one purpose: how for and a store keep two servers from paying for the same question."
---

# Paid once

A person presses twice. A queue delivers a job again. Two servers wake up for the same user. Each time you would pay for a second answer, and the two would not even be the same.

`for` says what an answer is for. **One `for` has one answer and is paid once, however often somebody asks.**

```ts
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMemoryStore, createMockModel } from "@priemskiyyy/muse/mock";

const fact = prompt({
  input: z.object({ topic: z.string() }),
  output: z.object({ text: z.string() }),
  models: ["writer"],
  maxTokens: 400,
  write: ({ topic }) => `One fact about ${topic}`,
});

const writer = createMockModel();

const muse = new Muse({
  models: { writer: writer.model },
  prompts: { fact },
  // One in your database, once it is real. See "Where answers are kept".
  store: createMemoryStore(),
});

writer.say({ text: "The Moon drifts away." });

const first = await muse.ask.fact({ topic: "space" }, { for: "fact:ada:42" });
const again = await muse.ask.fact({ topic: "space" }, { for: "fact:ada:42" });

first.status; // "done"
again.status; // "done"
writer.asked.length; // 1
```

- **In one process** the second one joins the first and gets the same answer. The model stops only when the last of them has left. This works without a store, too.
- **On another server** it is `running`, with an `until`. Ask again then, or a little earlier.
- **Only a good answer is kept.** After every other one the next question asks again.
- **The answer is checked again** when it comes out of the store, by the schema and by the `checks`. If one of them has changed and does not take it any more, it is asked and paid once more. So a check has to say the same about the same answer, and not look at the clock.
- **One `for` is one question.** With another input it is a `MuseError`, because one of the two would get the answer to the other.

One of those who wait gets the bill. The others have a cost of 0, so adding up the costs of all answers gives what you paid. They get the same `data`, too, so do not write into it.

With [budgets](./money.md#a-budget-for-many-questions) of their own, the budget of the first one pays for all, also when that one leaves before the end. When it has not enough, the next one asks again with its own.

## Which name

The prompt is a part of it already, so `muse.ask.fact` and `muse.ask.cut` never meet. That is why the name of a prompt has no `:` in it. Put in who it is for and which one: `fact:ada:42`, or the id of the job. Not the time, and nothing random.

With `for`, the input has to be plain: text, numbers, lists, objects, and dates. A `Map` or an instance of a class cannot be compared, and Muse says so.

## What a store knows

There is one for [PostgreSQL and one for D1](./stores.md). It gets the `for`, a fingerprint of the input, and the answer as the model said it. **It does not get the question.** The answer may still be private, so treat it like everything else in your database.

A server takes the question for as long as one attempt may last and thirty seconds more. If it dies, the next one can ask after that. If it is slow and lost the question to somebody else, it asks nobody any more, and it cannot write over the new answer.

When the store breaks before anybody was asked, that is an error, and nothing was paid. When it breaks after the model has answered, or says nothing for five seconds, you still get the answer, and `diagnostics` says `store: "broken"`. A stop does not wait for a store.
