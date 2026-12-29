/**
 * What an adapter calls `modelOptions`. Every provider has other names in it.
 *
 * @example
 * ```ts
 * const options: ModelOptions = { max_tokens: 600 };
 * ```
 */
export type ModelOptions = { [name: string]: unknown };
