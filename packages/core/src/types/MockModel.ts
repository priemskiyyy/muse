import type { Failure } from "src/types/Failure";
import type { MockOptions } from "src/types/MockOptions";
import type { Model } from "src/types/Model";
import type { Question } from "src/types/Question";

/**
 * A model that does what a test tells it, one thing after the other.
 *
 * @example
 * ```ts
 * const writer: MockModel = createMockModel();
 *
 * writer.fail("too busy");
 * writer.say({ title: "Moon", text: "It drifts away." });
 * ```
 */
export type MockModel = {
  model: Model;
  /** Every question that it got. */
  asked: Question[];
  /** Answers with this, once, or with what this function makes of the question. What the schema wants is up to you. */
  say: {
    (answer: (question: Question) => unknown, options?: MockOptions): void;
    (value: unknown, options?: MockOptions): void;
  };
  /** Looks something up, once. After that it is asked again, so tell it what to do then. */
  call: (
    tool: string,
    input: unknown,
    options?: Omit<MockOptions, "pause">,
  ) => void;
  fail: (how: Failure, options?: Omit<MockOptions, "pause">) => void;
  /** How many of your lines nobody has asked for yet. */
  left: () => number;
};
