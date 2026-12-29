/**
 * What a pool of pg and a PGlite have in common.
 *
 * @example
 * ```ts
 * const pool: PgClient = new Pool({ connectionString });
 * ```
 */
export type PgClient = {
  query: (
    text: string,
    values: (string | number)[],
  ) => Promise<{ rows: object[] }>;
};
