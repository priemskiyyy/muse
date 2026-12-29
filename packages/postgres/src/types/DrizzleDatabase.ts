import type { SQL } from "drizzle-orm";

/**
 * What the store needs of a Drizzle over PostgreSQL, whatever client is below it.
 *
 * @example
 * ```ts
 * const db: DrizzleDatabase = drizzle({ client: pool });
 * ```
 */
export type DrizzleDatabase = {
  execute: (query: SQL) => PromiseLike<object[] | { rows: object[] }>;
};
