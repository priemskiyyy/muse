import type { Failed } from "@priemskiyyy/muse";
import type { Tagged } from "src/types/internal/Tagged";

/**
 * Every way to end without a good answer, as errors with a `_tag`: `invalid`, `refused`, `cut off`, `too expensive` and `unavailable`. Each of them has the bill of the answer.
 *
 * @example
 * ```ts
 * const later = (failure: StreamFailure) => failure._tag === "unavailable";
 * ```
 */
export type StreamFailure = Tagged<Failed>;
