import type { Driver } from "src/types/Driver";
import type { LastingStore } from "@priemskiyyy/muse";
import type { SqlClient } from "src/types/SqlClient";
import { createStore } from "src/utils/internal/createStore";
import { toRows } from "src/utils/internal/toRows";

/**
 * Keeps answers in the table `muse_answers` of your PostgreSQL. `sql` is the client of postgres.js or of Bun. `/pg`, `/kysely`, `/drizzle` and `/pglite` have a function of their own, and `driver` is for any other client.
 *
 * @example
 * ```ts
 * import postgresjs from "postgres";
 *
 * const store = postgres({ sql: postgresjs(process.env.DATABASE_URL) });
 * ```
 */
export const postgres = (
  options: { sql: SqlClient } | { driver: Driver },
): LastingStore => {
  if ("driver" in options) {
    return createStore(options.driver);
  }

  const { sql } = options;

  return createStore({
    query: async (text, values) => toRows(await sql.unsafe(text, values)),
  });
};
