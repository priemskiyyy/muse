import type { Because } from "src/types/Because";
import type { Cost } from "src/types/Cost";
import type { Duration } from "src/types/Duration";

/**
 * What an adapter says when its provider gave no answer.
 *
 * `code` is for whoever looks for the reason, such as `401` or the name of an error. Never the message of one, because the question may be in it.
 *
 * @example
 * ```ts
 * const said: Unavailable = toUnavailable({ status: 429, retryAfter: "7" });
 * ```
 */
export type Unavailable = {
  status: "unavailable";
  because: Because;
  again: { in: Duration };
  code?: string;
  cost: Cost;
};
