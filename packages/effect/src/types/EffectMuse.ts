import type { Prompts } from "@priemskiyyy/muse";
import type { EffectAsk } from "src/types/EffectAsk";
import type { EffectStream } from "src/types/EffectStream";

/**
 * Every prompt of a `Muse` as an effect.
 *
 * @example
 * ```ts
 * class Writer extends Context.Service<Writer, EffectMuse<typeof prompts>>()("Writer") {}
 * ```
 */
export type EffectMuse<All extends Prompts> = {
  ask: { [Name in keyof All]: EffectAsk<All[Name]> };
  stream: { [Name in keyof All]: EffectStream<All[Name]> };
};
