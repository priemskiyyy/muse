import type { Embedded } from "src/types/Embedded";
import type { Said } from "src/types/Said";

/**
 * One answer on a tape. The question is only there as a fingerprint, and the answer is there as the model wrote it.
 *
 * @example
 * ```ts
 * const line: TapeLine = {
 *   question: "9f2c",
 *   prompt: "fact",
 *   model: "writer",
 *   said: { status: "said", value: { title: "Moon" }, cost: { usd: 0.0003, tokens: null } },
 * };
 * ```
 */
export type TapeLine = {
  question: string;
  /** Its name in `prompts`, or `embed`. */
  prompt: string;
  /** Its name in `models`, and not the one that the provider has for it. */
  model: string;
  /** A provider that was busy is not on a tape, because that says nothing about the question. */
  said: Exclude<Said | Embedded, { status: "unavailable" }>;
};
