import type { Price } from "@priemskiyyy/muse";
import type { Context } from "effect";

/**
 * What Effect AI does not know of a model: what it costs, and how it is told to stop writing.
 *
 * @example
 * ```ts
 * const options: ModelOptions = {
 *   price: { in: 1, out: 5 },
 *   limit: (max_tokens) => Context.make(AnthropicLanguageModel.Config, { max_tokens }),
 * };
 * ```
 */
export type ModelOptions = {
  /** In dollars for a million tokens. `null` says that nobody knows it, and then a limit lets nobody ask this model. */
  price: Price | null;
  /** Every provider of Effect AI has a `Config`, and each of them calls the limit differently: `max_tokens` at Anthropic, OpenRouter, `max_output_tokens` at OpenAI, `inferenceConfig` at Bedrock. Whatever is not in here stays as you have configured it. */
  limit: (maxTokens: number) => Context.Context<never>;
  /** What the requests of your app run with, such as its tracer: `yield* Effect.context<never>()`. */
  context?: Context.Context<never>;
};
