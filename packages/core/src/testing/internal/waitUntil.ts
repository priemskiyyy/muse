import { sleep } from "src/mock/internal/sleep";

/** Longer than a busy machine needs, and two of them end before a test does. */
const LONGEST = 2_000;

/** Comes back as soon as it is so, or when it takes too long. Whoever waits asks once more, and says what is wrong. */
export const waitUntil = async (isSo: () => boolean) => {
  const end = Date.now() + LONGEST;

  while (!isSo() && Date.now() < end) {
    await sleep(5);
  }
};
