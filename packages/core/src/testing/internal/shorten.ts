import { simplifyMove } from "src/testing/internal/simplifyMove";
import type { Move } from "src/types/internal/Move";
import type { StressReport } from "src/types/StressReport";

type Found = NonNullable<StressReport["found"]>;

/** Histories that are a little shorter than this one, the shortest first. */
const listShorter = (history: Move[]) => {
  const sizes: number[] = [];

  for (let size = history.length; size >= 1; size = Math.floor(size / 2)) {
    sizes.push(size);
  }

  return sizes.flatMap((size) =>
    Array.from({ length: Math.ceil(history.length / size) }, (_, index) => [
      ...history.slice(0, index * size),
      ...history.slice((index + 1) * size),
    ]),
  );
};

/** What went wrong, whatever the numbers in it are: a shorter history pays less twice, too. */
const toKind = ({ problem }: Found) => problem.replaceAll(/\d+/g, "0");

/**
 * Finds a short history that still goes wrong in the same way, and gives what was found there. It takes parts out for as long as that works, and then makes what is left simpler.
 */
export const shorten = async (
  history: Move[],
  found: Found,
  play: (history: Move[]) => Promise<Found | null>,
): Promise<Found> => {
  const simpler = history.flatMap((move, index) =>
    simplifyMove(move).map((one) => [
      ...history.slice(0, index),
      one,
      ...history.slice(index + 1),
    ]),
  );

  for (const candidate of [...listShorter(history), ...simpler]) {
    const again = await play(candidate);

    // Another problem is not a shorter way to this one, and it may be a smaller one.
    if (again !== null && toKind(again) === toKind(found)) {
      return shorten(candidate, again, play);
    }
  }

  return found;
};
