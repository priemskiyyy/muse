import type { Because } from "src/types/Because";
import type { Cost } from "src/types/Cost";
import type { TooExpensive } from "src/types/TooExpensive";
import type { ToolUse } from "src/types/ToolUse";

/**
 * One time that a model was asked, or passed over because it was too expensive. `took` is in milliseconds.
 *
 * `code` is what the provider or its SDK calls the trouble, such as `401`.
 *
 * `said` is a good answer. `invalid` did not pass the schema or the `checks`, and `garbled` was no JSON. `stopped` means that nobody waited for it any more.
 *
 * `failed` means that a tool or a check of yours has thrown. Then there is no answer, because the error comes out of `ask`, so you only see it in `muse.diagnostics`.
 *
 * @example
 * ```ts
 * const attempt: Attempt = { model: "writer", status: "refused", cost, took: 812 };
 * ```
 */
export type Attempt = {
  model: string;
  cost: Cost;
  took: number;
  /** Only there when it used some. */ tools?: ToolUse[];
} & (
  | {
      status:
        | "said"
        | "invalid"
        | "garbled"
        | "refused"
        | "cut off"
        | "stopped"
        | "failed";
    }
  | { status: "unavailable"; because: Because; code?: string }
  | { status: "too expensive"; because: TooExpensive }
);
