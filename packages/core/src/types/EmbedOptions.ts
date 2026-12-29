import type { Duration } from "src/types/Duration";

/**
 * Which embedders are asked, and what it may cost.
 *
 * @example
 * ```ts
 * const options: EmbedOptions = { models: ["small", "backup"], most: { usd: 0.001 } };
 * ```
 */
export type EmbedOptions<Name extends string = string> = {
  /** The first one is asked first, and the next one when it gives nothing. One of them makes all vectors, because those of two models cannot be compared. */
  models: [Name, ...Name[]];
  /** What all attempts together may cost. */
  most?: { usd: number };
  /** For one attempt. `"60s"` when you say nothing. */
  timeout?: Duration;
  /** Stops the model when nobody waits any more. */
  signal?: AbortSignal | undefined;
};
