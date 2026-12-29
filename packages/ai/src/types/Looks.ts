import type { ToolCall } from "@priemskiyyy/muse";

/** What a model wants to look up, and its own words for it. */
export type Looks = { calls: ToolCall[]; turn: unknown };
