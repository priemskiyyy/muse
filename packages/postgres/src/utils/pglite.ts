import type { PgClient } from "src/types/PgClient";
import type { LastingStore } from "@priemskiyyy/muse";
import { pg } from "src/utils/pg";

/**
 * Keeps answers in the table `muse_answers` of a PGlite, which is a PostgreSQL in your own process.
 *
 * @example
 * ```ts
 * const store = pglite({ db: new PGlite("./data") });
 * ```
 */
export const pglite = ({ db }: { db: PgClient }): LastingStore =>
  pg({ pool: db });
