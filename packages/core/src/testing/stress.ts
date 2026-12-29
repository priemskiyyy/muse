import { createHistory } from "src/testing/internal/createHistory";
import { createStage } from "src/testing/internal/createStage";
import { describeMove } from "src/testing/internal/describeMove";
import { describeSilence } from "src/testing/internal/describeSilence";
import { readGood } from "src/testing/internal/readGood";
import { shorten } from "src/testing/internal/shorten";
import { watch } from "src/testing/internal/watch";
import type { Duration } from "src/types/Duration";
import type { AnyMuse } from "src/types/internal/AnyMuse";
import type { Move } from "src/types/internal/Move";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { StressOptions } from "src/types/StressOptions";
import type { StressReport } from "src/types/StressReport";

/** After the last move every model is good. */
const GOOD: Move = { after: null, fail: null };

/**
 * Runs your function many times, and every time the models do something else wrong, in an order that nobody thought of. When it goes wrong, it looks for the shortest history that does.
 *
 * @example
 * ```ts
 * const { found, seed } = await stress({
 *   muse,
 *   good: { fact: { title: "Moon", text: "It drifts away." } },
 *   run: (muse) => writeFact(muse),
 *   atOnce: 5,
 * });
 *
 * expect(found, `seed ${seed}`).toBeNull();
 * ```
 */
export function stress<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  Result,
>(options: StressOptions<All, Asked, Result>): Promise<StressReport>;

export async function stress({
  atOnce = 1,
  check = () => null,
  good,
  muse,
  patience = "2s",
  run,
  runs = 200,
  seed = Date.now() % 1_000_000,
}: {
  atOnce?: number;
  check?: (after: {
    results: unknown[];
    muse: AnyMuse;
  }) => string | null | Promise<string | null>;
  good: { [prompt: string]: unknown };
  muse: AnyMuse;
  patience?: Duration;
  run: (muse: AnyMuse) => unknown;
  runs?: number;
  seed?: number;
}): Promise<StressReport> {
  const answers = readGood(good);
  // A `stress` without one run has asked nobody, either.
  let silence = describeSilence([]);
  let hasAsked = false;

  const play = async (history: Move[]): Promise<StressReport["found"]> => {
    const moves = [...history];
    const lines: string[] = [];

    const { isAsked, stage } = createStage(muse, answers, (who) => {
      const move = moves.shift() ?? GOOD;

      lines.push(describeMove(move, who));

      return move;
    });

    const end = await watch(async () => {
      const results = await Promise.all(
        Array.from({ length: atOnce }, () => run(stage)),
      );

      return check({ results, muse: stage });
    }, patience);

    answers.verify();

    hasAsked = hasAsked || isAsked();
    silence = describeSilence(stage.diagnostics.get());

    const problem = end.problem ?? end.result;

    if (problem === null) {
      return null;
    }

    return { problem, history: lines.slice(0, history.length) };
  };

  for (let index = 0; index < runs; index += 1) {
    const history = createHistory(seed + index);

    const found = await play(history);

    if (found === null) {
      continue;
    }

    return {
      seed: seed + index,
      runs: index + 1,
      found: await shorten(history, found, play),
    };
  }

  if (!hasAsked) {
    return { seed, runs, found: { problem: silence, history: [] } };
  }

  return { seed, runs, found: null };
}
