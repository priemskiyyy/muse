import type { Attempt } from "src/types/Attempt";
import type { Cost } from "src/types/Cost";

/**
 * What a question cost, and what every attempt did.
 *
 * @example
 * ```ts
 * const save = ({ cost, attempts }: Bill) => log.info({ usd: cost.usd, tries: attempts.length });
 * ```
 */
export type Bill = { cost: Cost; attempts: Attempt[] };
