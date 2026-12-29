/**
 * What the store did for a question.
 *
 * - `found`: the answer was there, and nobody was asked.
 * - `kept`: the store has an answer from now on. It is this one, unless it took too long and another server has asked meanwhile.
 * - `let go`: there was no good answer to keep.
 * - `broken`: a good answer that the store did not take, or said nothing to for five seconds. You have it, and the next one who asks pays again.
 *
 * @example
 * ```ts
 * const keeping: Keeping = "found";
 * ```
 */
export type Keeping = "found" | "kept" | "let go" | "broken";
