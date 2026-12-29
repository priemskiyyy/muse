import type { FinishReason, LanguageModelUsage } from "ai";
import type { Looks } from "src/types/Looks";

/** How a request ended: with an error, or with a reason and maybe an answer. `answer` is `null` when what the model wrote is no JSON, and `looks` when it wants to look nothing up. */
export type Ending =
  | { status: "failed"; error: unknown; hasWritten: boolean }
  | {
      status: "ended";
      finish: FinishReason;
      /** What the provider itself calls the reason. */
      raw: string | undefined;
      usage: LanguageModelUsage | undefined;
      answer: { value: unknown } | null;
      looks: Looks | null;
    };
