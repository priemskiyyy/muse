import type { Attempt } from "@priemskiyyy/muse";

/** `said`, or `unavailable: too busy`. */
export const describeAttempt = (attempt: Attempt) => {
  if ("because" in attempt) {
    return `${attempt.status}: ${attempt.because}`;
  }

  return attempt.status;
};
