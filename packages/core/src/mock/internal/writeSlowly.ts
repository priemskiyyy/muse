import { waitFor } from "src/mock/internal/waitFor";
import type { MockOptions } from "src/types/MockOptions";
import { isFields } from "src/utils/internal/isFields";

/** A text comes in two steps, and everything else at once. */
const listSteps = (value: unknown) => {
  if (typeof value !== "string") {
    return [value];
  }

  // Not by its length, or an emoji would come in two halves that are nothing.
  const signs = Array.from(value);
  const half = signs.slice(0, Math.ceil(signs.length / 2)).join("");

  if (half === value) {
    return [value];
  }

  return [half, value];
};

/** One field more each time, as somebody sees it who watches a model write. */
const listPieces = (value: unknown) => {
  if (!isFields(value)) {
    return [];
  }

  const entries = Object.entries(value);

  return entries.flatMap(([name, field], index) => {
    const before = Object.fromEntries(entries.slice(0, index));

    return listSteps(field).map((step) => ({ ...before, [name]: step }));
  });
};

/** Shows an answer piece by piece, and waits after the first one if it shall. */
export const writeSlowly = async (
  value: unknown,
  partial: (value: unknown) => void = () => {},
  pause?: MockOptions["pause"],
) => {
  const [first, ...others] = listPieces(value);

  if (first !== undefined) {
    partial(first);
  }

  await waitFor(pause);

  for (const piece of others) {
    partial(piece);
    await Promise.resolve();
  }
};
