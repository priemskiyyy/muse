import type { Budget } from "src/types/Budget";
import type { Embed } from "src/types/Embed";
import type { EmbedOptions } from "src/types/EmbedOptions";
import type { Desk } from "src/utils/internal/Desk";

/** `muse.embed`, with or without a budget. The names of the models are only known to the types. */
export function createEmbed<Name extends string>(
  desk: Desk,
  budget: Budget | null,
): Embed<Name>;

export function createEmbed(desk: Desk, budget: Budget | null): object {
  return (texts: string[], options: EmbedOptions) =>
    desk.embed(texts, options, budget);
}
