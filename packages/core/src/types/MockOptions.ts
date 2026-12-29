import type { Duration } from "src/types/Duration";

/**
 * How a mock model does what it is told: how long it takes for it, where it stops to think, and for which prompt it is meant.
 *
 * @example
 * ```ts
 * writer.say({ title: "Moon" }, { after: "10ms", prompt: "fact" });
 * ```
 */
export type MockOptions = {
  /** A time, or a promise that your test keeps. The second one never depends on how fast a machine is. */
  after?: Duration | PromiseLike<unknown>;
  /** Where an answer waits in the middle, after its first piece, so that a test sees it grow. Only `say` has one: nothing else is written piece by piece. */
  pause?: Duration | PromiseLike<unknown>;
  /** Other prompts do not get it. Without one, whoever asks first does. */
  prompt?: string;
};
