/**
 * What postgres.js and the SQL of Bun have in common.
 *
 * @example
 * ```ts
 * const sql: SqlClient = postgres(process.env.DATABASE_URL);
 * ```
 */
export type SqlClient = {
  unsafe: (
    text: string,
    values: (string | number)[],
  ) => PromiseLike<ArrayLike<object>>;
};
