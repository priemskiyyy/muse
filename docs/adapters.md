---
title: Your own adapter
description: "How to connect a provider, a budget or a database that Muse does not know."
---

# Your own adapter

Muse writes no adapter for a single provider. The SDKs have those, and they change every month. If you need one that no SDK has, it is a function that asks once.

```ts
import { priceTokens } from "@priemskiyyy/muse";
import type { Model, Price, Said } from "@priemskiyyy/muse";

type Reply = { json: unknown; used: { in: number; out: number } };

export const house = ({
  price,
  url,
}: {
  price: Price;
  url: string;
}): Model => ({
  price,
  ask: async ({ json, maxTokens, say, signal }): Promise<Said> => {
    const response = await fetch(url, {
      method: "POST",
      body: JSON.stringify({ say, schema: json, maxTokens }),
      signal,
    });

    if (response.status === 429) {
      return {
        status: "unavailable",
        because: "too busy",
        again: { in: "60s" },
        // A provider takes nothing for a no.
        cost: { usd: 0, tokens: null },
      };
    }

    const { json: value, used }: Reply = await response.json();

    return {
      status: "said",
      value,
      cost: { usd: priceTokens(price, used), tokens: used },
    };
  },
});
```

## The rules

- **Ask once.** An SDK that tries again by itself spends money that Muse does not count. Switch that off.
- **Say what was paid**, also for `refused`, `cut off` and `garbled`. Where nobody knows, it is `null` and never 0.
- **Look why it ended before you look at the answer.** One that was cut off is broken JSON, too, and that is not why.
- **Hand the `signal` on**, or the model goes on writing for nobody.
- **Send the schema as it is.** It has every field, and `null` says that one is missing. Muse takes that `null` out again, also in what you give to `partial`.
- **Call `partial`** while the model writes, if it is there. It gets everything so far, not the last piece.

## Tools

`tools: true` says that your adapter can offer [tools](./tools.md) to the model. Without it, Muse refuses a prompt that has some.

The question has `tools` then:

- `list` is what the model may call, with a JSON Schema for each input.
- `rounds` is what it has called so far. Each one has the `results`, and the `turn` that you gave.
- `look` is what the model does now. It `may` call something, or answer. It `must` call something: then leave the schema out, because some models never call anything when they get one. It is `done` when no calls are left, and has to answer.

When the model calls something, answer with `called`, and run nothing yourself:

```ts
import type { Said } from "@priemskiyyy/muse";

export const said: Said = {
  status: "called",
  calls: [{ id: "call-1", name: "weather", input: { city: "Berlin" } }],
  // Whatever you need to show the model its own words again. Muse does not look into it.
  turn: { role: "assistant", signature: "c2ln" },
  cost: { usd: 0.0003, tokens: { in: 100, out: 50 } },
};
```

One call of `ask` is one request, or Muse would not know what a step costs. One exception fits into the worst price. A provider may be unable to take tools and a schema at once, as Groq and Cloudflare are with TanStack AI. Then an answer without a call takes a second request for its shape. Add up both costs, and ask only once when `look` is `done`. `testModel` has a law for all of this, and it plays only for an adapter with `tools: true`.

## An embedder

One that [makes vectors](./vectors.md) has `embed` in place of `ask`. The rules are the same. It gives one vector for each text, in the same order, and Muse refuses everything else.

```ts
import { toUnavailable } from "@priemskiyyy/muse";
import type { Embedder } from "@priemskiyyy/muse";

type Reply = { vectors: number[][]; tokens: number };

export const houseVectors = (url: string): Embedder => ({
  price: { in: 0.02 },
  embed: async ({ signal, texts }) => {
    const response = await fetch(url, {
      method: "POST",
      body: JSON.stringify({ texts }),
      signal,
    });

    if (!response.ok) {
      return toUnavailable({
        status: response.status,
        retryAfter: response.headers.get("retry-after"),
      });
    }

    const { tokens, vectors }: Reply = await response.json();

    return {
      status: "said",
      vectors,
      cost: {
        usd: (tokens * 0.02) / 1_000_000,
        tokens: { in: tokens, out: 0 },
      },
    };
  },
});
```

`testEmbedder` checks yours, and `testModel` a model.

## When it throws

An adapter that throws has broken: the answer is `unavailable`. Only the name of the error goes into `attempts` as `code`, because its message may have the question in it.

`toUnavailable({ status, retryAfter })` makes `unavailable` from an HTTP status: 429 is `too busy`, no status at all is `offline`, and whoever was refused at once pays nothing.

`testModel` of [`/testing`](./testing.md#your-own-store-budget-or-model) checks all of this on a provider that you direct.

## A budget of your own

```ts
import type { Budget } from "@priemskiyyy/muse";

/** Lets everything through, and writes it down. */
export const createBook = () => {
  const lines: { id: string; used: number }[] = [];

  const budget: Budget = {
    spend: async ({ id }, work) => {
      const { used, value } = await work();

      lines.push({ id, used });

      return { status: "done", value };
    },
  };

  return { budget, lines };
};
```

`most` and `used` are whole millionths of a dollar. Hold `most` before the work, and pay `used` after it. When the work throws, whoever was asked may have sent a bill, so pay `most`.

## A store of your own

`take`, `keep` and `drop`, and one row for each `key`. Read `createMemoryStore` first: it is the whole contract in sixty lines. Of many who `take` at once, one gets it, and in SQL that is one statement and never two.
