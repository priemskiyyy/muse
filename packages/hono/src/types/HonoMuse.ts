import type { Prompts } from "@priemskiyyy/muse";
import type { Served } from "@priemskiyyy/muse/server";
import type { Env, Hono } from "hono";

/**
 * What `hono` gives: the routes, and what the client takes the types from.
 *
 * @example
 * ```ts
 * const app = new Hono().use("/muse/*", requireUser).route("/muse", server.routes);
 *
 * // In the browser, with `import type`:
 * const muse = createClient<typeof server>({ url: "/muse" });
 * ```
 */
export type HonoMuse<
  Open extends Prompts,
  Keeps extends boolean,
  AppEnv extends Env,
> = Served<Open, Keeps> & {
  /** `POST /fact`, for every open prompt. Not on Hono? `routes.fetch` takes a `Request` and gives a `Response`. */
  routes: Hono<AppEnv>;
};
