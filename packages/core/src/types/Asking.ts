import type { Ask } from "src/types/Ask";
import type { Prompts } from "src/types/Prompts";
import type { Stream } from "src/types/Stream";

/**
 * Every prompt as a function. A `Muse` is one, and so is what `muse.budget()` gives.
 *
 * @example
 * ```ts
 * const writeFact = ({ ask }: Asking<{ fact: typeof fact }>) => ask.fact({ topic: "space" });
 * ```
 */
export type Asking<All extends Prompts> = {
  ask: { [Name in keyof All]: Ask<All[Name]> };
  stream: { [Name in keyof All]: Stream<All[Name]> };
};
