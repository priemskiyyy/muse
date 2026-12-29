import { createRandom } from "src/testing/internal/createRandom";
import { FAILURES } from "src/mock/internal/FAILURES";
import type { Duration } from "src/types/Duration";
import type { Move } from "src/types/internal/Move";

/** Longer than most functions ask, and short enough to try many. */
const LONGEST = 12;

/** Most answers come at once, or nothing would happen in the same moment. */
const DELAYS: (Duration | null)[] = [null, null, "1ms", "3ms"];

/**
 * What the models do, one after the other, whoever of them is asked.
 *
 * Every history has only one, two or three kinds of failure, and its own share of good answers. With all kinds in all of them, the same thing hardly ever goes wrong twice in a row, and that is where the mistakes are.
 */
export const createHistory = (seed: number): Move[] => {
  const { next, pick } = createRandom(seed);
  const length = 1 + Math.floor(next() * LONGEST);
  const luck = next() * 0.8;

  const kinds = Array.from({ length: 1 + Math.floor(next() * 3) }, () =>
    pick(FAILURES),
  );

  return Array.from({ length }, () => {
    const after = pick(DELAYS);

    if (next() < luck) {
      return { fail: null, after };
    }

    return { fail: pick(kinds), after };
  });
};
