// The stores and the money of Purse. What a database does with the statements is tested in the packages. Here it is whether they are there.
import assert from "node:assert/strict";
import type { D1 } from "@priemskiyyy/d1";
import { findRepeats, Muse, prompt } from "@priemskiyyy/muse";
import type { LastingStore } from "@priemskiyyy/muse";
import { d1, schema as d1Schema } from "@priemskiyyy/muse-d1";
import { postgres, schema } from "@priemskiyyy/muse-postgres";
import { drizzle } from "@priemskiyyy/muse-postgres/drizzle";
import { kysely } from "@priemskiyyy/muse-postgres/kysely";
import { pg } from "@priemskiyyy/muse-postgres/pg";
import { pglite } from "@priemskiyyy/muse-postgres/pglite";
import { purse, usd } from "@priemskiyyy/muse-purse";
import {
  createMemoryStore,
  createMockEmbedder,
  createMockModel,
} from "@priemskiyyy/muse/mock";
import { memory, Purse } from "@priemskiyyy/purse";
import { z } from "zod";

const asked: string[] = [];

/** A table with one row less than anybody needs: everybody gets the lease. */
const pool = {
  query: async (text: string) => {
    asked.push(text);

    return { rows: text.includes("insert") ? [{ key: "" }] : [] };
  },
};

export const stores: LastingStore[] = [
  pg({ pool }),
  pglite({ db: pool }),
  postgres({
    driver: { query: async (text) => (await pool.query(text)).rows },
  }),
];

for (const store of stores) {
  const ask = { key: "1", input: "1", lease: "1", lasts: 1_000 };

  assert.deepEqual(await store.take(ask), { status: "mine" });
}

assert.equal(asked.length, 6);
assert.match(schema, /muse_answers/);
assert.match(d1Schema, /muse_answers/);

// They need a database to do more than exist.
export const openStore = (db: D1) => d1({ db });
export const others = [kysely, drizzle];

const books = new Purse({
  owners: ["app", "user"],
  units: { micros: {}, credits: {} },
  store: memory(),
});

const app = books.for({ type: "app", id: "muse" });
const ada = books.for({ type: "user", id: "ada" });

await app.micros.give(usd(1), { for: "budget:1", until: null });
await ada.credits.give(20, { for: "order:1", until: null });

const writer = createMockModel();
const small = createMockEmbedder();

export const muse = new Muse({
  models: { writer: writer.model, small: small.model },
  prompts: {
    fact: prompt({
      input: z.string(),
      output: z.object({ title: z.string() }),
      models: ["writer"],
      maxTokens: 100,
      write: (topic) => topic,
    }),
  },
  store: createMemoryStore(),
});

export const paid = muse.budget(
  purse({ own: app.micros, customer: ada.credits, price: 5 }),
);

writer.say({ title: "Moon" });

assert.equal((await paid.ask.fact("space")).status, "done");
assert.equal(await ada.credits.left(), 15);

const answer = await paid.embed(["The moon", "A bee", "the moon!"], {
  models: ["small"],
});

assert(answer.status === "done");
assert.deepEqual(
  findRepeats(answer.data, { from: 0.99 }).map(({ index, of }) => [index, of]),
  [[2, 0]],
);
// The three texts are 300 tokens, and nobody writes. A customer pays for them, too.
assert.equal(await app.micros.left(), usd(1) - 300 - 300);
