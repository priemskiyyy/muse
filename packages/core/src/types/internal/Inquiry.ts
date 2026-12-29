import type { Budget } from "src/types/Budget";
import type { Running } from "src/types/Running";
import type { Prepared } from "src/types/internal/Prepared";
import type { Screen } from "src/utils/internal/Screen";
import type { Tally } from "src/utils/internal/Tally";

/** One question that somebody asks right now. */
export type Inquiry = {
  prepared: Prepared;
  /** It has passed the schema. */
  input: unknown;
  signal: AbortSignal | undefined;
  /** The bill so far. Whoever asks holds it, so it is there when something of the app throws, too. */
  tally: Tally;
  budget: Budget | null;
  now: () => number;
  /** Is only there when somebody watches. */
  screen: Screen | null;
  /** Asks before every attempt whether the question is still ours, and says who has it when it is not. */
  claim: () => Promise<Running | null>;
};
