import { stress as play } from "@priemskiyyy/muse/testing";
import type { StressReport } from "@priemskiyyy/muse/testing";
import type { Command } from "src/types/internal/Command";
import { findRuns } from "src/utils/internal/findRuns";
import { readCount } from "src/utils/internal/readCount";

const DEFAULTS = { times: 200, atOnce: 5 };

const describe = (
  name: string,
  { found, runs, seed }: StressReport,
  atOnce: number,
) => {
  if (found === null) {
    return [`${name}: ${runs} histories, and nothing went wrong.`];
  }

  return [
    `${name}: ${found.problem}`,
    ...found.history.map((line) => `  ${line}`),
    `  The same again: muse stress ${name} --seed ${seed} --at-once ${atOnce}`,
  ];
};

export const stress: Command = {
  usage: "stress [writeFact] [--times 200] [--at-once 5] [--seed 7]",
  about:
    "Plays random histories against the runs of the config: every model may be slow, wrong or good. Says the shortest history that breaks something. Asks no real model.",
  words: { least: 0, most: 1 },
  flags: ["times", "at-once", "seed"],
  run: async ({ config, flags, words: [wanted] }) => {
    const { good = {}, muse } = config;

    const plan = {
      runs: readCount(flags.times, DEFAULTS.times),
      atOnce: readCount(flags["at-once"], DEFAULTS.atOnce),
      seed: readCount(flags.seed, (Date.now() % 1_000_000) + 1),
    };

    const reports: { [name: string]: StressReport } = {};

    for (const { name, run } of findRuns(config, wanted)) {
      reports[name] = await play({ muse, good, run, ...plan });
    }

    const all = Object.entries(reports);

    return {
      value: reports,
      lines: all.flatMap(([name, report]) =>
        describe(name, report, plan.atOnce),
      ),
      isFine: all.every(([, { found }]) => found === null),
    };
  },
};
