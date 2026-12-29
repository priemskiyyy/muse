import { createBudget } from "@priemskiyyy/muse";
import type { Diagnostic } from "@priemskiyyy/muse";
import { createTape, evaluate } from "@priemskiyyy/muse/testing";
import type { Config } from "src/types/Config";
import type { Command } from "src/types/internal/Command";
import { CommandError } from "src/utils/internal/CommandError";
import { formatCount } from "src/utils/internal/formatCount";
import { formatUsd } from "src/utils/internal/formatUsd";
import { isHeard } from "src/utils/internal/isHeard";
import { listNames } from "src/utils/internal/listNames";
import { parseTape } from "src/utils/internal/parseTape";
import { readMost } from "src/utils/internal/readMost";
import { readTape } from "src/utils/internal/readTape";
import { sumUp } from "src/utils/internal/sumUp";
import { TAPE } from "src/utils/internal/TAPE";
import { toMessage } from "src/utils/internal/toMessage";
import { updateFile } from "src/utils/internal/updateFile";

type Note = { name: string; what: string; isFine: boolean };

const describeTrouble = (error: unknown) => {
  if (error instanceof CommandError) {
    return error.message;
  }

  return `it threw ${toMessage(error)}`;
};

/** What there is to ask, all of it or what has this name. */
const findWork = (
  { examples = {}, runs = {} }: Config,
  wanted: string | undefined,
) => {
  const isWanted = ([name]: [string, unknown]) =>
    wanted === undefined || wanted === name;

  const questions = Object.entries(examples).filter(isWanted);
  const functions = Object.entries(runs).filter(isWanted);

  if (questions.length + functions.length > 0) {
    return { questions, functions };
  }

  if (wanted === undefined) {
    throw new CommandError(
      "the config has no `examples` and no `runs`, so there is nothing to ask.",
    );
  }

  const names = [...Object.keys(examples), ...Object.keys(runs)];

  throw new CommandError(
    `there are no examples and no run "${wanted}". There is ${listNames(names)}.`,
  );
};

export const record: Command = {
  usage: "record [fact] --most 0.50 [--again] [--tidy]",
  about: `Asks your models every example and every run of the config, and keeps the answers in ${TAPE}, so that your tests hear them without a network. Asks only what is not there yet. --again asks everything again, and --tidy forgets what no example and no run asks for.`,
  words: { least: 0, most: 1 },
  flags: ["most", "again", "tidy"],
  run: async ({ config, files, flags, words: [wanted] }) => {
    const { muse } = config;
    const { again = false, tidy = false } = flags;
    const { functions, questions } = findWork(config, wanted);

    if (tidy && wanted !== undefined) {
      throw new CommandError(
        "--tidy forgets what nobody asks for, so it has to ask everything. Leave the name away.",
      );
    }

    const tape = createTape(again ? [] : readTape(files));
    const most = readMost(flags.most);
    const budget = createBudget(most);
    const kept = tape.lines().length;

    /** Puts what is new beside what is there now, also from somebody else. */
    const keep = () =>
      updateFile(files, TAPE, (now) =>
        createTape([...parseTape(now), ...tape.lines()]).lines(),
      );

    // Whoever cannot write there hears it before anything is paid for.
    keep();

    const recorded = tape.record(muse, {
      budget,
      ...(muse.costs === null ? {} : { costs: muse.costs }),
    });

    let ended: Diagnostic["status"][] = [];
    let trouble: unknown = null;

    recorded.diagnostics.subscribe(() => {
      const last = recorded.diagnostics.get().slice(-1);

      ended.push(...last.map(({ status }) => status));

      try {
        // It is paid for, whatever happens next.
        keep();
      } catch (error) {
        trouble = error;
      }
    });

    const notes: Note[] = [];

    /** One that throws is a note, too. The others are asked all the same. */
    const note = async (name: string, work: () => unknown) => {
      // What nobody can keep is not paid for.
      if (trouble !== null) {
        throw trouble;
      }

      ended = [];

      try {
        await work();
        notes.push({
          name,
          what: `${sumUp(ended)}.`,
          isFine: ended.every(isHeard),
        });
      } catch (error) {
        notes.push({ name, what: describeTrouble(error), isFine: false });
      }
    };

    for (const [prompt, examples] of questions) {
      await note(prompt, () =>
        evaluate({ muse: recorded, prompt, examples, most }),
      );
    }

    for (const [name, run] of functions) {
      await note(name, async () => {
        const elsewhere = muse.diagnostics.get();

        await run(recorded);

        if (muse.diagnostics.get() !== elsewhere) {
          throw new CommandError(
            "it asked the Muse of your app, and not the one that it gets. So `--most` was no limit, and the answer is not on the tape.",
          );
        }

        if (ended.length === 0) {
          throw new CommandError(
            "it asked nobody. It has to ask the Muse that it gets.",
          );
        }
      });
    }

    const isFine = notes.every((one) => one.isFine);
    // Whoever has no answer may not have come to its other questions, and those are paid for.
    const isTidy = tidy && isFine;

    const lines = isTidy ? updateFile(files, TAPE, () => tape.used()) : keep();

    const fresh = tape.lines().length - kept;
    const spent = budget.spent();

    return {
      value: { fresh, spent, lines: lines.length, notes },
      lines: [
        ...notes.map(({ name, what }) => `${name}: ${what}`),
        ...(tidy && !isTidy
          ? ["--tidy has forgotten nothing, because not everything went well."]
          : []),
        `${formatCount(fresh, "new answer")} for ${formatUsd(spent)}. ${TAPE} has ${lines.length}.`,
      ],
      isFine,
    };
  },
};
