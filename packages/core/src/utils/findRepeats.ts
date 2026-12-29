import type { Repeat } from "src/types/Repeat";
import { MuseError } from "src/utils/MuseError";

const multiply = (one: Float64Array, other: Float64Array) => {
  let sum = 0;

  for (let index = 0; index < Math.max(one.length, other.length); index += 1) {
    const [left, right] = [one[index], other[index]];

    if (left === undefined || right === undefined) {
      throw new MuseError(
        "bad input",
        "these vectors come from more than one model, and those cannot be compared. Give the `data` of one answer.",
      );
    }

    sum += left * right;
  }

  return sum;
};

/** Of length 1, so that the product of two is how alike they are. One that is all zeros points nowhere, and is like nobody. */
const toDirection = (vector: number[]) => {
  const direction = Float64Array.from(vector);
  const long = Math.sqrt(multiply(direction, direction));

  if (long === 0) {
    return direction;
  }

  return direction.map((value) => value / long);
};

/**
 * Finds which of the vectors say the same as an earlier one. `from` is how alike two have to be, from 0 to 1. Every model has another scale, so try it with texts of yours before you trust it.
 *
 * All vectors have to come from one model, so give the `data` of one answer. It compares each one with all others, which is fine for thousands. For more than that, let a database do it.
 *
 * @example
 * ```ts
 * const answer = await muse.embed(["The moon drifts away", "Bees dance", "The moon is leaving"], { models: ["small"] });
 *
 * if (answer.status === "done") {
 *   findRepeats(answer.data, { from: 0.8 }); // [{ index: 2, of: 0, likeness: 0.86 }]
 * }
 * ```
 */
export const findRepeats = (
  vectors: ArrayLike<number[]>,
  { from }: { from: number },
): Repeat[] => {
  const list = Array.from(vectors, toDirection);

  const firsts: { index: number; direction: Float64Array }[] = [];
  const repeats: Repeat[] = [];

  for (const [index, direction] of list.entries()) {
    const [best] = firsts
      .map((first) => ({
        of: first.index,
        likeness: multiply(first.direction, direction),
      }))
      .sort((one, other) => other.likeness - one.likeness);

    if (best !== undefined && best.likeness >= from) {
      repeats.push({ index, ...best });
    } else {
      firsts.push({ index, direction });
    }
  }

  return repeats;
};
