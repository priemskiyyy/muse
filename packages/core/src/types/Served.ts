import type { Prompts } from "src/types/Prompts";

/**
 * What a client has to know of a server: the open prompts, and whether it keeps answers. `serve()` and `hono()` give one. Only its type goes to a browser.
 *
 * @example
 * ```ts
 * const muse = createClient<typeof server>({ url: "/muse" }); // `server` is a Served
 * ```
 */
export type Served<
  All extends Prompts = Prompts,
  Keeps extends boolean = boolean,
> = { prompts: All; keeps: Keeps };
