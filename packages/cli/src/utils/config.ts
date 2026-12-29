import type { Models, PromptModels, Prompts } from "@priemskiyyy/muse";
import type { Config } from "src/types/Config";
import type { ConfigOptions } from "src/types/ConfigOptions";

/**
 * Tells the command about your app. Write it as `muse.config.ts` beside your package.json.
 *
 * @example
 * ```ts
 * export default config({
 *   muse,
 *   examples: { fact: [{ topic: "space" }, { topic: "moss" }] },
 *   close: () => sql.end(),
 * });
 * ```
 */
export function config<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
>(options: ConfigOptions<All, Asked>): Config;

export function config(options: unknown): unknown {
  return options;
}
