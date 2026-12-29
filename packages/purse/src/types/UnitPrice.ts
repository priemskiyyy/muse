/**
 * What an answer costs a customer, in the units of their balance: always the same, or by what it has cost you.
 *
 * @example
 * ```ts
 * const flat: UnitPrice = 5;
 * // A credit is a tenth of a cent, and you earn as much as you pay.
 * const twice: UnitPrice = (usd) => Math.ceil(usd * 2_000);
 * ```
 */
export type UnitPrice = number | ((usd: number) => number);
