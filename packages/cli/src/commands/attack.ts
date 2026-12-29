import { attack as play } from "@priemskiyyy/muse/testing";
import type { Command } from "src/types/internal/Command";
import { findRuns } from "src/utils/internal/findRuns";

export const attack: Command = {
  usage: "attack [writeFact]",
  about:
    "Plays everything that a model does wrong against the runs of the config, and says where they throw or never end. Asks no real model.",
  words: { least: 0, most: 1 },
  flags: [],
  run: async ({ config, words: [wanted] }) => {
    const { good = {}, muse } = config;
    const lines: string[] = [];

    for (const { name, run } of findRuns(config, wanted)) {
      const problems = await play({ muse, good, run });

      lines.push(...problems.map((problem) => `${name}: ${problem}`));
    }

    if (lines.length === 0) {
      return {
        value: lines,
        lines: ["Whatever a model does wrong, nothing throws."],
        isFine: true,
      };
    }

    return { value: lines, lines, isFine: false };
  },
};
