---
title: Where answers are kept
description: "Kept answers and costs in PostgreSQL and in D1: the tables, the clients, what is in a row, and when to forget."
---

# Where answers are kept

`for` needs a place that all of your servers can see. That is a table in the database that you have.

## PostgreSQL

```ts
import { Muse } from "@priemskiyyy/muse";
import { postgres, schema } from "@priemskiyyy/muse-postgres";
import postgresjs from "postgres";
import { models, prompts } from "src/prompts";

const sql = postgresjs("postgres://localhost/shop");

// In a migration of yours. To run it again does nothing.
await sql.unsafe(schema);

export const muse = new Muse({ models, prompts, store: postgres({ sql }) });
```

It speaks through the client that you have, and opens no connection of its own:

| Client             | Import                                 | What it takes           |
| ------------------ | -------------------------------------- | ----------------------- |
| postgres.js or Bun | `postgres` from `muse-postgres`        | `{ sql }`               |
| pg                 | `pg` from `muse-postgres/pg`           | `{ pool }`              |
| Drizzle            | `drizzle` from `muse-postgres/drizzle` | `{ db }`                |
| Kysely             | `kysely` from `muse-postgres/kysely`   | `{ db }`                |
| PGlite             | `pglite` from `muse-postgres/pglite`   | `{ db }`                |
| Any other          | `postgres` from `muse-postgres`        | `{ driver: { query } }` |

Every call is one statement, so it needs no transaction, and a pool that gives each statement another connection is fine.

## D1

`@priemskiyyy/muse-d1` is not on npm yet. It waits for `@priemskiyyy/d1`, which nobody has published.

```ts
import { Muse } from "@priemskiyyy/muse";
import { d1 } from "@priemskiyyy/muse-d1";
import type { D1Database } from "@cloudflare/workers-types";
import { models, prompts } from "src/prompts";

export const createMuse = (env: { DB: D1Database }) =>
  new Muse({ models, prompts, store: d1({ db: env.DB }) });
```

`schema` of the same package is the migration. Make the `Muse` for each request, because the database belongs to one.

## What is in a row

| Column  | What it is                                                                                                           |
| ------- | -------------------------------------------------------------------------------------------------------------------- |
| `key`   | The name of the prompt and your `for`, as in `fact:ada:42`. One that is as long as a letter is kept as a fingerprint |
| `input` | A fingerprint of the input. **Never the question itself**                                                            |
| `lease` | Who may write here                                                                                                   |
| `until` | Until when they may, or when the answer was kept, for `forget`                                                       |
| `value` | The answer as the model gave it, before your schema has changed anything                                             |
| `model` | The name that the model has in `models`                                                                              |

The clock is the one of the database, because the clocks of two servers are never the same.

## What every prompt has cost

Every store has `costs`. Give them to the `Muse`, too, and it writes down [what each prompt has cost](./money.md#what-every-prompt-costs), day by day, in a table that is called `muse_costs`:

```ts
import { Muse } from "@priemskiyyy/muse";
import { postgres } from "@priemskiyyy/muse-postgres";
import postgresjs from "postgres";
import { models, prompts } from "src/prompts";

const store = postgres({ sql: postgresjs("postgres://localhost/shop") });

export const muse = new Muse({ models, prompts, store, costs: store.costs });

export const readWeek = () => store.costs.read({ days: 7 });
```

The day is one in UTC. All servers add to the same line in one statement, so none of them loses the cent of another one.

## When to forget

Nothing is deleted by itself. Run this once a day, in whatever runs your jobs:

```ts
import { pg } from "@priemskiyyy/muse-postgres/pg";
import { Pool } from "pg";

const store = pg({ pool: new Pool() });
const MONTH = 30 * 24 * 60 * 60 * 1_000;

export const forgetOld = () => store.forget(new Date(Date.now() - MONTH));
```

It says how many it has deleted. A question that runs at this moment stays. Whoever comes with an old `for` afterwards asks a model again, and pays, so wait longer than your queue does.

## When somebody wants their data deleted

An answer may have something private in it. When the person comes first in the `for`, one statement for each prompt finds everything: `delete from muse_answers where key like 'fact:ada:%'`.

Keep the `for` short then. A key with more than 200 characters, the name of the prompt included, is kept as a fingerprint, and nobody can find the person in it. In `like`, `_` stands for any letter, so write `\_` for a real one.

## Another database

A store is three functions, and [`testStore`](./testing.md#your-own-store-budget-or-model) checks yours. A place for costs is two, and `testCosts` checks it. `toTaken` has the rules for a row, so you write the statements and nothing else.

```ts
import { toTaken } from "@priemskiyyy/muse";
import type { Store, StoreRow } from "@priemskiyyy/muse";

type Rows = {
  find: (key: string) => Promise<StoreRow | null>;
  /** Writes the lease, but only when the row is free. This has to be one step of your database. */
  claim: (ask: Parameters<Store["take"]>[0]) => Promise<boolean>;
  save: (answer: Parameters<Store["keep"]>[0]) => Promise<void>;
  remove: (lease: Parameters<Store["drop"]>[0]) => Promise<void>;
};

export const createStore = (rows: Rows): Store => ({
  take: async (ask) => {
    const row = await rows.find(ask.key);
    const taken = row === null ? null : toTaken(row, ask);

    if (taken !== null) {
      return taken;
    }

    if (await rows.claim(ask)) {
      return { status: "mine" };
    }

    // Somebody was quicker.
    return createStore(rows).take(ask);
  },
  keep: rows.save,
  drop: rows.remove,
});
```

```ts
// src/prompts.ts
import { z } from "zod";
import { prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

export const models = { writer: createMockModel().model };

export const prompts = {
  fact: prompt({
    input: z.object({ topic: z.string() }),
    output: z.object({ text: z.string() }),
    models: ["writer"],
    maxTokens: 400,
    write: ({ topic }) => `One fact about ${topic}`,
  }),
};
```
