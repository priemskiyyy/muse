import type { Diagnostic, ObservableValue } from "@priemskiyyy/muse";

/** All that is read of a `Muse`, whatever its prompts are. */
export type Watched = { diagnostics: ObservableValue<Diagnostic[]> };
