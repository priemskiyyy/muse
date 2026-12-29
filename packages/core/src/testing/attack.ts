import { describePoorPrompt } from "src/testing/internal/describePoorPrompt";
import { describeSilence } from "src/testing/internal/describeSilence";
import { createStage } from "src/testing/internal/createStage";
import { readGood } from "src/testing/internal/readGood";
import { SCENES } from "src/testing/internal/SCENES";
import { watch } from "src/testing/internal/watch";
import type { AttackOptions } from "src/types/AttackOptions";
import type { Duration } from "src/types/Duration";
import type { AnyMuse } from "src/types/internal/AnyMuse";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";

/**
 * Runs your function once for everything that a model does wrong: with the first model of each prompt, and with all of them. It says when your function threw, or did not come back, and when `most` leaves nothing for a second model.
 *
 * Nobody is asked over the network, and nothing is paid.
 *
 * @example
 * ```ts
 * const problems = await attack({
 *   muse,
 *   good: { fact: { title: "Moon", text: "It drifts away." } },
 *   run: (muse) => writeFact(muse),
 * });
 *
 * expect(problems).toEqual([]);
 * ```
 */
export function attack<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
>(options: AttackOptions<All, Asked>): Promise<string[]>;

export async function attack({
  good,
  muse,
  patience = "2s",
  run,
}: {
  good: { [prompt: string]: unknown };
  muse: AnyMuse;
  patience?: Duration;
  run: (muse: AnyMuse) => unknown;
}) {
  const answers = readGood(good);
  const problems: string[] = [];
  const poor = new Set<string>();

  for (const { fails, name } of SCENES) {
    const { isAsked, stage } = createStage(muse, answers, ({ isFirst }) => ({
      fail: fails({ isFirst }),
      after: null,
    }));

    const { problem } = await watch(() => run(stage), patience);

    answers.verify();

    if (problem !== undefined) {
      problems.push(`${name}: ${problem}`);
    } else if (!isAsked()) {
      // Then every other scene would be fine, too, and say nothing.
      return [`${name}: ${describeSilence(stage.diagnostics.get())}`];
    }

    for (const one of stage.diagnostics.get().flatMap(describePoorPrompt)) {
      poor.add(one);
    }
  }

  return [...problems, ...poor];
}
