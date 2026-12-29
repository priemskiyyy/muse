import type { EvaluationChange } from "src/types/EvaluationChange";
import type { EvaluationReport } from "src/types/EvaluationReport";

/** A share that is that much smaller is worse. With a hundred examples, one more bad answer is chance. */
const SHARE = 0.05;
/** The same for a price, as a part of it. */
const PRICE = 0.1;
/** A provider is slower at noon, and that is not the fault of a prompt. */
const TIME = 0.5;
/** Milliseconds that nobody would notice. An answer from a tape takes one or three of them. */
const NOTICED = 100;

/** How many steps for the better it is. */
type Rule = (before: number, after: number) => number;

const byShare =
  (sign: 1 | -1): Rule =>
  (before, after) =>
    (sign * (after - before)) / SHARE;

/** `least` stands in for a number that is too small to have parts. */
const byPart =
  (part: number, least: number): Rule =>
  (before, after) =>
    (before - after) / (part * Math.max(before, least));

const judge = (
  before: number | null,
  after: number | null,
  rule: Rule,
): EvaluationChange["is"] => {
  if (before === null || after === null) {
    return "unknown";
  }

  // The dust of a computer is no difference.
  const steps = Math.round(rule(before, after) * 1_000) / 1_000;

  if (steps >= 1) {
    return "better";
  }

  if (steps <= -1) {
    return "worse";
  }

  return "same";
};

/**
 * What has changed since the last time, one line for each number. A share has to move by 0.05, a price by a tenth, and the time by half before it counts, because no model says the same thing twice.
 *
 * @example
 * ```ts
 * const worse = compareEvaluations(last, report).filter(({ is }) => is === "worse");
 *
 * expect(worse).toEqual([]);
 * ```
 */
export const compareEvaluations = (
  before: EvaluationReport,
  after: EvaluationReport,
): EvaluationChange[] => {
  const compare = (
    what: string,
    pair: {
      before: number | null | undefined;
      after: number | null | undefined;
    },
    rule: Rule,
  ): EvaluationChange => {
    const { after: now = null, before: then = null } = pair;

    return { what, before: then, after: now, is: judge(then, now, rule) };
  };

  const measures = new Set([
    ...Object.keys(after.scores),
    ...Object.keys(before.scores),
  ]);

  return [
    compare("done", { before: before.done, after: after.done }, byShare(1)),
    ...Array.from(measures, (name) =>
      compare(
        name,
        { before: before.scores[name], after: after.scores[name] },
        byShare(1),
      ),
    ),
    compare(
      "repeats",
      { before: before.repeats, after: after.repeats },
      byShare(-1),
    ),
    compare(
      "usd",
      { before: before.usd, after: after.usd },
      byPart(PRICE, Number.MIN_VALUE),
    ),
    compare(
      "took",
      { before: before.took, after: after.took },
      byPart(TIME, NOTICED),
    ),
  ];
};
