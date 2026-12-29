import { createReport } from "src/testing/internal/createReport";
import { readScore } from "src/testing/internal/readScore";
import { runInLines } from "src/testing/internal/runInLines";
import { verifyCount } from "src/testing/internal/verifyCount";
import type { EvaluateOptions } from "src/types/EvaluateOptions";
import type { Evaluation } from "src/types/Evaluation";
import type { AnyMuse } from "src/types/internal/AnyMuse";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import { getOwn } from "src/utils/internal/getOwn";

/**
 * Asks a prompt all your examples, and says in numbers how good the answers are. `compareEvaluations` says what has changed since the last time.
 *
 * **It asks your real models,** and never spends more than `most`. With a tape it asks nobody: `evaluate({ muse: tape.play(muse), ... })`. So you can work on a measure for free.
 *
 * @example
 * ```ts
 * const { report } = await evaluate({
 *   muse,
 *   prompt: "fact",
 *   examples: [{ topic: "space" }, { topic: "moss" }],
 *   measures: {
 *     short: ({ data }) => data.text.length <= 120,
 *     german: ({ data }) => guessLanguage(data.text) === "de",
 *   },
 *   most: { usd: 0.5 },
 * });
 *
 * expect(report.done).toBeGreaterThan(0.9);
 * ```
 */
export function evaluate<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  Name extends keyof Asked & string,
>(options: EvaluateOptions<All, Asked, Name>): Promise<Evaluation<Asked[Name]>>;

export async function evaluate({
  atOnce = 4,
  examples,
  measures = {},
  most,
  muse,
  prompt,
  times = 1,
}: {
  atOnce?: number;
  examples: unknown[];
  measures?: {
    [measure: string]: (answer: {
      input: unknown;
      data: unknown;
      ask: AnyMuse["ask"];
    }) => unknown;
  };
  most: { usd: number };
  muse: AnyMuse;
  prompt: string;
  times?: number;
}): Promise<object> {
  verifyCount("atOnce", atOnce);
  verifyCount("times", times);

  const { ask, budget } = muse.budget(most);
  const askOne = getOwn(ask, prompt);
  const quote = getOwn(muse.quote, prompt);

  // One that does not fit throws, and that is better known before the first one is paid.
  await Promise.all(examples.map((input) => quote(input)));

  const inputs = examples.flatMap((input) =>
    Array.from({ length: times }, () => input),
  );

  const answers = await runInLines(inputs, atOnce, async (input) => {
    const answer = await askOne(input);
    const scores: { [measure: string]: number | null } = {};

    if (answer.status === "done") {
      const { data } = answer;

      for (const [name, measure] of Object.entries(measures)) {
        scores[name] = readScore(name, await measure({ input, data, ask }));
      }
    }

    return { input, answer, scores };
  });

  return {
    report: createReport(answers, Object.keys(measures)),
    answers,
    spent: budget.spent(),
  };
}
