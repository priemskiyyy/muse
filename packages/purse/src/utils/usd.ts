import { MICRO } from "src/utils/internal/MICRO";

/** 2.01 dollars are 2009999.9999999998 millionths for a computer. */
const DUST = 1e-6;

/**
 * Dollars in the unit of your own balance, which is a whole millionth of one. What is smaller is left out.
 *
 * @example
 * ```ts
 * const units = { micros: { allow: monthly(usd(50)) } };
 * ```
 */
export const usd = (dollars: number) => Math.floor(dollars * MICRO + DUST);
