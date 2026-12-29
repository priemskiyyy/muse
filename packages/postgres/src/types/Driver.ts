import type { Row } from "src/types/Row";

/**
 * What the store needs of a database client. For one that has no function here, write this one. Each question is a statement of its own, so it needs no transaction.
 *
 * @example
 * ```ts
 * const driver: Driver = {
 *   query: async (text, values) => (await client.run(text, values)).rows,
 * };
 * ```
 */
export type Driver = {
  /** Asks one question with `$1`, `$2` in it. */
  query: (text: string, values: (string | number)[]) => PromiseLike<Row[]>;
};
