import type { Models } from "src/types/Models";
import type { Prompts } from "src/types/Prompts";
import type { Muse } from "src/utils/Muse";

/** A `Muse` whose prompts nobody has to know. */
export type AnyMuse = Muse<Models, Prompts>;
