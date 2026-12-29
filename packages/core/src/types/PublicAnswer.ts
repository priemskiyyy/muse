import type { Duration } from "src/types/Duration";

/**
 * What a stranger hears: how it ended, and no price, no model and no issue of an answer. `running` is only there when the server keeps answers.
 *
 * - `bad input` is about what the stranger sent, so it says what is wrong with it.
 * - `unavailable` is also a connection that broke, and an answer that is not from Muse. That one has its HTTP status as `code`, such as `"401"` from your own check in front of the route.
 *
 * @example
 * ```ts
 * const say = (answer: PublicAnswer<{ title: string }>) =>
 *   match(answer)
 *     .with({ status: "done" }, ({ data }) => data.title)
 *     .with({ status: "refused" }, { status: "invalid" }, { status: "cut off" }, () => "Ask for something else")
 *     .with({ status: "too expensive" }, () => "Nothing is left for today")
 *     .with({ status: "unavailable" }, ({ again }) => `Try again in ${again.in}`)
 *     .with({ status: "bad input" }, ({ issues }) => issues.join())
 *     .exhaustive();
 * ```
 */
export type PublicAnswer<Data, Keeps extends boolean = false> =
  | { status: "done"; data: Data }
  | { status: "invalid" }
  | { status: "refused" }
  | { status: "cut off" }
  | { status: "too expensive" }
  | { status: "unavailable"; again: { in: Duration }; code?: string }
  | { status: "bad input"; issues: string[] }
  | (true extends Keeps
      ? { status: "running"; again: { in: Duration } }
      : never);
