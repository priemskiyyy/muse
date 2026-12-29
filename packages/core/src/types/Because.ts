/**
 * Why a model gave no answer: it had too much to do, it took too long, nobody reached it, or it broke.
 *
 * @example
 * ```ts
 * const because: Because = "too busy";
 * ```
 */
export type Because = "too busy" | "too slow" | "offline" | "broken";
