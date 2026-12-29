import type { Move } from "src/types/internal/Move";

/** Says what somebody on the stage does, right before it is asked. */
export type Direct = (who: {
  model: string;
  /** `embed` for one that makes vectors. */
  prompt: string;
  /** The first that is asked for this. The others step in for it. */
  isFirst: boolean;
}) => Move;
