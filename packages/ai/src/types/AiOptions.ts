import type { Price } from "@priemskiyyy/muse";
import type { LanguageModel } from "ai";

/**
 * A model of the AI SDK, and what it costs in dollars for a million tokens. The AI SDK knows no price. `null` says that nobody knows it, and then a limit lets nobody ask this model.
 *
 * @example
 * ```ts
 * const options: AiOptions = { model: openai("gpt-5-mini"), price: { in: 0.25, out: 2 } };
 * ```
 */
export type AiOptions = { model: LanguageModel; price: Price | null };
