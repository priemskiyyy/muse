import type { Running } from "src/types/Running";
import type { Trouble } from "src/types/internal/Trouble";

/** How one attempt ended. An invalid one also has what the model said, so that it can see its own mistake. */
export type Outcome =
  | { status: "done"; data: unknown; raw: unknown }
  | { status: "stopped" }
  | Running
  | Exclude<Trouble, { status: "invalid" }>
  | {
      status: "invalid";
      issues: string[];
      /** Whether the app has written the issues itself. A schema may quote what stands in the answer. */
      isOwn: boolean;
      raw?: unknown;
    };
