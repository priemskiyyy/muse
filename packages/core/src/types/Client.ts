import type { ClientRun } from "src/types/ClientRun";
import type { Given } from "src/types/internal/Given";
import type { PublicAnswer } from "src/types/PublicAnswer";
import type { PublicStopped } from "src/types/PublicStopped";
import type { SchemaInput } from "src/types/SchemaInput";
import type { SchemaOutput } from "src/types/SchemaOutput";
import type { Sent } from "src/types/Sent";
import type { Served } from "src/types/Served";
import type { Written } from "src/types/Written";

type Options = { signal?: AbortSignal };

/**
 * The open prompts of a server, for a browser.
 *
 * @example
 * ```ts
 * const writeFact = (muse: Client<typeof server>) => muse.ask.fact({ topic: "space" });
 * ```
 */
export type Client<Server extends Served> = {
  /** Asks, and waits for all of it. Never rejects. */
  ask: {
    [Name in keyof Server["prompts"]]: <
      Signal extends Options["signal"] = undefined,
    >(
      input: Sent<SchemaInput<Server["prompts"][Name]["input"]>>,
      options?: { signal?: Signal },
    ) => Promise<
      | PublicAnswer<
          Written<SchemaOutput<Server["prompts"][Name]["output"]>>,
          Server["keeps"]
        >
      | (true extends Given<{ signal: Signal }, "signal">
          ? PublicStopped
          : never)
    >;
  };
  /** Asks, and shows the answer while it is written. */
  stream: {
    [Name in keyof Server["prompts"]]: (
      input: Sent<SchemaInput<Server["prompts"][Name]["input"]>>,
      options?: Options,
    ) => ClientRun<
      Written<SchemaOutput<Server["prompts"][Name]["output"]>>,
      SchemaInput<Server["prompts"][Name]["output"]>,
      Server["keeps"]
    >;
  };
};
