/**
 * Everything that a model does wrong.
 *
 * `wrong tool` calls one that is not there, so for a prompt without tools it is no answer at all.
 *
 * `invalid` is JSON that does not fit, and `garbled` is none. A `silent` one never answers, one that `throws` has an adapter with a mistake, and the last one costs more than its price says.
 *
 * @example
 * ```ts
 * const failures: Failure[] = ["refused", "too busy"];
 * ```
 */
export type Failure =
  | "invalid"
  | "garbled"
  | "refused"
  | "cut off"
  | "too busy"
  | "offline"
  | "broken"
  | "wrong tool"
  | "silent"
  | "throws"
  | "dearer than it said";
