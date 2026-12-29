import type { Duration } from "src/types/Duration";
import type { Prompts } from "src/types/Prompts";

/** The same prompts, which wait no longer than this for a model. */
export const withTimeout = (
  prompts: Prompts,
  timeout: Duration | undefined,
): Prompts => {
  if (timeout === undefined) {
    return prompts;
  }

  return Object.fromEntries(
    Object.entries(prompts).map(([name, one]) => [name, { ...one, timeout }]),
  );
};
