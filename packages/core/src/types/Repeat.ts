/**
 * A text that says the same as an earlier one.
 *
 * @example
 * ```ts
 * const repeat: Repeat = { index: 3, of: 0, likeness: 0.94 };
 * ```
 */
export type Repeat = {
  /** The place of the later one. */
  index: number;
  /** The place of the one that it repeats. That one repeats nobody itself. */
  of: number;
  /** From -1 to 1, where 1 is the same direction. */
  likeness: number;
};
