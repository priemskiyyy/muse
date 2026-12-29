import type { DrizzleDatabase } from "src/types/DrizzleDatabase";
import type { LastingStore } from "@priemskiyyy/muse";
import { createStore } from "src/utils/internal/createStore";
import { toDrizzle } from "src/utils/internal/toDrizzle";
import { toRows } from "src/utils/internal/toRows";

/**
 * Keeps answers in the table `muse_answers`, with your Drizzle.
 *
 * @example
 * ```ts
 * const store = drizzle({ db: drizzleOrm({ client: pool }) });
 * ```
 */
export const drizzle = ({ db }: { db: DrizzleDatabase }): LastingStore =>
  createStore({
    query: async (text, values) => {
      const answer = await db.execute(toDrizzle(text, values));

      return toRows(Array.isArray(answer) ? answer : answer.rows);
    },
  });
