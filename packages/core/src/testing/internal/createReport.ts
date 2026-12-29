import { createWordVector } from "src/mock/internal/createWordVector";
import { collectText } from "src/testing/internal/collectText";
import type { EvaluationReport } from "src/types/EvaluationReport";
import type { AnyAnswer } from "src/types/internal/AnyAnswer";
import type { Running } from "src/types/Running";
import { findRepeats } from "src/utils/findRepeats";
import { MICRO } from "src/utils/internal/MICRO";
import { toMicro } from "src/utils/internal/toMicro";

/** Nobody else asks the same question, because there is no `for`. */
type Ended = Exclude<AnyAnswer, Running>;

/** Two texts with four of five words in common say nearly the same. */
const LIKENESS = 0.8;

const sum = (values: number[]) => values.reduce((all, one) => all + one, 0);

const toShare = (part: number, all: number) => part / Math.max(1, all);

const toMean = (values: (number | null | undefined)[]) => {
  const known = values.filter((value) => typeof value === "number");

  if (known.length === 0) {
    return null;
  }

  return sum(known) / known.length;
};

const toMiddle = (values: number[]) =>
  [...values].sort((one, other) => one - other)[
    Math.floor(values.length / 2)
  ] ?? 0;

/** One that nobody knows is no zero, so then nobody knows the mean. */
const toPrice = (answers: Ended[]) => {
  const prices = answers.map((answer) => answer.cost.usd);

  if (prices.some((usd) => usd === null)) {
    return null;
  }

  return toMicro(toMean(prices) ?? 0) / MICRO;
};

const countOthers = (answers: Ended[]) => {
  const others: { [status: string]: number } = {};

  // In one order, because a report stands in a repository, and a diff there should be a difference.
  for (const status of answers.map((answer) => answer.status).sort()) {
    if (status !== "done") {
      others[status] = (others[status] ?? 0) + 1;
    }
  }

  return others;
};

export const createReport = (
  list: { answer: Ended; scores: { [measure: string]: number | null } }[],
  measures: string[],
): EvaluationReport => {
  const answers = list.map(({ answer }) => answer);

  const texts = answers.flatMap((answer) => {
    if (answer.status !== "done") {
      return [];
    }

    return [collectText(answer.data)];
  });

  const repeats = findRepeats(texts.map(createWordVector), { from: LIKENESS });

  return {
    answers: answers.length,
    done: toShare(texts.length, answers.length),
    others: countOthers(answers),
    scores: Object.fromEntries(
      measures.map((name) => [
        name,
        toMean(list.map(({ scores }) => scores[name])),
      ]),
    ),
    repeats: toShare(repeats.length, texts.length),
    usd: toPrice(answers),
    took: toMiddle(
      answers.map(({ attempts }) => sum(attempts.map(({ took }) => took))),
    ),
  };
};
