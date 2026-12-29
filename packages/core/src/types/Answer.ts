import type { Done } from "src/types/Done";
import type { Failed } from "src/types/Failed";
import type { Given } from "src/types/internal/Given";
import type { Running } from "src/types/Running";
import type { Stopped } from "src/types/Stopped";

/**
 * Everything that can come back, and nothing else. `running` is only there with `for`, and `stopped` only with `signal`, so nobody has to handle what cannot come.
 *
 * @example
 * ```ts
 * const show = (answer: Answer<{ title: string }>) =>
 *   match(answer)
 *     .with({ status: "done" }, ({ data }) => data.title)
 *     .otherwise(() => "No fact today");
 * ```
 */
export type Answer<Data, Asked = Record<never, never>> =
  | Done<Data>
  | Failed
  | (true extends Given<Asked, "for"> ? Running : never)
  | (true extends Given<Asked, "signal"> ? Stopped : never);
