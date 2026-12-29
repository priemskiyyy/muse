import type { Kysely } from "kysely";
import { CompiledQuery } from "kysely";
import type { LastingStore } from "@priemskiyyy/muse";
import { createStore } from "src/utils/internal/createStore";
import { toRows } from "src/utils/internal/toRows";

/**
 * Keeps answers in the table `muse_answers`, with your Kysely.
 *
 * @example
 * ```ts
 * const store = kysely({ db: new Kysely<Database>({ dialect }) });
 * ```
 */
export const kysely = <Database>({
  db,
}: {
  db: Kysely<Database>;
}): LastingStore =>
  createStore({
    query: async (text, values) => {
      // A plugin of the app may give the columns other names, or read a text as JSON.
      const { rows } = await db
        .withoutPlugins()
        .executeQuery<object>(CompiledQuery.raw(text, values));

      return toRows(rows);
    },
  });
