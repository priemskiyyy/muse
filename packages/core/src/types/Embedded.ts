import type { Cost } from "src/types/Cost";
import type { Unavailable } from "src/types/Unavailable";

/**
 * What an adapter says that an embedder did: one vector for each text, in the same order.
 *
 * @example
 * ```ts
 * const embedded: Embedded = { status: "said", vectors: [[0.1, 0.9]], cost };
 * ```
 */
export type Embedded =
  { status: "said"; vectors: number[][]; cost: Cost } | Unavailable;
