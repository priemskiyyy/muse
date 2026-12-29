import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import type { Done } from "src/types/Done";

/** An answer, and for a good one what the model said, before the schema changed anything in it. */
export type Settled =
  | { answer: Done<unknown>; raw: { value: unknown } }
  | { answer: Exclude<AnyAnswer, Done<unknown>>; raw: null };
