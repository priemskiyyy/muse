/**
 * What the provider behind an embedder does. A `silent` one accepts the question and never answers.
 *
 * @example
 * ```ts
 * const scene: EmbedderScene = { does: "said", toVector: (text) => [text.length, 1], tokens: 100 };
 * ```
 */
export type EmbedderScene = {
  does: "said" | "too busy" | "offline" | "broken" | "silent";
  /** What a good one makes of a text. */
  toVector: (text: string) => number[];
  /** What it reports for the whole request. */
  tokens: number;
};
