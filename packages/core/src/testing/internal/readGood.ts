import type { Act } from "src/types/internal/Act";

/**
 * Finds the good answer for a prompt. One that is missing is a mistake in the test, so `verify` throws it. A model that throws would only look broken.
 */
export const readGood = (good: { [prompt: string]: unknown }) => {
  const missing = new Set<string>();

  return {
    find: (prompt: string): Act => {
      if (!Object.hasOwn(good, prompt)) {
        missing.add(prompt);
      }

      return { say: good[prompt] };
    },
    verify: () => {
      if (missing.size > 0) {
        throw new TypeError(
          `Your function asks ${[...missing].map((name) => `"${name}"`).join(" and ")}, and \`good\` does not say what a good answer is.`,
        );
      }
    },
  };
};
