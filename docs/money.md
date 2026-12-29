---
title: Money
description: "How a question never costs more than you allow, what a budget is, and why an unknown price is not zero."
---

# Money

**What was spent and the worst price of the next attempt are never above `most`.** Muse adds that up before it asks, and not after the bill came.

```ts
import { z } from "zod";
import { prompt } from "@priemskiyyy/muse";

export const fact = prompt({
  input: z.object({ topic: z.string() }),
  output: z.object({ text: z.string() }),
  models: ["writer", "backup"],
  // For all attempts of one question together.
  most: { usd: 0.02 },
  // Without it nobody can say what an answer may cost, so it is not optional.
  maxTokens: 400,
  write: ({ topic }) => `One fact about ${topic}`,
});
```

## The worst price

A model writes `maxTokens` at most. What it reads is counted in bytes, because a token has at least one: the text, the schema, and 500 more for what an SDK writes around them. A picture costs what `price.image` says, and where a provider keeps tokens, the dearest price of `price.cache` counts. With [tools](./tools.md#what-it-costs), every step is in it. So the worst price is often three or four times the real one, and that is what it is for. The real one is in `cost` afterwards.

`muse.quote` says it without asking anybody:

```ts
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const fact = prompt({
  input: z.object({ topic: z.string() }),
  output: z.object({ text: z.string() }),
  models: ["writer"],
  maxTokens: 400,
  write: ({ topic }) => `One fact about ${topic}`,
});

const muse = new Muse({
  models: {
    // Dollars for a million tokens.
    writer: createMockModel({ price: { in: 1, out: 4 } }).model,
  },
  prompts: { fact },
});

const [quote] = await muse.quote.fact({ topic: "space" });

quote?.model; // "writer"
(quote?.most?.usd ?? 0) < 0.003; // true
```

## Room for the second model

When the first model breaks or says nothing, nobody knows what it has cost, so its worst price counts. **`most` has to be more than the worst prices of all models together,** or there is nothing left for the second one in the moment that it is there for. The longest input counts, so give the texts in it a `max`.

`quote` says these prices for the first attempt of each model. After a `repair` a model reads its last answer, too, so that attempt costs a little more. [`attack`](./testing.md#everything-at-once) finds a `most` that is too small.

## What nobody knows

A price may be unknown, and a line may break before the provider said what it took. Then the cost is `null`. **It is never 0**, because then a sum would look right and be wrong.

- A model without a price is not asked where there is a limit. The answer is `too expensive`, because of `no price`.
- An attempt whose cost nobody knows counts as its worst price, in `most` and in a budget.
- One `null` makes the whole `cost` of an answer `null`. The `attempts` still have the parts.

Muse has no list of prices. They change, they are different for each contract, and a wrong one is worse than none. You write them where you make a model, or the provider sends them.

## A budget for many questions

```ts
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const cut = prompt({
  input: z.string(),
  output: z.enum(["keep", "drop"]),
  models: ["editor"],
  maxTokens: 100,
  write: (scene) => `Keep this scene or drop it?\n${scene}`,
});

const editor = createMockModel();
const muse = new Muse({ models: { editor: editor.model }, prompts: { cut } });
const scenes = Array.from({ length: 20 }, (_, index) => `Scene ${index}`);

for (const _ of scenes) {
  editor.say("keep");
}

const video = muse.budget({ usd: 0.5 });
const answers = await Promise.all(scenes.map((scene) => video.ask.cut(scene)));

answers.every(({ status }) => status === "done"); // true
video.budget.spent() < 0.0061; // true
```

A budget holds the worst price of every question that runs, and gives back what was not needed. So with twenty at once there may be nothing left for the last ones, although most of it comes back in a second. They wait for that, and hear `too expensive` only when there is really nothing to wait for.

`createBudget({ usd })` makes one that two `Muse` share. It lives in memory, for one run or one request. **Money that has to survive a restart belongs into a database.** [With Purse](./purse.md) it does, and your customers can pay for their answers. A budget is anything with a `spend`, so you can also write one, and `testBudget` checks it. `joinBudgets(one, other)` makes one budget out of two that both have to pay.

## A limit for everything

A `Muse` takes a budget, too. Then every question is paid from it, however somebody asks. A budget of `muse.budget()` pays beside it, so both have to have enough. One that is given twice, here and there, pays once.

```ts
import { z } from "zod";
import { createBudget, Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const writer = createMockModel();
const day = createBudget({ usd: 20 });

const muse = new Muse({
  models: { writer: writer.model },
  prompts: {
    title: prompt({
      input: z.string(),
      output: z.string(),
      models: ["writer"],
      maxTokens: 50,
      write: (text) => `A title for this:\n${text}`,
    }),
  },
  budget: day,
});

writer.say("The moon");

const page = muse.budget({ usd: 0.1 });

await page.ask.title("It drifts away.");

page.budget.spent(); // 0.0003
day.spent(); // 0.0003
```

This one is for one process, and a restart begins again at 0. [With Purse](./purse.md) it is for all of your servers, and stays.

## How it is counted

Everything is counted in whole millionths of a dollar. A cost is rounded up, and a limit is rounded down.

## What every prompt costs

`diagnostics` has the last hundred questions of this process. To know what last week was, give the `Muse` a place for it:

```ts
import { createMemoryCosts, createMockModel } from "@priemskiyyy/muse/mock";
import { Muse, prompt } from "@priemskiyyy/muse";
import { z } from "zod";

const writer = createMockModel();
// For a test. `muse-postgres` and `muse-d1` have one that stays.
const costs = createMemoryCosts();

const muse = new Muse({
  models: { writer: writer.model },
  prompts: {
    title: prompt({
      input: z.string(),
      output: z.string(),
      models: ["writer"],
      maxTokens: 50,
      write: (text) => `A title for this:\n${text}`,
    }),
  },
  costs,
});

writer.say("The moon");
await muse.ask.title("It drifts away.");

const [line] = await costs.read({ days: 7 });

line?.prompt; // "title"
line?.model; // "writer"
line?.micro; // 300
```

There is one line for each day, prompt and model: how many attempts there were, and what they cost together, in millionths of a dollar. **`unknown` is the number of attempts whose cost nobody knows.** It is not in the sum, so with ten unknown ones more was spent than it says.

Every attempt counts, also the ones that went wrong, and the ones before a check of yours has thrown. It is written before you get the answer, so a function in the cloud that ends right after it has written it, too. When the database is away you get your answer all the same, after five seconds at most, and `costs` in the diagnostics says `broken`.

[Here](./stores.md#what-every-prompt-has-cost) is the one for your database.
