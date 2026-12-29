import type { Bill } from "src/types/Bill";
import type { Trouble } from "src/types/internal/Trouble";

/**
 * Every way to end without a good answer.
 *
 * @example
 * ```ts
 * const isWorthAnotherTry = ({ status }: Failed) => status === "unavailable";
 * ```
 */
export type Failed = Trouble & Bill;
