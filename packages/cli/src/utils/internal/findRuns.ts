import type { Config } from "src/types/Config";
import { CommandError } from "src/utils/internal/CommandError";
import { pick } from "src/utils/internal/pick";

/** The functions of the app that this command plays, all of them or the one with this name. */
export const findRuns = ({ runs = {} }: Config, wanted: string | undefined) => {
  if (wanted !== undefined) {
    return [{ name: wanted, run: pick(runs, wanted, "run") }];
  }

  const all = Object.entries(runs).map(([name, run]) => ({ name, run }));

  if (all.length === 0) {
    throw new CommandError(
      "the config has no `runs`. Write the functions there that ask your prompts: config({ muse, runs: { writeFact } }).",
    );
  }

  return all;
};
