import type { Answer, Running } from "@priemskiyyy/muse";
import type { Tagged } from "src/types/internal/Tagged";
import type { StreamFailure } from "src/types/StreamFailure";

/**
 * The errors of a question. `running` is only there with `for`.
 *
 * @example
 * ```ts
 * const explain = (failure: Failure) => Effect.logWarning(failure._tag);
 * ```
 */
export type Failure<Asked = Record<never, never>> =
  StreamFailure | Tagged<Extract<Answer<never, Asked>, Running>>;
