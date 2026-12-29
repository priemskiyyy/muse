import type { Heard } from "src/types/internal/Heard";

/** What came of asking a model, when no tool of the app has thrown. */
export type Answered = Exclude<Heard, { status: "failed" }>;
