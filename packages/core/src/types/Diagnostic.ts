import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import type { Bill } from "src/types/Bill";
import type { Keeping } from "src/types/Keeping";

/**
 * One question that is over: how it ended, what it cost and how long it took, in milliseconds. Never a text of the question or of the answer, so it can go into a log.
 *
 * @example
 * ```ts
 * muse.diagnostics.subscribe(() => {
 *   const last = muse.diagnostics.get().at(-1);
 *
 *   console.log(last?.prompt, last?.status, last?.cost.usd);
 * });
 * ```
 */
export type Diagnostic = {
  /** When it was over, from the `now` of the Muse. */
  at: number;
  prompt: string;
  /** `failed` when something of yours has thrown, such as a tool, a check or the store. */
  status: AnyAnswer["status"] | "failed";
  took: number;
  /** `null` without a `for` or without a store. */
  store: Keeping | null;
  /** Whether the cost is written down. `null` without `costs`, or when no model was asked. */
  costs: "kept" | "broken" | null;
} & Bill;
