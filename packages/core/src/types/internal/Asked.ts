import type { Cost } from "src/types/Cost";
import type { Answered } from "src/types/internal/Answered";
import type { Outcome } from "src/types/internal/Outcome";
import type { Running } from "src/types/Running";
import type { ToolUse } from "src/types/ToolUse";

type Seen = {
  cost: Cost;
  /** What counts against the limits, in whole millionths of a dollar. It is more than the cost where nobody knows that one. */
  used: number;
  took: number;
  uses: ToolUse[];
};

/** What came of a turn once there was money for it. Somebody else may have the question by then, or nobody may want an answer any more. */
export type Asked =
  | ({ status: "asked"; heard: Answered; outcome: Outcome } & Seen)
  /** A tool or a check of the app threw. That is no reason to forget the bill. */
  | ({ status: "failed"; error: unknown } & Seen)
  /** The store broke before anybody was asked, so there is no bill. */
  | { status: "not asked"; error: unknown }
  | { status: "stopped" }
  | Running;
