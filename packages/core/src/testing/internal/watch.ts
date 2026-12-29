import { getMessage } from "src/testing/internal/getMessage";
import type { Duration } from "src/types/Duration";
import { parseDuration } from "src/utils/internal/parseDuration";

type End<Result> =
  { result: Result; problem?: undefined } | { problem: string };

/** Runs something, and says what is wrong with how it ended: it threw, or it did not end at all. */
export const watch = async <Result>(
  run: () => Promise<Result> | Result,
  patience: Duration,
): Promise<End<Result>> => {
  const longest = parseDuration(patience);

  if (longest === null) {
    throw new RangeError(
      `"${patience}" is not a duration. Write it like "2s", at most 24 days.`,
    );
  }

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve({ problem: `it still waits after ${patience}` });
    }, longest);

    const work = async (): Promise<End<Result>> => {
      try {
        return { result: await run() };
      } catch (error) {
        return { problem: `it threw ${getMessage(error)}` };
      } finally {
        clearTimeout(timer);
      }
    };

    work().then(resolve, resolve);
  });
};
