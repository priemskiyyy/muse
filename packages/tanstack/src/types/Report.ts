import type { ToolCall } from "@priemskiyyy/muse";
import type { ModelMessage, UsageInfo } from "@tanstack/ai";

/** What the adapter told about its run. */
export type Report = {
  /** Why the model stopped, such as `stop` or `length`. */
  finish: string | null | undefined;
  /** The event of an error, or `null`. */
  error: unknown;
  usages: UsageInfo[];
  /** The whole answer, when it is JSON. */
  answer: { value: unknown } | null;
  text: string;
  /** What the model wants to look up, or `null`. */
  looks: { calls: ToolCall[]; turn: ModelMessage[] } | null;
};
