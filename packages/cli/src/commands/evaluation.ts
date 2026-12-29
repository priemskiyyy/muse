import {
  compareEvaluations,
  createTape,
  evaluate,
} from "@priemskiyyy/muse/testing";
import type {
  Evaluation,
  EvaluationChange,
  EvaluationReport,
} from "@priemskiyyy/muse/testing";
import type { AnyPrompt } from "@priemskiyyy/muse";
import type { Config } from "src/types/Config";
import type { Command } from "src/types/internal/Command";
import { CommandError } from "src/utils/internal/CommandError";
import { formatCount } from "src/utils/internal/formatCount";
import { describeChanges } from "src/utils/internal/describeChanges";
import { formatUsd } from "src/utils/internal/formatUsd";
import { isHeard } from "src/utils/internal/isHeard";
import { isObject } from "src/utils/internal/isObject";
import { isReport } from "src/utils/internal/isReport";
import { listNames } from "src/utils/internal/listNames";
import { pick } from "src/utils/internal/pick";
import { readCount } from "src/utils/internal/readCount";
import { readFile } from "src/utils/internal/readFile";
import { readMost } from "src/utils/internal/readMost";
import { readTape } from "src/utils/internal/readTape";
import { stringify } from "src/utils/internal/stringify";
import { sumUp } from "src/utils/internal/sumUp";
import { toMessage } from "src/utils/internal/toMessage";
import { TAPE } from "src/utils/internal/TAPE";
import { updateFile } from "src/utils/internal/updateFile";

const REPORTS = "muse.eval.json";
const AT_ONCE = 4;
/** The tape costs nothing, and `evaluate` wants to hear a limit. */
const ENOUGH = { usd: 1_000_000 };

type Result = {
  prompt: string;
  found: Evaluation<AnyPrompt>;
  changes: EvaluationChange[];
  /** Nothing to compare with, so it is what the next one is compared with. */
  isFirst: boolean;
};

const parseReports = (value: unknown) => {
  if (value === null) {
    return new Map<string, EvaluationReport>();
  }

  if (!isObject(value)) {
    throw new CommandError("it has no reports of `muse eval`.");
  }

  const reports = new Map<string, EvaluationReport>();

  for (const [prompt, report] of Object.entries(value)) {
    if (!isReport(report)) {
      throw new CommandError(`"${prompt}" is no report of \`muse eval\`.`);
    }

    reports.set(prompt, report);
  }

  return reports;
};

const countUnheard = ({ answers }: Evaluation<AnyPrompt>) =>
  answers.filter(({ answer }) => !isHeard(answer.status)).length;

/** Whether these numbers say something. Against nothing good every other one would look fine, and a model that was busy says nothing about a prompt. */
const isWhole = (found: Evaluation<AnyPrompt>) =>
  found.report.done > 0 && countUnheard(found) === 0;

/** Names what a measure did not like, and what is no answer at all. */
const describeBad = ({ answers }: Evaluation<AnyPrompt>) =>
  answers.flatMap(({ answer, input, scores }) => {
    const question = stringify(input);

    if (answer.status !== "done") {
      return [`  ${answer.status}: ${question}`];
    }

    const low = Object.entries(scores).flatMap(([name, score]) => {
      if (score === null || score === 1) {
        return [];
      }

      return [`${name} ${score.toFixed(2)}`];
    });

    if (low.length === 0) {
      return [];
    }

    return [
      `  ${low.join(", ")}: ${question}`,
      `    ${stringify(answer.data)}`,
    ];
  });

const describeMissing = (results: Result[], isTape: boolean) => {
  const missing = results.reduce(
    (sum, { found }) => sum + countUnheard(found),
    0,
  );

  if (missing === 0) {
    return [];
  }

  const count = formatCount(missing, "answer");

  if (isTape) {
    return [
      `${count} missing on the tape. \`muse record\` asks for what is not there.`,
    ];
  }

  return [
    `${count} missing, because no model gave one. Numbers without them are not kept.`,
  ];
};

const describeKept = (names: string[]) => {
  if (names.length === 0) {
    return [];
  }

  return [
    `The next ones are compared with these: ${REPORTS} has ${listNames(names)}.`,
  ];
};

const findNames = ({ examples = {} }: Config, wanted: string | undefined) => {
  if (wanted !== undefined) {
    pick(examples, wanted, "list of examples for");

    return [wanted];
  }

  const names = Object.keys(examples);

  if (names.length === 0) {
    throw new CommandError(
      "the config has no `examples`, so there is nothing to ask.",
    );
  }

  return names;
};

export const evaluation: Command = {
  usage:
    "eval [fact] --most 0.50 [--times 3] [--at-once 4] [--show] [--keep] [--tape]",
  about: `Asks your models the examples of the config, and compares the numbers with the last ones in ${REPORTS}. Ends with 1 when something is worse. --keep makes these the last ones, --show prints what a measure did not like, and --tape asks ${TAPE} and not your models, for free.`,
  words: { least: 0, most: 1 },
  flags: ["most", "times", "at-once", "show", "keep", "tape"],
  run: async ({ config, files, flags, words: [wanted] }) => {
    const { examples = {}, measures = {} } = config;
    const { keep = false, show = false, tape = false } = flags;

    const names = findNames(config, wanted);
    const last = readFile(files, REPORTS, parseReports);
    const times = readCount(flags.times, 1);
    const atOnce = readCount(flags["at-once"], AT_ONCE);

    if (tape && times > 1) {
      throw new CommandError(
        "the tape gives the same answer every time, so --times says nothing there. Leave one of them away.",
      );
    }

    const muse = tape
      ? createTape(readTape(files)).play(config.muse)
      : config.muse;

    const { usd } = tape ? ENOUGH : readMost(flags.most);
    const results: Result[] = [];
    const kept: string[] = [];
    let trouble: string | null = null;

    for (const prompt of names) {
      const spent = results.reduce((sum, one) => sum + one.found.spent, 0);

      try {
        const found = await evaluate({
          muse,
          prompt,
          examples: pick(examples, prompt, "list of examples for"),
          measures: measures[prompt] ?? {},
          // One limit for all of them together.
          most: { usd: Math.max(0, usd - spent) },
          times,
          atOnce,
        });

        const { report } = found;
        const isFirst = !last.has(prompt);

        results.push({
          prompt,
          found,
          changes: compareEvaluations(last.get(prompt) ?? report, report),
          isFirst,
        });

        if ((keep || isFirst) && isWhole(found)) {
          // At once, because it is paid for, and somebody may press Ctrl-C at the next one.
          updateFile(files, REPORTS, (now) =>
            Object.fromEntries(parseReports(now).set(prompt, report)),
          );
          kept.push(prompt);
        }
      } catch (error) {
        // What came before is paid for, and shown. Nobody knows what this one has spent, so nobody else is asked.
        trouble = `${prompt}: it threw ${toMessage(error)}`;
        break;
      }
    }

    return {
      value: {
        prompts: Object.fromEntries(
          results.map(({ changes, found, prompt }) => [
            prompt,
            { ...found, changes },
          ]),
        ),
        kept,
        trouble,
      },
      lines: [
        ...results.flatMap(({ changes, found, isFirst, prompt }) => [
          `${prompt}: ${sumUp(found.answers.map(({ answer }) => answer.status))}, ${tape ? "from the tape" : `for ${formatUsd(found.spent)}`}.`,
          ...describeChanges(changes, isFirst).map((line) => `  ${line}`),
          ...(show ? describeBad(found) : []),
        ]),
        ...(trouble === null ? [] : [trouble]),
        ...describeMissing(results, tape),
        ...describeKept(kept),
      ],
      // A provider is slow on some days, and nobody can repair that in a prompt.
      isFine:
        trouble === null &&
        results.every(
          ({ changes, found }) =>
            isWhole(found) &&
            changes.every(({ is, what }) => is !== "worse" || what === "took"),
        ),
    };
  },
};
