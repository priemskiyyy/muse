import type { EmbedOptions } from "src/types/EmbedOptions";
import type { Vectors } from "src/types/Vectors";

/**
 * Turns texts into vectors.
 *
 * @example
 * ```ts
 * const count = async (embed: Embed<"small">) => embed(["a", "b"], { models: ["small"] });
 * ```
 */
export type Embed<Name extends string> = {
  // A method and not a property, so that a `Muse` fits wherever somebody takes any `Muse`.
  embed<
    const Texts extends string[],
    Signal extends EmbedOptions["signal"] = undefined,
  >(
    texts: Texts,
    options: Omit<EmbedOptions<Name>, "signal"> & { signal?: Signal },
  ): Promise<Vectors<Texts, Name, Signal>>;
}["embed"];
