import type { AnyMeasure } from "src/types/internal/AnyMeasure";
import type { AnyMuse } from "src/types/internal/AnyMuse";

/**
 * What a `muse.config.ts` exports. Make it with `config()`, which knows your prompts.
 *
 * @example
 * ```ts
 * const mine: Config = config({ muse, close: () => sql.end() });
 * ```
 */
export type Config = {
  muse: AnyMuse;
  examples?: { [prompt: string]: unknown[] };
  measures?: { [prompt: string]: { [measure: string]: AnyMeasure } };
  good?: { [prompt: string]: unknown };
  runs?: { [name: string]: (muse: AnyMuse) => unknown };
  close?: () => unknown;
};
