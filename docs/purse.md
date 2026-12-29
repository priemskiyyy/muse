---
title: Money that lasts
description: "Budgets that survive a restart, and customers who pay for good answers, with Purse."
---

# Money that lasts

`muse.budget({ usd: 0.5 })` lives in memory, for one run or one request. Two things need more than that: a limit for the whole month over all servers, and customers who pay for what they ask. Both are balances, and [Purse](https://github.com/priemskiyyy/purse) keeps those.

```ts
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { purse, usd } from "@priemskiyyy/muse-purse";
import { memory, monthly, Purse } from "@priemskiyyy/purse";

const books = new Purse({
  owners: ["app", "user"],
  units: {
    // Whole millionths of a dollar. Fifty dollars every month.
    micros: { allow: monthly(usd(50)) },
    credits: {},
  },
  // One in your database, once it is real.
  store: memory(),
});

const fact = prompt({
  input: z.object({ topic: z.string() }),
  output: z.object({ text: z.string() }),
  models: ["writer"],
  maxTokens: 400,
  write: ({ topic }) => `One fact about ${topic}`,
});

const writer = createMockModel();
const muse = new Muse({ models: { writer: writer.model }, prompts: { fact } });

const app = books.for({ type: "app", id: "muse" });
const ada = books.for({ type: "user", id: "ada" });

await ada.credits.give(20, { for: "order:1", until: null });

const { ask } = muse.budget(
  purse({ own: app.micros, customer: ada.credits, price: 5 }),
);

writer.say({ text: "The Moon drifts away." });

await ask.fact({ topic: "space" });

await ada.credits.left(); // 15
await app.micros.left(); // 49999700
```

## Who pays for what

|                                            | `own`: your money                                 | `customer`: theirs |
| ------------------------------------------ | ------------------------------------------------- | ------------------ |
| A good answer                              | What it cost                                      | The `price`        |
| An answer that breaks a rule of the schema | What it cost, because the provider bills          | Nothing            |
| `refused`, `cut off`                       | What it cost                                      | Nothing            |
| `unavailable`                              | Mostly nothing. The worst price when nobody knows | Nothing            |
| Your server dies in the middle             | The worst price, for 31 days                      | Nothing            |
| The database goes away before they pay     | The worst price                                   | Nothing            |

In the last case `ask` throws what the database has thrown. Nobody gets an answer that they could not pay for.

Nobody can say what a server had spent that died in the middle. So your money stays held for as long as the longest month, and theirs comes back after ten minutes. A prompt of a customer with a longer `timeout` than that may find their money gone when it ends.

The worst price of a question is held before a model is asked, on both sides. When one of the two has too little, nobody is asked, the other one keeps everything, and the answer is `too expensive` because of the `budget`.

`price` is a number of units, or a function of what the answer has cost in dollars: `(usd) => Math.ceil(usd * 2_000)`. It is called with the worst price first, so that the customer can never owe you. Without a `price` their balance counts millionths of a dollar, too.

## Good to know

- **Purse does not wait in a line.** With `muse.budget({ usd })`, a question waits for money that another one will give back. A database cannot tell it when that happens, so it hears `too expensive` at once. Leave some room above the worst price of what runs at the same time.
- **Every attempt has a line in the books**, with the name of the prompt: `app.micros.used({ last: "30d" })` says what each prompt has cost.
- **`usd(50)` is 50 dollars** in whole millionths, rounded down, because it is a limit.
- One of the two is enough. `purse({ own })` is a limit for you, and `purse({ customer, price })` is a shop.

A budget without Purse is anything with a `spend`, and [`testBudget`](./testing.md#your-own-store-budget-or-model) checks yours.
