/**
 * What can come instead of a good answer, and may be reason enough to ask the next model.
 *
 * @example
 * ```ts
 * const next: Fallible[] = ["refused", "unavailable"];
 * ```
 */
export type Fallible = "invalid" | "refused" | "cut off" | "unavailable";
