/**
 * Whose limit it was: the `most` of the prompt, the budget, or a model without a price, of which nobody knows what it may cost.
 *
 * @example
 * ```ts
 * const because: TooExpensive = "budget";
 * ```
 */
export type TooExpensive = "most" | "budget" | "no price";
