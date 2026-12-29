import { CommandError } from "src/utils/internal/CommandError";

const NOBODY_SAID =
  "this asks real models. Say what it may cost, in dollars, such as --most 0.50.";

export const readMost = (word: string | undefined) => {
  if (word === undefined) {
    throw new CommandError(NOBODY_SAID);
  }

  // `0,50` would be half a dollar for one person, and fifty for another.
  if (!/^\d+(?:\.\d+)?$/.test(word)) {
    throw new CommandError(
      `"${word}" is no amount. Write dollars, as in 0.50.`,
    );
  }

  return { usd: Number.parseFloat(word) };
};
