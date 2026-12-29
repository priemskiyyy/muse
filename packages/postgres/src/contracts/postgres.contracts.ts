import { PGlite } from "@electric-sql/pglite";
import type { Costs, LastingStore, Store } from "@priemskiyyy/muse";
import { SQL } from "bun";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzleLite } from "drizzle-orm/pglite";
import { drizzle as drizzleSql } from "drizzle-orm/postgres-js";
import type { Kysely } from "kysely";
import { Pool } from "pg";
import type { Client } from "pg";
import postgresjs from "postgres";
import { drizzle } from "src/drizzle";
import { postgres, schema } from "src/index";
import type { Driver, Row } from "src/index";
import { kysely } from "src/kysely";
import { pg } from "src/pg";
import { pglite } from "src/pglite";

type Tables = { orders: { id: string } };

declare const pool: Pool;
declare const client: Client;
declare const tables: Kysely<Tables>;

// Every client of today is one of these, without a type of your own.
export const stores: LastingStore[] = [
  postgres({ sql: postgresjs("postgres://localhost/shop") }),
  postgres({ sql: new SQL("postgres://localhost/shop") }),
  postgres({ driver: { query: async () => [] } }),
  pg({ pool }),
  // Each question is one statement, so one connection is enough.
  pg({ pool: client }),
  pglite({ db: new PGlite() }),
  kysely({ db: tables }),
  drizzle({ db: drizzleSql({ client: postgresjs("") }) }),
  drizzle({ db: drizzlePg({ client: new Pool() }) }),
  drizzle({ db: drizzleLite({ client: new PGlite() }) }),
];

// It is a store like any other, and only this kind forgets.
export const store: Store = pg({ pool });
export const gone: Promise<number> = pg({ pool }).forget(new Date());

export const { costs }: { costs: Costs } = pg({ pool });

export const migration: string = schema;

export const driver: Driver = {
  query: async (text, values) => {
    const row: Row = { text: text.trim(), first: values[0] };

    return [row];
  },
};

// @ts-expect-error It needs a client.
postgres({});

// @ts-expect-error A database of Kysely is not a pool.
pg({ pool: tables });

// @ts-expect-error An address is no client.
postgres({ sql: "postgres://localhost/shop" });
