import type { Bill } from "src/types/Bill";

/**
 * Whoever asked has left. What was asked until then is paid for, so there is a `cost`.
 *
 * @example
 * ```ts
 * const count = ({ cost }: Stopped) => cost.usd;
 * ```
 */
export type Stopped = { status: "stopped" } & Bill;
