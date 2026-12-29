import type { PgClient } from "src/types/PgClient";
import type { LastingStore } from "@priemskiyyy/muse";
import { createStore } from "src/utils/internal/createStore";
import { toRows } from "src/utils/internal/toRows";

/**
 * Keeps answers in the table `muse_answers`, with the pool of pg.
 *
 * @example
 * ```ts
 * const store = pg({ pool: new Pool({ connectionString }) });
 * ```
 */
export const pg = ({ pool }: { pool: PgClient }): LastingStore =>
  createStore({
    query: async (text, values) => {
      const { rows } = await pool.query(text, values);

      return toRows(rows);
    },
  });
