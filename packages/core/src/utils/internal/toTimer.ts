import { is, ms } from "@priemskiyyy/noon";

// A timer counts in 32 bits. With one more it fires at once, so a long wait would become none.
const LONGEST = 2 ** 31 - 1;

/** Milliseconds, or `null` when it is no duration that a timer can wait for. */
export const toTimer = (duration: unknown) => {
  if (!is.duration(duration)) {
    return null;
  }

  const milliseconds = ms(duration);

  if (milliseconds > 0 && milliseconds <= LONGEST) {
    return milliseconds;
  }

  return null;
};
