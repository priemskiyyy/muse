import type { Models, PromptModels, Prompts } from "@priemskiyyy/muse";
import { serve } from "@priemskiyyy/muse/server";
import { Hono } from "hono";
import type { Env } from "hono";
import { cloneRawRequest } from "hono/request";
import type { HonoMuse } from "src/types/HonoMuse";
import type { HonoOptions } from "src/types/HonoOptions";

/**
 * Lets strangers ask some of your prompts through Hono.
 *
 * It does not ask who the stranger is and how often they may come. **Your app has to do that before the route**, because an open prompt without it is a free model for everybody.
 *
 * @example
 * ```ts
 * export const server = hono({ muse, open: ["fact"] });
 *
 * const app = new Hono()
 *   .use("/muse/*", requireUser, limitRate)
 *   .route("/muse", server.routes);
 * ```
 */
export function hono<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  const Open extends keyof Asked & string,
  AppEnv extends Env = Env,
>(
  options: HonoOptions<All, Asked, Open, AppEnv> & { for?: undefined },
): HonoMuse<Pick<Asked, Open>, false, AppEnv>;

export function hono<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  const Open extends keyof Asked & string,
  AppEnv extends Env = Env,
>(
  options: HonoOptions<All, Asked, Open, AppEnv>,
): HonoMuse<Pick<Asked, Open>, true, AppEnv>;

export function hono<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  const Open extends keyof Asked & string,
  AppEnv extends Env,
>(
  options: HonoOptions<All, Asked, Open, AppEnv>,
): HonoMuse<Pick<Asked, Open>, boolean, AppEnv> {
  const { keeps, prompts, respond } = serve(options);

  const routes = new Hono<AppEnv>().post("/:prompt", async (context) => {
    const { req } = context;
    // Something before the route has read the body, and Hono still knows it.
    const request = req.raw.bodyUsed ? await cloneRawRequest(req) : req.raw;

    return respond(request, { prompt: req.param("prompt"), context });
  });

  return { prompts, keeps, routes };
}
