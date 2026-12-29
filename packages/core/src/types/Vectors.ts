import type { Done } from "src/types/Done";
import type { Failed } from "src/types/Failed";
import type { Given } from "src/types/internal/Given";
import type { Stopped } from "src/types/Stopped";

/**
 * Everything that can come back from `muse.embed`. `data` has one vector for each text, in the same order, and `model` says who made them. Keep that name with a vector that you save: those of two models cannot be compared.
 *
 * @example
 * ```ts
 * const count = (answer: Vectors) => (answer.status === "done" ? answer.data.length : 0);
 * ```
 */
export type Vectors<
  Texts extends string[] = string[],
  Name extends string = string,
  Signal = undefined,
> =
  | (Done<{ [Index in keyof Texts]: number[] }> & { model: Name })
  | Extract<Failed, { status: "too expensive" | "unavailable" }>
  | (true extends Given<{ signal: Signal }, "signal"> ? Stopped : never);
