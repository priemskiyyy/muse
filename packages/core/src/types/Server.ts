import type { Prompts } from "src/types/Prompts";
import type { Served } from "src/types/Served";

/**
 * What `serve` gives. `respond` is all that a framework needs.
 *
 * @example
 * ```ts
 * export const POST = async (request: Request) => server.respond(request, { prompt: "fact" });
 * ```
 */
export type Server<
  Open extends Prompts = Prompts,
  Keeps extends boolean = boolean,
  Context = unknown,
> = Served<Open, Keeps> & {
  /** Asks nobody who the stranger is. Your app does that before. */
  respond: (
    request: Request,
    asked: { prompt: string } & ([unknown] extends [Context]
      ? { context?: Context }
      : { context: Context }),
  ) => Promise<Response>;
};
