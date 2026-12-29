import type { Config } from "src/types/Config";
import { CommandError } from "src/utils/internal/CommandError";
import { isObject } from "src/utils/internal/isObject";

const isConfig = (value: unknown): value is Config =>
  isObject(value) &&
  isObject(value.muse) &&
  isObject(value.muse.ask) &&
  isObject(value.muse.prompts);

export const readConfig = (module: unknown) => {
  if (isObject(module) && isConfig(module.default)) {
    return module.default;
  }

  throw new CommandError(
    "the config exports no `Muse`. Write: export default config({ muse });",
  );
};
