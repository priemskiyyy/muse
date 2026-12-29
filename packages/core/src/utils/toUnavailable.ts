import type { Unavailable } from "src/types/Unavailable";
import { createFree } from "src/utils/internal/createFree";
import { readRetryAfter } from "src/utils/internal/readRetryAfter";

const BUSY = [429, 503, 529];
const SLOW = [408, 504, 524];

const explain = (status: number | null) => {
  if (status === null) {
    return "offline";
  }

  if (BUSY.includes(status)) {
    return "too busy";
  }

  if (SLOW.includes(status)) {
    return "too slow";
  }

  return "broken";
};

/** Whoever says no at once takes nothing. After every other error the model may have written, and somebody pays for that: also after a 200 whose answer nobody can read. */
const isFree = (status: number | null) =>
  status !== null &&
  status >= 400 &&
  !SLOW.includes(status) &&
  (status < 500 || BUSY.includes(status));

/**
 * What a provider means with an HTTP status that is no answer, or with none at all: `null` is for a line that broke. For adapters.
 *
 * @example
 * ```ts
 * toUnavailable({ status: 429, retryAfter: response.headers.get("retry-after") });
 * // { status: "unavailable", because: "too busy", again: { in: "7s" }, code: "429", cost: { usd: 0, ... } }
 * ```
 */
export const toUnavailable = ({
  status,
  code = status === null ? undefined : `${status}`,
  retryAfter,
}: {
  status: number | null;
  /** What the provider calls it, when that says more than the status. */
  code?: string | undefined;
  /** The header as it is: seconds, or a date. */
  retryAfter?: string | null | undefined;
}): Unavailable => ({
  status: "unavailable",
  because: explain(status),
  again: { in: readRetryAfter(retryAfter) },
  ...(code === undefined ? {} : { code }),
  cost: isFree(status) ? createFree() : { usd: null, tokens: null },
});
