import type { Models, PromptModels, Prompts } from "@priemskiyyy/muse";
import type { ServeOptions } from "@priemskiyyy/muse/server";
import type { Context, Env } from "hono";

/**
 * What `hono` needs: your `Muse`, and which prompts strangers may ask.
 *
 * @example
 * ```ts
 * const server = hono({
 *   muse,
 *   open: ["fact"],
 *   budget: (context: Context<AppEnv, string>) => budgetOf(context.get("user")),
 * });
 * ```
 */
export type HonoOptions<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  Open extends keyof Asked & string,
  AppEnv extends Env,
> = ServeOptions<All, Asked, Open, Context<AppEnv, string>>;
