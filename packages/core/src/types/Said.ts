import type { Cost } from "src/types/Cost";
import type { ToolCall } from "src/types/ToolCall";
import type { Unavailable } from "src/types/Unavailable";

/**
 * What an adapter says that a model did. `garbled` is an answer that is no JSON.
 *
 * A model that refused, or stopped in the middle, was paid for, so every one of them has a `cost`. After a line that broke nobody knows it, and then it is `{ usd: null, tokens: null }`.
 *
 * `called` is a model that wants to look something up first. `turn` is whatever the adapter needs to show the model its own words again, and nobody else reads it. It has to be JSON, because a tape keeps it in a file.
 *
 * @example
 * ```ts
 * const said: Said = { status: "said", value: { title: "Moon" }, cost };
 * ```
 */
export type Said =
  | { status: "said"; value: unknown; cost: Cost }
  | { status: "called"; calls: ToolCall[]; turn: unknown; cost: Cost }
  | { status: "garbled" | "refused" | "cut off"; cost: Cost }
  | Unavailable;
