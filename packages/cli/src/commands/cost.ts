import type { CostLine } from "@priemskiyyy/muse";
import type { Command } from "src/types/internal/Command";
import { alignColumns } from "src/utils/internal/alignColumns";
import { CommandError } from "src/utils/internal/CommandError";
import { formatCount } from "src/utils/internal/formatCount";
import { formatUsd } from "src/utils/internal/formatUsd";
import { readDays } from "src/utils/internal/readDays";

const MICRO = 1_000_000;
const WEEK = "7d";

type Sum = Omit<CostLine, "day">;

/** One line for every prompt and model, and the dearest one first. */
const addUp = (lines: CostLine[]) => {
  const sums = new Map<string, Sum>();

  for (const { attempts, micro, model, prompt, unknown } of lines) {
    const key = JSON.stringify([prompt, model]);
    const before = sums.get(key) ?? { attempts: 0, micro: 0, unknown: 0 };

    sums.set(key, {
      prompt,
      model,
      attempts: before.attempts + attempts,
      micro: before.micro + micro,
      unknown: before.unknown + unknown,
    });
  }

  return [...sums.values()].toSorted((one, other) => other.micro - one.micro);
};

const describe = ({ attempts, micro, model, prompt, unknown }: Sum) => [
  prompt,
  model,
  formatUsd(micro / MICRO),
  formatCount(attempts, "attempt"),
  unknown === 0 ? "" : `and ${unknown} whose cost nobody knows`,
];

export const cost: Command = {
  usage: "cost [--last 7d]",
  about:
    "What every prompt has cost, and with which model. Needs a Muse with `costs`, such as the ones of muse-postgres and muse-d1.",
  words: { least: 0, most: 0 },
  flags: ["last"],
  run: async ({ config: { muse }, flags: { last = WEEK } }) => {
    if (muse.costs === null) {
      throw new CommandError(
        "your Muse writes down no costs. Give it a place for them: new Muse({ ..., costs: store.costs }).",
      );
    }

    const lines = await muse.costs.read({ days: readDays(last) });
    const sums = addUp(lines);
    const total = sums.reduce((all, { micro }) => all + micro, 0);

    return {
      value: { usd: total / MICRO, prompts: sums, days: lines },
      lines: [
        ...alignColumns(sums.map(describe)),
        `${formatUsd(total / MICRO)} in ${last}.`,
      ],
      isFine: true,
    };
  },
};
